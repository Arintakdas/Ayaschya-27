import { NextResponse } from 'next/server';
import { getGoogleSheetsMode, readSheetTable } from '@/lib/sheets-db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const mode = getGoogleSheetsMode();
  let sheetsReadable = false;
  let gamesCount = 0;
  let usersCount = 0;
  let sheetsError: string | null = null;

  if (mode !== 'none') {
    try {
      const [games, users] = await Promise.all([
        readSheetTable('games', ['id']),
        readSheetTable('users', ['id']),
      ]);
      sheetsReadable = games !== null && users !== null;
      gamesCount = games?.length ?? 0;
      usersCount = users?.length ?? 0;
    } catch (err) {
      sheetsError = err instanceof Error ? err.message : 'Unknown Google Sheets error';
    }
  }

  return NextResponse.json({
    ok: mode === 'none' ? true : sheetsReadable,
    sheetsMode: mode,
    sheetsReadable,
    gamesCount,
    usersCount,
    sheetsError,
    vercel: process.env.VERCEL === '1',
  });
}
