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

/**
 * Converts a Google Drive share URL into a direct embeddable image URL,
 * or returns standard HTTPS / relative / data URLs unchanged.
 */
export function normalizeImageUrl(raw: string | null | undefined): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  const driveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFileMatch) {
    return `https://lh3.googleusercontent.com/d/${driveFileMatch[1]}`;
  }
  const driveOpenMatch = trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (driveOpenMatch) {
    return `https://lh3.googleusercontent.com/d/${driveOpenMatch[1]}`;
  }
  return trimmed;
}

export function getGameImagePath(slugOrKey: string, dynamicImageUrl?: string | null): string | null {
  const dynamic = normalizeImageUrl(dynamicImageUrl);
  if (dynamic) return dynamic;
  return GAME_IMAGE_MAP[slugOrKey] ?? null;
}
