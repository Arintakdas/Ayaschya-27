const GAME_IMAGE_MAP: Record<string, string> = {
  aptitude: '/asset/APTITUDE.webp',
  'arm-wrestling': '/asset/ARM.webp',
  'ball-in-the-bucket': '/asset/BALL.webp',
  bgmi: '/asset/bgmi.webp',
  'card-games': '/asset/Card.webp',
  carrom: '/asset/CARROM.webp',
  chess: '/asset/Chess.webp',
  debate: '/asset/DEBATE.webp',
  decode: '/asset/DECODE.webp',
  'e-football': '/asset/E-FOOTBALL.webp',
  'fc-mobile': '/asset/FCM.webp',
  'free-fire': '/asset/FREEFIRE.webp',
  ludo: '/asset/LUDO.webp',
  'musical-chair': '/asset/MUSICAL.webp',
  'pass-the-ball': '/asset/PASS.webp',
  'rubiks-cube': '/asset/RUBIK.webp',
  'tech-quiz': '/asset/TECH%20QUIZ.webp',
  'treasure-hunt': '/asset/treasure.webp',
  'table-tennis': '/asset/TT.webp',
  uno: '/asset/UNO.webp',
};

export function normalizeImageUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return null;
}

export function getGameImagePath(slugOrKey: string, customUrl?: string | null): string | null {
  return normalizeImageUrl(customUrl) ?? GAME_IMAGE_MAP[slugOrKey] ?? null;
}
