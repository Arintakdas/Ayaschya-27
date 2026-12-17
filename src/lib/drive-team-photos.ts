const DEFAULT_TEAM_DRIVE_FOLDER_ID = '1Y540DugtCXeISInusFlurwgB_GLau8qr';
const DRIVE_CACHE_TTL_MS = 60_000;

let drivePhotoCache: { map: Map<string, string>; expiresAt: number } | null = null;
let inflightDriveFetch: Promise<Map<string, string>> | null = null;

function normalizeToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Fetches the public Google Drive team folder listing and maps normalized names -> direct image URLs.
 * Dropping a new image into the folder updates the website automatically within 60 seconds.
 */
export async function getDriveTeamPhotoMap(): Promise<Map<string, string>> {
  if (drivePhotoCache && drivePhotoCache.expiresAt > Date.now()) {
    return drivePhotoCache.map;
  }
  if (inflightDriveFetch) {
    return inflightDriveFetch;
  }

  const folderId =
    (process.env.GOOGLE_DRIVE_TEAM_FOLDER_ID || '').trim() || DEFAULT_TEAM_DRIVE_FOLDER_ID;

  inflightDriveFetch = (async () => {
    const map = new Map<string, string>();
    try {
      const res = await fetch(
        `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}`,
        {
          cache: 'no-store',
          signal: AbortSignal.timeout(6_000),
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; Ayaschya27/1.0)',
          },
        }
      );
      if (!res.ok) return drivePhotoCache?.map ?? map;

      const html = await res.text();
      const chunks = html.split('id="entry-');
      for (let i = 1; i < chunks.length; i++) {
        const chunk = chunks[i];
        const idMatch = chunk.match(/^([A-Za-z0-9_-]+)/);
        const titleMatch = chunk.match(/class="flip-entry-title">([^<]+)</);
        if (!idMatch || !titleMatch) continue;

        const fileId = idMatch[1];
        const title = titleMatch[1].trim();
        const key = normalizeToken(title);
        if (!key) continue;

        map.set(key, `https://lh3.googleusercontent.com/d/${fileId}=w400`);
      }

      drivePhotoCache = { map, expiresAt: Date.now() + DRIVE_CACHE_TTL_MS };
      return map;
    } catch {
      return drivePhotoCache?.map ?? map;
    } finally {
      inflightDriveFetch = null;
    }
  })();

  return inflightDriveFetch;
}

/**
 * Matches a team member's name against files in the Google Drive folder.
 * Returns null if no matching image exists yet.
 */
export function matchDriveTeamPhoto(
  memberName: string,
  driveMap: Map<string, string>
): string | null {
  if (!memberName || driveMap.size === 0) return null;

  const fullKey = normalizeToken(memberName);
  if (fullKey && driveMap.has(fullKey)) {
    return driveMap.get(fullKey)!;
  }

  const words = memberName
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && w !== 'da' && w !== 'di');

  if (words.length === 0) return null;
  const first = words[0];

  // Exact first name match (e.g. "Akash Kundu" -> "akash.jpg")
  if (driveMap.has(first)) {
    return driveMap.get(first)!;
  }
  // Honorific match (e.g. "Rahul ..." -> "rahulda.jpg", "Atraye..." -> "atrayeedi.png")
  if (driveMap.has(`${first}da`)) {
    return driveMap.get(`${first}da`)!;
  }
  if (driveMap.has(`${first}di`)) {
    return driveMap.get(`${first}di`)!;
  }

  // Prefix / substring match on file stem (e.g. "pranjal" in "pranjalsarkar")
  for (const [key, url] of driveMap.entries()) {
    if (key.startsWith(first) || (first.length >= 4 && first.startsWith(key))) {
      return url;
    }
  }

  return null;
}
