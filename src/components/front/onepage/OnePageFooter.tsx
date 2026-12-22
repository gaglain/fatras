import React from 'react';
import { Link } from 'react-router-dom';
import { useOnePageSettings } from '@/hooks/useOnePageSettings';
import { StreamingLinks } from './StreamingLinks';
import { safeExternalUrl } from '@/lib/onePageSettings';

const SOCIAL = [
  { key: 'facebook', label: 'Facebook' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'bandcamp', label: 'Bandcamp' },
  { key: 'bandsintown', label: 'Bandsintown' },
  { key: 'tiktok', label: 'TikTok' },
] as const;

const LEGAL = [
  { to: '/mentions-legales', label: 'Mentions légales' },
  { to: '/cgv', label: 'Conditions générales de vente' },
  { to: '/politique-confidentialite', label: 'Politique de confidentialité' },
];

export const OnePageFooter: React.FC = () => {
  const { settings } = useOnePageSettings();
  const social = SOCIAL.map((s) => ({ ...s, url: safeExternalUrl(settings.social[s.key]) })).filter((s) => s.url);
  return (
  <footer className="border-t border-border px-4 py-10 md:px-10">
    <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p className="font-display text-3xl uppercase tracking-[0.12em]">Fatras</p>
        <StreamingLinks
          streaming={settings.streaming}
          className="mt-4 gap-x-6"
          linkClassName="text-xs text-muted-foreground hover:text-primary"
        />
        {social.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-3" aria-label="Réseaux sociaux">
            {social.map((s) => (
              <li key={s.key}>
                <a href={s.url!} target="_blank" rel="noopener noreferrer" aria-label={`Fatras sur ${s.label}`}
                  className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-primary">
                  {s.label}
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
