import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { isGoogleSheetsConfigured, readSheetTable, writeSheetTable } from './sheets-db';

const BUNDLED_DATA_DIR = path.join(process.cwd(), 'data');
const DATA_DIR = process.env.CSV_DATA_DIR
  ? path.resolve(process.env.CSV_DATA_DIR)
  : process.env.VERCEL === '1'
    ? path.join('/tmp', 'ayaschya-data')
    : BUNDLED_DATA_DIR;

const writeLocks = new Map<string, Promise<unknown>>();

export function getDataDir(): string {
  return DATA_DIR;
}

async function ensureVercelSeedFile(tableName: string): Promise<void> {
  if (DATA_DIR === BUNDLED_DATA_DIR) return;
  const target = path.join(DATA_DIR, `${tableName}.csv`);
  try {
    await fs.access(target);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const bundled = path.join(BUNDLED_DATA_DIR, `${tableName}.csv`);
    try {
      const content = await fs.readFile(bundled, 'utf8');
      await fs.writeFile(target, content, 'utf8');
    } catch {
      // Handled by readCsvTable ENOENT fallback
    }
  }
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${crypto.randomBytes(10).toString('hex')}`;
}

/**
 * RFC 4180 CSV parser supporting quoted fields, embedded commas, newlines, and "" escaping.
 */
export function parseCsv(content: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (inQuotes) {
      if (ch === '"') {
        if (content[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r') {
        if (content[i + 1] === '\n') i++;
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else if (ch === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const nonEmpty = rows.filter((r) => r.length > 1 || (r.length === 1 && r[0].trim() !== ''));
  if (nonEmpty.length === 0) return [];

  const headers = nonEmpty[0];
  return nonEmpty.slice(1).map((values) => {
    const obj: Record<string, string> = {};
    for (let idx = 0; idx < headers.length; idx++) {
      obj[headers[idx]] = values[idx] ?? '';
    }
    return obj;
  });
}

function escapeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeCsv(
  headers: string[],
  rows: Array<Record<string, unknown>>
): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) =>
    headers.map((h) => escapeCsvCell(row[h])).join(',')
  );
  return [headerLine, ...dataLines].join('\n') + '\n';
}

const AUTO_SEED_TABLES = new Set(['games', 'settings', 'organizers']);

export async function readCsvTable(
  tableName: string,
  headers: string[],
  bypassCache = false
): Promise<Array<Record<string, string>>> {
  if (isGoogleSheetsConfigured()) {
    try {
      const sheetRows = await readSheetTable(tableName, headers, bypassCache);
      if (sheetRows !== null) {
        if (sheetRows.length === 0 && AUTO_SEED_TABLES.has(tableName)) {
          await ensureVercelSeedFile(tableName);
          const seedRaw = await fs.readFile(path.join(DATA_DIR, `${tableName}.csv`), 'utf8').catch(() => '');
          const seedRows = seedRaw ? parseCsv(seedRaw) : [];
          if (seedRows.length > 0) {
            await writeSheetTable(tableName, headers, seedRows).catch(() => {});
            return seedRows;
          }
        }
        return sheetRows;
      }
    } catch {
      // Fallback to local CSV if Google Sheets is temporarily unreachable
    }
  }
  await ensureVercelSeedFile(tableName);
  const filePath = path.join(DATA_DIR, `${tableName}.csv`);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return parseCsv(raw);
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(filePath, serializeCsv(headers, []), 'utf8');
      return [];
    }
    throw err;
  }
}

export async function writeCsvTable(
  tableName: string,
  headers: string[],
  rows: Array<Record<string, unknown>>
): Promise<void> {
  if (isGoogleSheetsConfigured()) {
    try {
      await writeSheetTable(tableName, headers, rows);
    } catch (err) {
      console.error(`[csv-db] Failed writing table "${tableName}" to Google Sheets:`, err);
      if (process.env.VERCEL === '1') {
        throw err;
      }
    }
  }
  const filePath = path.join(DATA_DIR, `${tableName}.csv`);
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  await fs.writeFile(tmpPath, serializeCsv(headers, rows), 'utf8');
  await fs.rename(tmpPath, filePath);
}

/**
 * Serializes mutations per table so concurrent API requests never clobber each other.
 */
export async function mutateCsvTable<T>(
  tableName: string,
  headers: string[],
  mutator: (rows: Array<Record<string, string>>) => {
    rows: Array<Record<string, unknown>>;
    result: T;
  }
): Promise<T> {
  const prev = writeLocks.get(tableName) ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  writeLocks.set(tableName, prev.then(() => next));

  await prev;
  try {
    const current = await readCsvTable(tableName, headers, true);
    const { rows, result } = mutator(current);
    await writeCsvTable(tableName, headers, rows);
    return result;
  } finally {
    release();
  }
}
