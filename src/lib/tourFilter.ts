export interface TourEvent {
  id: string;
  title: string;
  start_date: string;
  status?: string | null;
  city?: string | null;
  venue?: string | null;
  booking_url?: string | null;
  artist_id?: string | null;
  artist?: { id?: string; name?: string | null; slug?: string | null } | null;
}

export interface TourShow { id: string; slug?: string | null; name: string }

/** Clé d'un spectacle dans l'adresse de la page : son slug, sinon son identifiant. */
export const showKey = (show: TourShow) => show.slug || show.id;

/** Dates d'un spectacle donné ; sans spectacle choisi (ou inconnu), toutes les dates. */
export function filterEventsByShow<T extends TourEvent>(events: T[], shows: TourShow[], key: string | null): T[] {
  const show = key ? shows.find((s) => showKey(s) === key) : undefined;
  if (!show) return events;
  return events.filter((e) => e.artist_id === show.id);
}

/** Une option est une date posée mais pas encore confirmée. */
export const isOption = (event: TourEvent) => event.status === 'option';
