import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Music2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

export type TileCategory = 'spectacles' | 'tournee' | 'musique' | 'photos';

export interface MasonryShow { id: string; slug?: string | null; name: string; genre?: string | null; image?: string | null; official_photos?: string[] | null }
export interface MasonryEvent { id: string; title: string; start_date: string; city?: string | null; venue?: string | null; artist?: { name?: string | null } | null }

type Size = 'big' | 'wide' | 'tall' | 'normal';
type Tile =
  | { kind: 'show'; key: string; category: 'spectacles'; size: Size; show: MasonryShow }
  | { kind: 'photo'; key: string; category: 'photos'; size: Size; src: string; alt: string }
  | { kind: 'event'; key: string; category: 'tournee'; size: Size; event: MasonryEvent }
  | { kind: 'music'; key: string; category: 'musique'; size: Size };

const FILTERS: { value: 'tous' | TileCategory; label: string }[] = [
  { value: 'tous', label: 'Tous' },
  { value: 'spectacles', label: 'Spectacles' },
  { value: 'tournee', label: 'Tournée' },
  { value: 'musique', label: 'Musique' },
  { value: 'photos', label: 'Photos' },
];

const SIZE_CLASS: Record<Size, string> = {
  big: 'col-span-2 row-span-2',
  wide: 'col-span-2',
  tall: 'row-span-2',
  normal: '',
};

/** Compose la mosaïque : spectacles en grand, photos, dates et musique intercalées. */
export function buildTiles(shows: MasonryShow[], events: MasonryEvent[], hasMusic: boolean): Tile[] {
  const showTiles: Tile[] = shows.map((show, i) => ({
    kind: 'show', key: `show-${show.id}`, category: 'spectacles', size: i === 0 ? 'big' : i % 2 ? 'tall' : 'wide', show,
  }));
  const photoTiles: Tile[] = shows
    .flatMap((s) => (s.official_photos || []).filter((src) => src && src !== s.image).map((src) => ({ src, alt: s.name })))
    .slice(0, 10)
    .map((p, i) => ({ kind: 'photo', key: `photo-${i}`, category: 'photos', size: i % 5 === 3 ? 'wide' : 'normal', ...p }));
  const eventTiles: Tile[] = events.slice(0, 3).map((event) => ({
    kind: 'event', key: `event-${event.id}`, category: 'tournee', size: 'normal', event,
  }));
  const extras: Tile[] = [...(hasMusic ? [{ kind: 'music', key: 'music', category: 'musique', size: 'normal' } as Tile] : []), ...eventTiles];

  const tiles: Tile[] = [];
  const photos = [...photoTiles];
  showTiles.forEach((tile) => {
    tiles.push(tile);
    const extra = extras.shift();
    if (extra) tiles.push(extra);
    tiles.push(...photos.splice(0, 2));
  });
  return [...tiles, ...extras, ...photos];
}

const overlay = 'absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-foreground/85 via-foreground/20 to-transparent p-5 md:p-7 text-background transition-colors duration-500 group-hover:from-foreground/95 group-hover:via-foreground/60';
const img = 'absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105';
const tag = 'text-[0.6875rem] font-semibold uppercase tracking-[0.18em]';

export const MasonryGrid: React.FC<{ shows: MasonryShow[]; events: MasonryEvent[]; hasMusic: boolean; loading?: boolean }> = ({ shows, events, hasMusic, loading }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('filtre');
  const filter = FILTERS.some((f) => f.value === requested) ? (requested as 'tous' | TileCategory) : 'tous';
  const [photo, setPhoto] = React.useState<{ src: string; alt: string } | null>(null);

  const tiles = React.useMemo(() => buildTiles(shows, events, hasMusic), [shows, events, hasMusic]);
  const visible = filter === 'tous' ? tiles : tiles.filter((t) => t.category === filter);
  const available = FILTERS.filter((f) => f.value === 'tous' || tiles.some((t) => t.category === f.value));

  const setFilter = (value: string) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value === 'tous') next.delete('filtre'); else next.set('filtre', value);
      return next;
    }, { replace: true });

  return (
    <section id="spectacles" className="scroll-mt-16" aria-label="Spectacles, dates et photos">
      <div className="flex flex-wrap gap-x-6 gap-y-2 px-4 pb-5 md:px-10" role="group" aria-label="Filtrer la mosaïque">
        {available.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={`${tag} border-b-2 pb-1 transition-colors ${filter === f.value ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 auto-rows-[46vw] lg:auto-rows-[23vw] px-4 md:px-10" aria-busy="true">
          <div className="col-span-2 row-span-2 animate-pulse bg-muted" />
          <div className="animate-pulse bg-secondary" />
          <div className="animate-pulse bg-muted" />
        </div>
      ) : visible.length === 0 ? (
        <p className="px-4 py-16 text-muted-foreground md:px-10">Rien à afficher pour le moment.</p>
      ) : (
        <div className="grid grid-flow-dense grid-cols-2 lg:grid-cols-4 auto-rows-[46vw] lg:auto-rows-[23vw] px-4 md:px-10">
          {visible.map((tile) => {
            const size = SIZE_CLASS[tile.size];
            if (tile.kind === 'show') {
              const { show } = tile;
              return (
                <Link key={tile.key} to={`/artistes/${show.slug || show.id}`} className={`group relative overflow-hidden bg-muted ${size}`}>
                  {show.image && <img src={show.image} alt={show.name} loading="lazy" className={img} />}
                  <div className={overlay}>
                    {show.genre && <span className={`${tag} text-background/80`}>{show.genre}</span>}
                    <span className="mt-2 font-display text-2xl md:text-4xl leading-tight">{show.name}</span>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100">
                      Découvrir le spectacle<ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              );
            }
            if (tile.kind === 'photo') {
              return (
                <button key={tile.key} type="button" onClick={() => setPhoto({ src: tile.src, alt: tile.alt })} className={`group relative overflow-hidden bg-muted text-left ${size}`} aria-label={`Agrandir la photo — ${tile.alt}`}>
                  <img src={tile.src} alt={tile.alt} loading="lazy" className={img} />
                  <div className={`${overlay} opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity`}>
                    <span className={`${tag} text-background/80`}>Photo</span>
                    <span className="mt-1 font-display text-lg">{tile.alt}</span>
                  </div>
                </button>
              );
            }
            if (tile.kind === 'event') {
              const { event } = tile;
              const date = new Date(event.start_date);
              return (
                <a key={tile.key} href="#tournee" className={`group flex flex-col justify-between overflow-hidden bg-foreground p-5 md:p-7 text-background transition-colors hover:bg-primary hover:text-primary-foreground ${size}`}>
                  <span className={`${tag} opacity-70`}>En tournée</span>
                  <span>
                    <span className="block font-display text-5xl md:text-6xl leading-none">{date.toLocaleDateString('fr-FR', { day: '2-digit' })}</span>
                    <span className="mt-1 block text-sm uppercase tracking-[0.14em]">{date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</span>
                    <span className="mt-3 block font-display text-lg leading-tight line-clamp-2">{event.city || event.venue || event.title}</span>
                  </span>
                </a>
              );
            }
            return (
              <a key={tile.key} href="#musique" className={`group flex flex-col justify-between overflow-hidden bg-primary p-5 md:p-7 text-primary-foreground transition-colors hover:bg-foreground hover:text-background ${size}`}>
                <span className={`${tag} opacity-80`}>Musique</span>
                <Music2 className="h-10 w-10 md:h-14 md:w-14" strokeWidth={1.25} />
                <span className="font-display text-xl md:text-2xl leading-tight">Spotify, Deezer, Apple Music</span>
              </a>
            );
          })}
        </div>
      )}

      <Dialog open={!!photo} onOpenChange={(o) => !o && setPhoto(null)}>
        <DialogContent className="max-w-5xl border-0 bg-transparent p-0 shadow-none">
          <DialogTitle className="sr-only">{photo?.alt}</DialogTitle>
          {photo && <img src={photo.src} alt={photo.alt} className="max-h-[85vh] w-full object-contain" />}
        </DialogContent>
      </Dialog>
    </section>
  );
};
