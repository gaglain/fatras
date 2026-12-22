import { describe, it, expect } from 'vitest';
import { filterEventsByShow } from './tourFilter';

const shows = [
  { id: 'a', slug: 'a-l-epreuve-des-paves', name: "A l'épreuve des Pavés !" },
  { id: 'b', slug: 'a-corps-perdus', name: 'A corps perdus' },
];
const events = [
  { id: '1', title: 'Festival 1', start_date: '2027-06-20', artist_id: 'a' },
  { id: '2', title: 'Festival 2', start_date: '2027-07-01', artist_id: 'b' },
  { id: '3', title: 'Sans spectacle', start_date: '2027-07-02', artist_id: null },
];

describe('filtre des dates de tournée par spectacle', () => {
  it('ne garde que les dates du spectacle choisi', () => {
    expect(filterEventsByShow(events, shows, 'a-corps-perdus').map((e) => e.id)).toEqual(['2']);
  });
  it('montre toutes les dates sans spectacle choisi ou avec un spectacle inconnu', () => {
    expect(filterEventsByShow(events, shows, null)).toHaveLength(3);
    expect(filterEventsByShow(events, shows, 'inconnu')).toHaveLength(3);
  });
});
