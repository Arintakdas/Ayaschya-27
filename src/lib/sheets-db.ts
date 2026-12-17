import crypto from 'node:crypto';

let cachedToken: { token: string; expiresAt: number } | null = null;

const STATIC_TABLES = new Set(['games', 'settings', 'organizers', 'gallery', 'sponsors']);
const readCache = new Map<string, { rows: Array<Record<string, string>>; expiresAt: number }>();
const inflightReads = new Map<string, Promise<Array<Record<string, string>> | null>>();

function getTableTtlMs(tableName: string): number {
  return STATIC_TABLES.has(tableName) ? 300_000 : 15_000;
}

function toStringRows(rows: Array<Record<string, unknown>>): Array<Record<string, string>> {
  return rows.map((r) => {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(r)) {
      out[k] = v === null || v === undefined ? '' : String(v);
    }
    return out;
  });
}

function base64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function cleanEnv(raw: string | undefined): string {
  return (raw || '').trim().replace(/^["']|["']$/g, '').trim();
}

export function getGoogleSheetsMode(): 'webapp' | 'service-account' | 'none' {
  if (cleanEnv(process.env.GOOGLE_SHEETS_WEBAPP_URL)) return 'webapp';
  if (
    cleanEnv(process.env.GOOGLE_SHEETS_SPREADSHEET_ID) &&
    cleanEnv(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL) &&
    cleanEnv(process.env.GOOGLE_PRIVATE_KEY)
  ) {
    return 'service-account';
  }
  return 'none';
}

export function isGoogleSheetsConfigured(): boolean {
  return getGoogleSheetsMode() !== 'none';
}

async function getGoogleAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.token;
  }

  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, '\n');
  const nowSec = Math.floor(Date.now() / 1000);

  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64Url(
    JSON.stringify({
      iss: clientEmail,
      scope: 'https://www.googleapis.com/auth/spreadsheets',
      aud: 'https://oauth2.googleapis.com/token',
      exp: nowSec + 3600,
      iat: nowSec,
    })
  );

  const signingInput = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  const signature = base64Url(signer.sign(privateKey));
  const assertion = `${signingInput}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  if (!res.ok) {
    throw new Error(`Google OAuth token failed (${res.status})`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  return data.access_token;
}

export async function readSheetTable(
  tableName: string,
  headers: string[],
  bypassCache = false
): Promise<Array<Record<string, string>> | null> {
  if (!bypassCache) {
    const cached = readCache.get(tableName);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.rows;
    }

    const inflight = inflightReads.get(tableName);
    if (inflight) {
      return inflight;
    }
  }

  const loadPromise = (async (): Promise<Array<Record<string, string>> | null> => {
    const webappUrl = cleanEnv(process.env.GOOGLE_SHEETS_WEBAPP_URL);
    if (webappUrl) {
      const res = await fetch(`${webappUrl}?table=${encodeURIComponent(tableName)}`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { rows?: Array<Record<string, string>> };
      const rows = Array.isArray(json.rows) ? json.rows : [];
      readCache.set(tableName, { rows, expiresAt: Date.now() + getTableTtlMs(tableName) });
      return rows;
    }

    const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
    if (!spreadsheetId || !process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !process.env.GOOGLE_PRIVATE_KEY) {
      return null;
    }

    const token = await getGoogleAccessToken();
    const range = encodeURIComponent(`${tableName}!A1:Z`);
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
      }
    );

    if (res.status === 400 || res.status === 404) {
      readCache.set(tableName, { rows: [], expiresAt: Date.now() + getTableTtlMs(tableName) });
      return [];
    }
    if (!res.ok) {
      throw new Error(`Google Sheets read failed (${res.status})`);
    }

    const data = (await res.json()) as { values?: string[][] };
    const values = data.values || [];
    if (values.length <= 1) {
      readCache.set(tableName, { rows: [], expiresAt: Date.now() + getTableTtlMs(tableName) });
      return [];
    }

    const sheetHeaders = values[0].length > 0 ? values[0] : headers;
    const rows = values.slice(1).map((row) => {
      const obj: Record<string, string> = {};
      for (let i = 0; i < sheetHeaders.length; i++) {
        obj[sheetHeaders[i]] = row[i] ?? '';
      }
      return obj;
    });
    readCache.set(tableName, { rows, expiresAt: Date.now() + getTableTtlMs(tableName) });
    return rows;
  })();

  inflightReads.set(tableName, loadPromise);
  try {
    return await loadPromise;
  } finally {
    inflightReads.delete(tableName);
  }
}

export async function writeSheetTable(
  tableName: string,
  headers: string[],
  rows: Array<Record<string, unknown>>
): Promise<boolean> {
  const webappUrl = cleanEnv(process.env.GOOGLE_SHEETS_WEBAPP_URL);
  if (webappUrl) {
    const res = await fetch(webappUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        table: tableName,
        headers,
        rows,
        secret: cleanEnv(process.env.GOOGLE_SHEETS_WEBAPP_SECRET),
      }),
    });
    if (!res.ok) {
      throw new Error(`Apps Script write failed (${res.status}) for table ${tableName}`);
    }
    const text = await res.text();
    try {
      const parsed = JSON.parse(text) as { ok?: boolean; error?: string };
      if (parsed.error) {
        throw new Error(`Apps Script error for ${tableName}: ${parsed.error}`);
      }
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('Apps Script error')) {
        throw err;
      }
    }
    readCache.set(tableName, {
      rows: toStringRows(rows),
      expiresAt: Date.now() + getTableTtlMs(tableName),
    });
    return true;
  }

  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  if (!spreadsheetId || !process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !process.env.GOOGLE_PRIVATE_KEY) {
    return false;
  }

  const token = await getGoogleAccessToken();
  const matrix = [
    headers,
    ...rows.map((r) => headers.map((h) => (r[h] === null || r[h] === undefined ? '' : String(r[h])))),
  ];

  const clearRange = encodeURIComponent(`${tableName}!A1:Z`);
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${clearRange}:clear`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  let putRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${clearRange}?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: matrix }),
    }
  );

  if (putRes.status === 400) {
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: [{ addSheet: { properties: { title: tableName } } }],
        }),
      }
    );
    putRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${clearRange}?valueInputOption=RAW`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values: matrix }),
      }
    );
  }

  if (!putRes.ok) {
    throw new Error(`Google Sheets write failed (${putRes.status}) for table ${tableName}`);
  }
  readCache.set(tableName, {
    rows: toStringRows(rows),
    expiresAt: Date.now() + getTableTtlMs(tableName),
  });
  return true;
}
