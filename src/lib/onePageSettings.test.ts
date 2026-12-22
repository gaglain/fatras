import { describe, it, expect } from 'vitest';
import { deezerEmbedUrl, parseOnePageSettings, safeExternalUrl, spotifyEmbedUrl, defaultOnePageSettings } from './onePageSettings';

describe('liens de streaming de la page unique', () => {
  it('transforme le lien Spotify de Fatras en lecteur intégré', () => {
    expect(spotifyEmbedUrl('https://open.spotify.com/intl-fr/artist/34XoyhyMm729Wq1o1IMtVM'))
      .toBe('https://open.spotify.com/embed/artist/34XoyhyMm729Wq1o1IMtVM');
  });

  it('transforme le lien Deezer de Fatras en lecteur intégré', () => {
    expect(deezerEmbedUrl('https://www.deezer.com/fr/artist/1041752'))
      .toBe('https://widget.deezer.com/widget/auto/artist/1041752/top_tracks');
  });

  it('refuse un lien qui ne vient pas de la plateforme ou qui n’est pas un lien web', () => {
    expect(spotifyEmbedUrl('https://example.com/artist/abc')).toBeNull();
    expect(deezerEmbedUrl('https://music.apple.com/fr/artist/fatras/288406619')).toBeNull();
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('')).toBeNull();
  });

  it('garde les valeurs par défaut pour ce qui n’a pas été enregistré', () => {
    const s = parseOnePageSettings(JSON.stringify({ heroTitle: 'Titre', streaming: { deezer: '' } }));
    expect(s.heroTitle).toBe('Titre');
    expect(s.streaming.deezer).toBe('');
    expect(s.streaming.spotify).toBe(defaultOnePageSettings.streaming.spotify);
    expect(parseOnePageSettings('pas du json')).toEqual(defaultOnePageSettings);
  });
});
