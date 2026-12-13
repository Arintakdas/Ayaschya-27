import { NextResponse } from 'next/server';
import { getGoogleSheetsMode, readSheetTable } from '@/lib/sheets-db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const mode = getGoogleSheetsMode();
  if (mode === 'none') {
    return NextResponse.json({ ok: true });
  }
  try {
    const games = await readSheetTable('games', ['id']);
    const ok = games !== null;
    return NextResponse.json({ ok }, { status: ok ? 200 : 503 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
