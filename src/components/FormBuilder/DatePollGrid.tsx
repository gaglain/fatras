import React from 'react';
import { cn } from '@/lib/utils';
import { FormField } from './types';
import { VOTE_LABELS, PollVote, formatSlot, isPollAnswer, pollSlots, summarizeDatePoll } from './surveyValues';

const VOTE_CELL: Record<PollVote, string> = {
  yes: 'bg-primary/15 text-foreground',
  maybe: 'bg-secondary text-secondary-foreground',
  no: 'bg-destructive/10 text-muted-foreground',
};

/** Framadate-style grid: one row per participant, one column per date, totals and best date. */
export const DatePollGrid: React.FC<{ field: FormField; people: { name: string; value: any }[] }> = ({ field, people }) => {
  const slots = pollSlots(field);
  const voters = people.filter((p) => isPollAnswer(p.value));
  const rows = summarizeDatePoll(slots, voters.map((p) => p.value));
  if (slots.length === 0) return <p className="text-sm text-muted-foreground">Aucune date proposée.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-sm">
        <thead>
          <tr>
            <th className="p-2 text-left font-medium text-muted-foreground">Participant</th>
            {rows.map((r) => (
              <th key={r.slot} className={cn('p-2 text-center font-medium capitalize', r.best && 'bg-primary/10 text-primary')}>
                {formatSlot(r.slot)}
                {r.best && <div className="text-[10px] font-semibold uppercase tracking-wide">Meilleure date</div>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {voters.map((p, i) => (
            <tr key={i} className="border-t">
              <td className="p-2">{p.name}</td>
              {rows.map((r) => {
                const vote = p.value[r.slot] as PollVote | undefined;
                return (
                  <td key={r.slot} className={cn('p-2 text-center', vote && VOTE_CELL[vote])}>
                    {vote ? VOTE_LABELS[vote] : '—'}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr className="border-t-2 font-medium">
            <td className="p-2">Total</td>
            {rows.map((r) => (
              <td key={r.slot} className={cn('p-2 text-center tabular-nums', r.best && 'bg-primary/10')}>
                {r.yes} oui{r.maybe > 0 && ` · ${r.maybe} peut-être`}{r.no > 0 && ` · ${r.no} non`}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      {voters.length === 0 && <p className="pt-2 text-sm text-muted-foreground">Personne n'a encore voté.</p>}
    </div>
  );
};
