import { describe, it, expect } from 'vitest';
import { searchItems } from './searchMatch';

const contacts = [
  { id: '1', first_name: 'Stéphane', last_name: 'PILLET', email: 'bauledairs@gmail.com', company: "Festival Baule d'Airs / l'Embouchure" },
  { id: '2', first_name: 'Béatrice', last_name: 'Huc', email: 'b.huc@example.org', company: 'Mairie' },
];
const text = (c: (typeof contacts)[number]) => [c.first_name, c.last_name, c.email, c.company];
const ids = (q: string) => searchItems(contacts, q, text).map((c) => c.id);

describe('searchItems', () => {
  it('trouve par email', () => expect(ids('bauledairs@gmail.com')).toEqual(['1']));
  it('ignore accents et majuscules', () => expect(ids('stephane pillet')).toEqual(['1']));
  it('accepte le nom avant le prénom', () => expect(ids('PILLET Stéphane')).toEqual(['1']));
  it('tolère une lettre doublée par erreur', () => expect(ids('Stéphane PILLLET')).toEqual(['1']));
  it('cherche aussi dans la structure', () => expect(ids('baule d airs')).toEqual(['1']));
  it('ne renvoie rien si un mot ne correspond pas', () => expect(ids('stephane huc')).toEqual([]));
  it('borne le nombre de résultats', () => expect(searchItems(contacts, '', text, 1)).toHaveLength(1));
});

describe('ligatures', () => {
  it('trouve « Sœur » en tapant « soeur »', () => {
    const items = [{ n: 'Compagnie Sœur Anne' }, { n: 'Autre' }];
    expect(searchItems(items, 'soeur', (i) => [i.n])).toEqual([items[0]]);
  });
});

describe('sans limite', () => {
  it('renvoie tous les contacts correspondants quand la limite est infinie', () => {
    const many = Array.from({ length: 120 }, (_, i) => ({ n: `Stéphane ${i}` }));
    expect(searchItems(many, 'stephane', (i) => [i.n], Infinity)).toHaveLength(120);
  });
});
