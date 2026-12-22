// Réglages de la page d'accueil publique (page unique en mosaïque).
// Stockés dans app_settings sous la clé ONE_PAGE_KEY, modifiables depuis « Gestion du site ».

export const ONE_PAGE_KEY = 'website_onepage';

export type PlayerChoice = 'spotify' | 'deezer' | 'none';

export interface OnePageSettings {
  heroEyebrow: string;
  heroTitle: string;
  heroText: string;
  aboutTitle: string;
  aboutText: string;
  aboutLinkLabel: string;
  aboutLinkUrl: string;
  musicTitle: string;
  musicText: string;
  player: PlayerChoice;
  streaming: { spotify: string; deezer: string; appleMusic: string; youtube: string };
  social: { facebook: string; instagram: string; youtube: string; linkedin: string; bandcamp: string; bandsintown: string; tiktok: string };
}

export const defaultOnePageSettings: OnePageSettings = {
  heroEyebrow: 'Chansons de rue et de scène',
  heroTitle: 'Fatras',
  heroText: 'Spectacle de rue musical & théâtre de rue participatif',
  aboutTitle: 'La compagnie',
  aboutText: '',
  aboutLinkLabel: 'Lire la biographie',
  aboutLinkUrl: '/biographie',
  musicTitle: 'Écouter Fatras',
  musicText: '',
  player: 'spotify',
  streaming: {
    spotify: 'https://open.spotify.com/intl-fr/artist/34XoyhyMm729Wq1o1IMtVM',
    deezer: 'https://www.deezer.com/fr/artist/1041752',
    appleMusic: 'https://music.apple.com/fr/artist/fatras/288406619',
    youtube: '',
  },
  social: {
    facebook: 'https://www.facebook.com/fatras/',
    instagram: 'https://www.instagram.com/fatras_musique',
    youtube: 'https://www.youtube.com/@fatrasmusique',
    linkedin: 'https://linkedin.com/company/compagnie-fatras/',
    bandcamp: 'https://fatras.bandcamp.com/',
    bandsintown: 'https://www.bandsintown.com/a/657532',
    tiktok: '',
  },
};

const str = (v: unknown, fallback: string) => (typeof v === 'string' ? v : fallback);

/** Fusionne une valeur enregistrée (JSON ou objet) avec les valeurs par défaut. */
export function parseOnePageSettings(raw: unknown): OnePageSettings {
  let data: any = raw;
  if (typeof raw === 'string') {
    try { data = JSON.parse(raw); } catch { data = null; }
  }
  if (!data || typeof data !== 'object') return defaultOnePageSettings;
  const d = defaultOnePageSettings;
  const s = data.streaming && typeof data.streaming === 'object' ? data.streaming : {};
  const n = data.social && typeof data.social === 'object' ? data.social : {};
  return {
    heroEyebrow: str(data.heroEyebrow, d.heroEyebrow),
    heroTitle: str(data.heroTitle, d.heroTitle),
    heroText: str(data.heroText, d.heroText),
    aboutTitle: str(data.aboutTitle, d.aboutTitle),
    aboutText: str(data.aboutText, d.aboutText),
    aboutLinkLabel: str(data.aboutLinkLabel, d.aboutLinkLabel),
    aboutLinkUrl: str(data.aboutLinkUrl, d.aboutLinkUrl),
    musicTitle: str(data.musicTitle, d.musicTitle),
    musicText: str(data.musicText, d.musicText),
    player: data.player === 'deezer' || data.player === 'none' ? data.player : 'spotify',
    streaming: {
      spotify: str(s.spotify, d.streaming.spotify),
      deezer: str(s.deezer, d.streaming.deezer),
      appleMusic: str(s.appleMusic, d.streaming.appleMusic),
      youtube: str(s.youtube, d.streaming.youtube),
    },
    social: {
      facebook: str(n.facebook, d.social.facebook),
      instagram: str(n.instagram, d.social.instagram),
      youtube: str(n.youtube, d.social.youtube),
      linkedin: str(n.linkedin, d.social.linkedin),
      bandcamp: str(n.bandcamp, d.social.bandcamp),
      bandsintown: str(n.bandsintown, d.social.bandsintown),
      tiktok: str(n.tiktok, d.social.tiktok),
    },
  };
}

/** N'accepte que des liens http(s), pour ne jamais publier un lien « javascript: ». */
export function safeExternalUrl(url: string): string | null {
  const value = (url || '').trim();
  if (!value) return null;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}

const SPOTIFY_KINDS = ['artist', 'album', 'playlist', 'track', 'show', 'episode'];

/** Adresse du lecteur intégré Spotify à partir d'un lien de profil, d'album ou de playlist. */
export function spotifyEmbedUrl(url: string): string | null {
  const safe = safeExternalUrl(url);
  if (!safe) return null;
  const u = new URL(safe);
  if (u.hostname !== 'open.spotify.com') return null;
  const parts = u.pathname.split('/').filter(Boolean);
  const i = parts.findIndex((p) => SPOTIFY_KINDS.includes(p));
  if (i < 0 || !/^[A-Za-z0-9]+$/.test(parts[i + 1] || '')) return null;
  return `https://open.spotify.com/embed/${parts[i]}/${parts[i + 1]}`;
}

const DEEZER_KINDS = ['artist', 'album', 'playlist', 'track'];

/** Adresse du lecteur intégré Deezer à partir d'un lien de profil, d'album ou de playlist. */
export function deezerEmbedUrl(url: string): string | null {
  const safe = safeExternalUrl(url);
  if (!safe) return null;
  const u = new URL(safe);
  if (!/(^|\.)deezer\.com$/.test(u.hostname)) return null;
  const parts = u.pathname.split('/').filter(Boolean);
  const i = parts.findIndex((p) => DEEZER_KINDS.includes(p));
  if (i < 0 || !/^\d+$/.test(parts[i + 1] || '')) return null;
  const suffix = parts[i] === 'artist' ? '/top_tracks' : '';
  return `https://widget.deezer.com/widget/auto/${parts[i]}/${parts[i + 1]}${suffix}`;
}
