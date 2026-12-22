import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { FrontLayout } from '@/components/FrontLayout';
import { SEOHead } from '@/components/SEOHead';
import { supabase } from '@/integrations/supabase/client';
import { useOnePageSettings } from '@/hooks/useOnePageSettings';
import { streamingPlatforms } from '@/components/front/onepage/StreamingLinks';
import { OnePageHeader } from '@/components/front/onepage/OnePageHeader';
import { OnePageFooter } from '@/components/front/onepage/OnePageFooter';
import { MasonryGrid, MasonryEvent, MasonryShow } from '@/components/front/onepage/MasonryGrid';
import { MusicSection } from '@/components/front/onepage/MusicSection';
import { FrontContact } from './FrontContact';

const eyebrow = 'eyebrow';

/** Accueil public : page unique en mosaïque (spectacles, tournée, musique, compagnie, contact). */
export const FrontHome: React.FC = () => {
  const { settings } = useOnePageSettings();

  const shows = useQuery({
    queryKey: ['front-onepage-shows'],
    queryFn: async (): Promise<MasonryShow[]> => {
      const { data, error } = await supabase
        .from('centralized_artists')
        .select('id, slug, name, genre, image, official_photos, is_touring')
        .eq('status', 'active')
        .order('is_touring', { ascending: false })
        .order('name', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    staleTime: 60_000,
  });

  const events = useQuery({
    queryKey: ['front-onepage-events'],
    queryFn: async (): Promise<MasonryEvent[]> => {
      const { data, error } = await supabase
        .from('events')
        .select('id, title, start_date, city, venue, booking_url, artist:centralized_artists(name)')
        .eq('status', 'confirmed')
        .gte('start_date', new Date().toISOString())
        .order('start_date', { ascending: true })
        .limit(12);
      if (error) throw error;
      return (data || []) as MasonryEvent[];
    },
    staleTime: 60_000,
  });

  // Défilement doux entre les sections, uniquement sur cette page.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'smooth';
    return () => { root.style.scrollBehavior = previous; };
  }, []);

  const hasMusic = streamingPlatforms(settings.streaming).length > 0;
  const eventList = events.data || [];
  const aboutLink = settings.aboutLinkUrl.trim();

  return (
    <FrontLayout navigation={<OnePageHeader />} footer={<OnePageFooter settings={settings} />}>
      <SEOHead
        title="Fatras - Spectacle de Rue Musical | Concert Théâtre & Arts de la Rue"
        description="Fatras, compagnie de spectacle de rue musical et concert-théâtre. Spectacles participatifs et interactifs pour festivals, arts de la rue. À L'Épreuve des Pavés, Live Électrique - réservez nos spectacles."
        keywords="spectacle de rue musical, spectacle musical de rue, concert théâtre, théâtre de rue musical, spectacle participatif, spectacle interactif public, spectacle arts de la rue, Fatras, festival arts de rue"
        url="https://fatras.net/"
      />

      <div id="top">
        {/* Introduction */}
        <section className="px-4 pb-10 pt-12 md:px-10 md:pb-14 md:pt-20">
          {settings.heroEyebrow && <p className={eyebrow}>{settings.heroEyebrow}</p>}
          <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <h1 className="text-6xl uppercase leading-[0.9] sm:text-7xl md:text-8xl lg:text-9xl">{settings.heroTitle}</h1>
            <div className="max-w-md lg:pb-3">
              {settings.heroText && <p className="text-lg text-muted-foreground md:text-xl">{settings.heroText}</p>}
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold uppercase tracking-[0.14em]">
                <a href="#spectacles" className="inline-flex items-center gap-2 border-b-2 border-primary pb-1 hover:text-primary">
                  Les spectacles<ArrowDown className="h-4 w-4" />
                </a>
                <a href="#contact" className="inline-flex items-center gap-2 border-b-2 border-foreground pb-1 hover:border-primary hover:text-primary">
                  Demander une date
                </a>
              </div>
            </div>
          </div>
        </section>

        <MasonryGrid shows={shows.data || []} events={eventList} hasMusic={hasMusic} loading={shows.isLoading} />

        {/* Tournée */}
        <section id="tournee" className="scroll-mt-16 px-4 py-16 md:px-10 md:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={eyebrow}>Tournée</p>
              <h2 className="mt-4 text-4xl md:text-6xl">Sur la route</h2>
            </div>
            <Link to="/tournee" className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] hover:text-primary">
              Toutes les dates<ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {events.isLoading ? (
            <div className="mt-10 h-24 animate-pulse bg-muted" aria-busy="true" />
          ) : eventList.length === 0 ? (
            <p className="mt-10 border-t border-border py-8 text-muted-foreground">
              Les prochaines dates seront annoncées ici.
            </p>
          ) : (
            <ul className="mt-10 border-t border-border">
              {eventList.map((event: any) => {
                const date = new Date(event.start_date);
                return (
                  <li key={event.id} className="grid grid-cols-[5.5rem_1fr] items-baseline gap-x-4 gap-y-1 border-b border-border py-5 md:grid-cols-[12rem_1fr_1fr_auto] md:gap-x-8">
                    <time dateTime={event.start_date} className="font-display text-xl md:text-2xl">
                      {date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </time>
                    <span className="font-display text-xl md:text-2xl">{event.title}</span>
                    <span className="col-start-2 text-muted-foreground md:col-start-auto">
                      {[event.city || event.venue, event.artist?.name].filter(Boolean).join(' · ')}
                    </span>
                    {event.booking_url && /^https?:\/\//.test(event.booking_url) && (
                      <a href={event.booking_url} target="_blank" rel="noopener noreferrer" className="col-start-2 inline-flex items-center gap-1 text-sm font-semibold uppercase tracking-[0.14em] text-primary md:col-start-auto">
                        Billetterie<ArrowUpRight className="h-4 w-4" />
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {hasMusic && <MusicSection settings={settings} />}

        {/* Compagnie */}
        <section id="compagnie" className="scroll-mt-16 border-b border-border px-4 py-16 md:px-10 md:py-24">
          <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-16">
            <div>
              <p className={eyebrow}>Compagnie</p>
              <h2 className="mt-4 text-4xl md:text-6xl">{settings.aboutTitle}</h2>
            </div>
            <div>
              {settings.aboutText && (
                <p className="whitespace-pre-line text-xl leading-relaxed md:text-2xl">{settings.aboutText}</p>
              )}
              {aboutLink.startsWith('/') && settings.aboutLinkLabel && (
                <Link to={aboutLink} className={`inline-flex items-center gap-2 border-b-2 border-primary pb-1 text-sm font-semibold uppercase tracking-[0.14em] hover:text-primary ${settings.aboutText ? 'mt-8' : ''}`}>
                  {settings.aboutLinkLabel}<ArrowUpRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </section>

        <section id="contact" className="scroll-mt-16">
          <FrontContact embedded />
        </section>
      </div>
    </FrontLayout>
  );
};
