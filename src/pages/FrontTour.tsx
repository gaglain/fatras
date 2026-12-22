import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { SEOHead } from '@/components/SEOHead';
import { supabase } from '@/integrations/supabase/client';
import { TourDates } from '@/components/front/onepage/TourDates';
import { useFrontEvents, useFrontShows } from '@/hooks/useFrontCatalog';

const STATUS: Record<string, string> = { confirmed: 'Confirmé', pending: 'En attente', cancelled: 'Annulé' };

/** Une date partagée par lien (/tournee?stop=…) : on n'affiche que celle-ci. */
const SharedStop: React.FC<{ stopId: string }> = ({ stopId }) => {
  const { data: stop, isLoading } = useQuery({
    queryKey: ['front-tour-stop', stopId],
    queryFn: async () => {
      const { data, error } = await supabase.from('roadshow_stops').select('*').eq('id', stopId).maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const lineup = Array.isArray((data as any).artist_lineup) ? (data as any).artist_lineup : [];
      const ids: string[] = [
        ...lineup.map((a: any) => (typeof a === 'string' ? a : a?.id || a?.artistId)),
        ...(Array.isArray((data as any).artists) ? (data as any).artists : []),
      ].filter((v: unknown): v is string => typeof v === 'string');
      const { data: artists } = ids.length
        ? await supabase.from('centralized_artists').select('id, name, slug').in('id', ids)
        : { data: [] as { id: string; name: string; slug: string | null }[] };
      return { ...(data as any), shows: artists || [] };
    },
  });

  if (isLoading) return <div className="mt-10 h-32 animate-pulse bg-muted" aria-busy="true" />;
  if (!stop) return <p className="mt-10 border-t border-border py-8 text-muted-foreground">La date demandée est introuvable.</p>;

  const date = stop.event_date ? new Date(stop.event_date) : null;
  return (
    <article className="mt-10 border-y border-border py-8">
      <div className="grid gap-6 md:grid-cols-[12rem_1fr]">
        {date && (
          <time dateTime={stop.event_date}>
            <span className="block font-display text-6xl leading-none">{date.toLocaleDateString('fr-FR', { day: '2-digit' })}</span>
            <span className="mt-2 block text-sm uppercase tracking-[0.14em] text-muted-foreground">
              {date.toLocaleDateString('fr-FR', { weekday: 'long', month: 'long', year: 'numeric' })}
            </span>
          </time>
        )}
        <div>
          {stop.shows.length > 0 && (
            <>
              <p className="eyebrow">Spectacle joué</p>
              <p className="mt-1 font-display text-3xl text-primary">
                {stop.shows.map((s: any, i: number) => (
                  <React.Fragment key={s.id}>
                    {i > 0 && ' · '}
                    <Link to={`/artistes/${s.slug || s.id}`} className="hover:underline">{s.name}</Link>
                  </React.Fragment>
                ))}
              </p>
            </>
          )}
          <h2 className="mt-4 text-2xl">{stop.city}</h2>
          <p className="text-muted-foreground">{[stop.venue, stop.address].filter(Boolean).join(' — ')}</p>
          <p className="mt-3 text-sm text-muted-foreground">
            {[stop.event_time, STATUS[stop.status] || stop.status].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>
    </article>
  );
};

export const FrontTour: React.FC = () => {
  const [searchParams] = useSearchParams();
  const stopId = searchParams.get('stop');
  const shows = useFrontShows();
  const events = useFrontEvents({ includeOptions: true });

  return (
    <>
      <SEOHead
        title="Tournée & Dates de Spectacles | Fatras"
        description="Suivez la tournée de Fatras - toutes les dates de nos spectacles de rue musicaux et concerts-théâtre à travers la France."
        keywords="tournée, dates spectacles, Fatras, spectacle de rue, concert-théâtre, festivals France"
      />
      <div className="px-4 py-12 md:px-10 md:py-20">
        <p className="eyebrow">Tournée</p>
        <h1 className="mt-4 text-5xl md:text-7xl">Sur la route</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">Retrouvez-nous sur scène et dans la rue, spectacle par spectacle. Les dates marquées « Option » sont en cours de confirmation.</p>

        {stopId ? (
          <>
            <SharedStop stopId={stopId} />
            <Link to="/tournee" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] hover:text-primary">
              <ArrowLeft className="h-4 w-4" />Toutes les dates
            </Link>
          </>
        ) : (
          <div className="mt-10">
            <TourDates events={events.data || []} shows={shows.data || []} loading={events.isLoading} />
          </div>
        )}
      </div>
    </>
  );
};
