import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { TourEvent, TourShow, filterEventsByShow, isOption, showKey } from '@/lib/tourFilter';

const chip = 'text-[0.6875rem] font-semibold uppercase tracking-[0.18em] border px-3 py-2 transition-colors';

/** Liste des dates : filtre par spectacle (gardé dans l'adresse) et spectacle joué mis en avant. */
export const TourDates: React.FC<{ events: TourEvent[]; shows: TourShow[]; loading?: boolean; limit?: number }> = ({ events, shows, loading, limit }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('spectacle');
  const selected = shows.find((s) => showKey(s) === requested) || null;

  const select = (key: string | null) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (key) next.set('spectacle', key); else next.delete('spectacle');
      return next;
    }, { replace: true });

  const filtered = filterEventsByShow(events, shows, selected ? showKey(selected) : null);
  const visible = limit ? filtered.slice(0, limit) : filtered;

  return (
    <div>
      {shows.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer les dates par spectacle">
          <button type="button" aria-pressed={!selected} onClick={() => select(null)}
            className={`${chip} ${!selected ? 'border-foreground bg-foreground text-background' : 'border-border-subtle text-muted-foreground hover:border-foreground hover:text-foreground'}`}>
            Tous les spectacles
          </button>
          {shows.map((s) => {
            const active = selected?.id === s.id;
            return (
              <button key={s.id} type="button" aria-pressed={active} onClick={() => select(showKey(s))}
                className={`${chip} ${active ? 'border-primary bg-primary text-primary-foreground' : 'border-border-subtle text-muted-foreground hover:border-foreground hover:text-foreground'}`}>
                {s.name}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="mt-8 h-24 animate-pulse bg-muted" aria-busy="true" />
      ) : visible.length === 0 ? (
        <p className="mt-8 border-t border-border py-8 text-muted-foreground">
          {selected ? `Aucune date annoncée pour « ${selected.name} » pour le moment.` : 'Les prochaines dates seront annoncées ici.'}
        </p>
      ) : (
        <ul className="mt-8 border-t border-border">
          {visible.map((event) => {
            const date = new Date(event.start_date);
            const place = [event.venue, event.city].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ');
            return (
              <li key={event.id} className="grid grid-cols-[4.5rem_1fr] gap-x-4 gap-y-2 border-b border-border py-5 md:grid-cols-[9rem_1.2fr_1fr_auto] md:items-center md:gap-x-8">
                <time dateTime={event.start_date} className="row-span-2 md:row-span-1">
                  <span className="block font-display text-4xl leading-none md:text-5xl">{date.toLocaleDateString('fr-FR', { day: '2-digit' })}</span>
                  <span className="mt-1 block text-xs uppercase tracking-[0.14em] text-muted-foreground">
                    {date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })}
                  </span>
                </time>
                <div>
                  {event.artist?.name ? (
                    <Link to={`/artistes/${event.artist.slug || event.artist.id}`} className="font-display text-xl leading-tight text-primary hover:underline md:text-2xl">
                      {event.artist.name}
                    </Link>
                  ) : (
                    <span className="font-display text-xl leading-tight text-muted-foreground md:text-2xl">Spectacle à préciser</span>
                  )}
                  <p className="eyebrow mt-1">Spectacle joué</p>
                  {isOption(event) && (
                    <span className="mt-2 inline-block border border-primary px-2 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
                      Option · à confirmer
                    </span>
                  )}
                </div>
                <div className="col-start-2 md:col-start-auto">
                  <p className="font-medium">{event.title}</p>
                  {place && <p className="text-sm text-muted-foreground">{place}</p>}
                </div>
                {event.booking_url && /^https?:\/\//.test(event.booking_url) && (
                  <a href={event.booking_url} target="_blank" rel="noopener noreferrer" className="col-start-2 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] hover:text-primary md:col-start-auto">
                    Billetterie<ArrowUpRight className="h-4 w-4" />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
