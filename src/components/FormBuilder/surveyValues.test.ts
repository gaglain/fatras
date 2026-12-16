import { describe, it, expect } from 'vitest';
import { formatTimecode, summarizeDatePoll, summarizeChoices, collectTimedComments, summarizeNumbers } from './surveyValues';

describe('survey summaries', () => {
  it('formats a position in the media as minutes and seconds', () => {
    expect(formatTimecode(75)).toBe('1:15');
    expect(formatTimecode(3725)).toBe('1:02:05');
  });

  it('picks the date with the most yes votes, then the most maybes', () => {
    const slots = ['2027-01-10', '2027-01-11', '2027-01-12'];
    const rows = summarizeDatePoll(slots, [
      { '2027-01-10': 'yes', '2027-01-11': 'yes', '2027-01-12': 'no' },
      { '2027-01-10': 'yes', '2027-01-11': 'yes', '2027-01-12': 'yes' },
      { '2027-01-10': 'no', '2027-01-11': 'maybe' },
    ]);
    expect(rows.map((r) => [r.yes, r.maybe, r.no])).toEqual([[2, 0, 1], [2, 1, 0], [1, 0, 1]]);
    expect(rows.map((r) => r.best)).toEqual([false, true, false]);
  });

  it('marks no best date when nobody said yes', () => {
    expect(summarizeDatePoll(['2027-01-10'], [{ '2027-01-10': 'no' }])[0].best).toBe(false);
  });

  it('counts choices as a share of people who answered', () => {
    const { answered, rows } = summarizeChoices(['A', 'B'], ['A', ['A', 'B'], '', undefined, 'B', 'A']);
    expect(answered).toBe(4);
    expect(rows).toEqual([{ option: 'A', count: 3, percent: 75 }, { option: 'B', count: 2, percent: 50 }]);
  });

  it('averages ratings', () => {
    expect(summarizeNumbers([5, 4, '', 3])).toEqual({ count: 3, average: 4 });
  });

  it('orders everyone\'s comments by their position in the media', () => {
    const all = collectTimedComments([
      { author: 'Léa', value: [{ t: 90, text: 'pont trop long' }] },
      { author: 'Tom', value: [{ t: 12, text: 'intro ok' }, { t: 200, text: ' ' }] },
    ]);
    expect(all.map((c) => `${c.author}@${c.t}`)).toEqual(['Tom@12', 'Léa@90']);
  });
});
