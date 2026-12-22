// Recherche tolérante partagée par les sélecteurs (contacts, événements, tâches, spectacles).
// Ignore la casse et les accents, accepte les mots dans n'importe quel ordre,
// et en dernier recours les lettres doublées par erreur (« PILLLET » → « PILLET »).

export const normalizeSearch = (value: unknown): string =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^a-z0-9@.]+/g, ' ')
    .trim();

const collapseRepeats = (value: string) => value.replace(/(.)\1+/g, '$1');

const tokens = (query: string) => normalizeSearch(query).split(' ').filter(Boolean);

/** Filtre `items` : chaque mot de la recherche doit figurer dans le texte de l'élément. */
export function searchItems<T>(items: T[], query: string, getText: (item: T) => unknown[], limit = 50): T[] {
  const words = tokens(query);
  if (words.length === 0) return items.slice(0, limit);

  const indexed = items.map((item) => ({ item, hay: normalizeSearch(getText(item).filter(Boolean).join(' ')) }));

  const strict: T[] = [];
  for (const { item, hay } of indexed) {
    if (words.every((w) => hay.includes(w))) {
      strict.push(item);
      if (strict.length >= limit) return strict;
    }
  }
  if (strict.length > 0) return strict;

  // Aucun résultat exact : on tolère les lettres répétées (fautes de frappe courantes).
  const loose = words.map(collapseRepeats);
  const fallback: T[] = [];
  for (const { item, hay } of indexed) {
    const h = collapseRepeats(hay);
    if (loose.every((w) => h.includes(w))) {
      fallback.push(item);
      if (fallback.length >= limit) break;
    }
  }
  return fallback;
}
