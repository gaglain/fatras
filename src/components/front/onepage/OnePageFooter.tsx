import React from 'react';
import { Link } from 'react-router-dom';
import { useOnePageSettings } from '@/hooks/useOnePageSettings';
import { StreamingLinks } from './StreamingLinks';

const LEGAL = [
  { to: '/mentions-legales', label: 'Mentions légales' },
  { to: '/cgv', label: 'Conditions générales de vente' },
  { to: '/politique-confidentialite', label: 'Politique de confidentialité' },
];

export const OnePageFooter: React.FC = () => {
  const { settings } = useOnePageSettings();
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
