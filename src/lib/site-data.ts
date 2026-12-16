import { csvDb } from './db';
import { Wing } from './types';

export interface SiteSettingsMap {
  site_title: string;
  fest_subtitle: string;
  fest_theme: string;
  committee_name: string;
  college_name: string;
  college_address: string;
  copyright_holder: string;
  copyright_year: string;
  credit_text: string;
  credit_enabled: string;
  contact_email: string;
  contact_phone: string;
  texavision_url: string;
  social_instagram: string;
  social_facebook: string;
  social_youtube: string;
  organiser_e2e_public_key: string;
  refund_dual_approval_limit_paise: string;
  active_payment_qr: string;
  payment_qr_1_data: string;
  payment_qr_2_data: string;
  footer_gcetts_logo: string;
  footer_texavision_logo: string;
  footer_sawc_logo: string;
}

const FALLBACK_SETTINGS: SiteSettingsMap = {
  site_title: 'Ayaschya 27',
  fest_subtitle: 'Presented under Texavision 2k27',
  fest_theme: 'Avengers: Doomsday',
  committee_name: "G.C.E.T.T.S Students' Activity & Welfare Committee 2K26-27",
  college_name: 'Government College of Engineering & Textile Technology, Serampore',
  college_address: '12 William Carey Road, Serampore, Hooghly, West Bengal 712201',
  copyright_holder: 'Arintakdas',
  copyright_year: '2026',
  credit_text: 'Website by Arintak Das',
  credit_enabled: 'true',
  contact_email: 'contact@ayaschya.gcetts.ac.in',
  contact_phone: 'TBA',
  texavision_url: 'https://texavision.co.in',
  social_instagram: 'https://instagram.com',
  social_facebook: 'https://facebook.com',
  social_youtube: 'https://youtube.com',
  organiser_e2e_public_key: '',
  refund_dual_approval_limit_paise: '50000',
  active_payment_qr: '1',
  payment_qr_1_data: '',
  payment_qr_2_data: '',
  footer_gcetts_logo: '',
  footer_texavision_logo: '',
  footer_sawc_logo: '',
};

export async function getSiteSettings(): Promise<SiteSettingsMap> {
  try {
    const rows = await csvDb.settings.listAll();
    const map = { ...FALLBACK_SETTINGS } as Record<string, string>;
    for (const row of rows) {
      map[row.key] = row.value;
    }
    return map as unknown as SiteSettingsMap;
  } catch {
    return FALLBACK_SETTINGS;
  }
}

export async function getActiveGames() {
  try {
    const [games, registrations] = await Promise.all([
      csvDb.games.listActive(),
      csvDb.registrations.listAll(),
    ]);
    const counts = new Map<string, number>();
    for (const r of registrations) {
      counts.set(r.gameId, (counts.get(r.gameId) ?? 0) + 1);
    }
    return games.map((g) => ({
      ...g,
      _count: { registrations: counts.get(g.id) ?? 0 },
    }));
  } catch {
    return [];
  }
}

export async function getActiveSponsors() {
  try {
    return await csvDb.sponsors.listActive();
  } catch {
    return [];
  }
}

export async function getOrganizersByWing() {
  try {
    const all = await csvDb.organizers.listActive();
    return {
      general: all.filter((o) => o.wing === Wing.GENERAL),
      finance: all.filter((o) => o.wing === Wing.FINANCE),
      games: all.filter((o) => o.wing === Wing.GAMES),
      cultural: all.filter((o) => o.wing === Wing.CULTURAL),
      classReps: all.filter((o) => o.wing === Wing.CLASS_REP),
      developers: all.filter((o) => o.wing === Wing.DEVELOPER),
    };
  } catch {
    return {
      general: [],
      finance: [],
      games: [],
      cultural: [],
      classReps: [],
      developers: [],
    };
  }
}
