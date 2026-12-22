import React from 'react';
import { Link } from 'react-router-dom';
import { useOnePageSettings } from '@/hooks/useOnePageSettings';
import { SiApplemusic, SiBandcamp, SiBandsintown, SiDeezer, SiFacebook, SiInstagram, SiSpotify, SiTiktok, SiYoutube } from 'react-icons/si';
import { FaLinkedinIn } from 'react-icons/fa6';
import type { IconType } from 'react-icons';
import { OnePageSettings, safeExternalUrl } from '@/lib/onePageSettings';

/** Pictos du pied de page : plateformes d'écoute puis réseaux sociaux, sans doublon. */
function footerLinks(settings: OnePageSettings): { key: string; label: string; url: string; Icon: IconType }[] {
  const { streaming: m, social: n } = settings;
  const all: { key: string; label: string; raw: string; Icon: IconType }[] = [
    { key: 'spotify', label: 'Écouter sur Spotify', raw: m.spotify, Icon: SiSpotify },
    { key: 'deezer', label: 'Écouter sur Deezer', raw: m.deezer, Icon: SiDeezer },
    { key: 'appleMusic', label: 'Écouter sur Apple Music', raw: m.appleMusic, Icon: SiApplemusic },
    { key: 'bandcamp', label: 'Fatras sur Bandcamp', raw: n.bandcamp, Icon: SiBandcamp },
    { key: 'youtube', label: 'Fatras sur YouTube', raw: n.youtube || m.youtube, Icon: SiYoutube },
    { key: 'facebook', label: 'Fatras sur Facebook', raw: n.facebook, Icon: SiFacebook },
    { key: 'instagram', label: 'Fatras sur Instagram', raw: n.instagram, Icon: SiInstagram },
    { key: 'tiktok', label: 'Fatras sur TikTok', raw: n.tiktok, Icon: SiTiktok },
    { key: 'linkedin', label: 'Fatras sur LinkedIn', raw: n.linkedin, Icon: FaLinkedinIn },
    { key: 'bandsintown', label: 'Fatras sur Bandsintown', raw: n.bandsintown, Icon: SiBandsintown },
  ];
  return all.flatMap(({ raw, ...l }) => {
    const url = safeExternalUrl(raw);
    return url ? [{ ...l, url }] : [];
  });
}

const LEGAL = [
  { to: '/mentions-legales', label: 'Mentions légales' },
  { to: '/cgv', label: 'Conditions générales de vente' },
  { to: '/politique-confidentialite', label: 'Politique de confidentialité' },
];

export const OnePageFooter: React.FC = () => {
  const { settings } = useOnePageSettings();
  const links = footerLinks(settings);
  return (
  <footer className="border-t border-border px-4 py-10 md:px-10">
    <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p className="font-display text-3xl uppercase tracking-[0.12em]">Fatras</p>
        {links.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Écouter et suivre Fatras">
            {links.map(({ key, label, url, Icon }) => (
              <li key={key}>
                <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}
                  className="flex h-11 w-11 items-center justify-center border border-border text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      <nav aria-label="Informations légales" className="flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:gap-6">
        {LEGAL.map((l) => (
          <Link key={l.to} to={l.to} className="hover:text-foreground">{l.label}</Link>
        ))}
      </nav>
    </div>
    <p className="mt-8 text-xs text-muted-foreground">© {new Date().getFullYear()} Fatras. Tous droits réservés.</p>
  </footer>
);
};
