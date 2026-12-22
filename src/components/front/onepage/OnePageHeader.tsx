import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useDomainRouting } from '@/hooks/useDomainRouting';
import { useQuery } from '@tanstack/react-query';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export const ONE_PAGE_SECTIONS = [
  { id: 'spectacles', label: 'Spectacles' },
  { id: 'tournee', label: 'Tournée' },
  { id: 'musique', label: 'Musique' },
  { id: 'compagnie', label: 'Compagnie' },
  { id: 'contact', label: 'Contact' },
];

/** Menu burger : chaque entrée ouvre la page complète (la musique n'a pas de page à elle, elle reste une section de l'accueil). */
const BURGER_PAGES: { label: string; to?: string; section?: string }[] = [
  { label: 'Spectacles', to: '/artistes' },
  { label: 'Tournée', to: '/tournee' },
  { label: 'Musique', section: 'musique' },
  { label: 'Compagnie', to: '/biographie' },
  { label: 'Contact', to: '/contact' },
];

/** Lien vers une section de l'accueil : simple ancre sur l'accueil, retour à l'accueil depuis les autres pages. */
const SectionLink: React.FC<{ id: string; home: string; onHome: boolean; className?: string; onClick?: () => void; children: React.ReactNode; 'aria-label'?: string }> = ({ id, home, onHome, children, ...rest }) =>
  onHome ? <a href={`#${id}`} {...rest}>{children}</a> : <Link to={`${home}#${id}`} {...rest}>{children}</Link>;

/** En-tête minimal du site public : logo, sections de l'accueil, liens externes du menu. */
export const OnePageHeader: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { isPublicSite } = useDomainRouting();
  const { pathname } = useLocation();
  const home = isPublicSite ? '/' : '/front';
  const onHome = pathname === home || pathname === `${home}/`;
  const link = { home, onHome };

  const { data: brand } = useQuery({
    queryKey: ['front-brand'],
    queryFn: async () => {
      const { data } = await supabase.from('website_designs').select('site_name, logo').limit(1).maybeSingle();
      return data;
    },
    staleTime: 5 * 60_000,
  });

  // Les liens externes du menu du site (boutique, production…) restent gérés dans « Menu ».
  const { data: externalLinks = [] } = useQuery({
    queryKey: ['front-external-menu'],
    queryFn: async () => {
      const { data } = await supabase
        .from('website_menu')
        .select('id, label, url')
        .eq('is_visible', true)
        .like('url', 'http%')
        .order('menu_order', { ascending: true });
      return data || [];
    },
    staleTime: 5 * 60_000,
  });

  const siteName = brand?.site_name || 'Fatras';
  const linkClass = 'text-xs font-medium uppercase tracking-[0.14em] text-foreground/80 hover:text-primary transition-colors';

  return (
    <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-border-subtle">
      <div className="flex h-16 items-center justify-between px-4 md:px-10">
        <SectionLink id="top" {...link} className="flex items-center gap-3" aria-label={`${siteName} — accueil`}>
          {brand?.logo ? (
            <img src={brand.logo} alt={siteName} className="h-9 w-auto" />
          ) : (
            <span className="font-display text-2xl uppercase tracking-[0.12em]">{siteName}</span>
          )}
        </SectionLink>

        <nav className="hidden lg:flex items-center gap-7" aria-label="Sections de la page">
          {ONE_PAGE_SECTIONS.map((s) => (
            <SectionLink key={s.id} id={s.id} {...link} className={linkClass}>{s.label}</SectionLink>
          ))}
          {externalLinks.map((l) => (
            <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className={`${linkClass} inline-flex items-center gap-1`}>
              {l.label}<ArrowUpRight className="h-3 w-3" />
            </a>
          ))}
          <SectionLink id="contact" {...link} className="bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-foreground transition-colors">
            Programmer
          </SectionLink>
        </nav>

        <button
          type="button"
          className="lg:hidden p-2 -mr-2"
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <nav className="lg:hidden border-t border-border-subtle bg-background px-4 py-6 flex flex-col gap-5" aria-label="Menu mobile">
          {BURGER_PAGES.map((p) => p.to ? (
            <Link key={p.label} to={p.to} onClick={() => setOpen(false)} className="font-display text-3xl">{p.label}</Link>
          ) : (
            <SectionLink key={p.label} id={p.section!} {...link} onClick={() => setOpen(false)} className="font-display text-3xl">
              {p.label}
            </SectionLink>
          ))}
          {externalLinks.map((l) => (
            <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm uppercase tracking-[0.14em] text-muted-foreground">
              {l.label}<ArrowUpRight className="h-4 w-4" />
            </a>
          ))}
          <Link to="/contact" onClick={() => setOpen(false)} className="bg-primary text-primary-foreground px-4 py-3 text-center text-sm font-semibold uppercase tracking-[0.14em]">
            Programmer un spectacle
          </Link>
        </nav>
      )}
    </header>
  );
};
