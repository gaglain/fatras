import React from 'react';
import { cn } from '@/lib/utils';
import { FormField } from './types';
import { DatePollGrid } from './DatePollGrid';
import { useSharedAnswers } from './useSharedAnswers';
import { PollAnswer, PollVote, VOTE_LABELS, formatSlot, pollSlots } from './surveyValues';

const VOTES: PollVote[] = ['yes', 'maybe', 'no'];
const ACTIVE: Record<PollVote, string> = {
  yes: 'bg-primary text-primary-foreground border-primary',
  maybe: 'bg-secondary text-secondary-foreground border-foreground/40',
  no: 'bg-destructive text-destructive-foreground border-destructive',
};

interface Props {
  field: FormField;
  value: PollAnswer | undefined;
  onChange: (value: PollAnswer | undefined) => void;
  disabled?: boolean;
  formId?: string;
}

export const DatePollField: React.FC<Props> = ({ field, value, onChange, disabled, formId }) => {
  const slots = pollSlots(field);
  const { data: others = [] } = useSharedAnswers(formId, !disabled && field.showOthers !== false);
  const voters = others.map((o) => ({ name: o.name, value: o.answers[field.id] })).filter((o) => o.value);
  if (slots.length === 0) {
    return <p className="text-sm text-muted-foreground">Aucune date proposée pour l'instant.</p>;
  }
  const answer = value || {};
  const setVote = (slot: string, vote: PollVote) => {
    const next = { ...answer };
    if (next[slot] === vote) delete next[slot];
    else next[slot] = vote;
    onChange(Object.keys(next).length ? next : undefined);
  };

  return (
    <div className="space-y-3">
    {voters.length > 0 && (
      <div className="rounded-md border p-2">
        <p className="px-2 pt-1 text-xs font-medium text-muted-foreground">Réponses des autres participants</p>
        <DatePollGrid field={field} people={voters} />
      </div>
    )}
    <div className={cn('divide-y rounded-md border', disabled && 'pointer-events-none')}>
      {slots.map((slot) => (
        <div key={slot} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm font-medium capitalize">{formatSlot(slot)}</span>
          <div className="flex gap-1.5" role="group" aria-label={formatSlot(slot)}>
            {VOTES.map((vote) => (
              <button
                key={vote}
                type="button"
                aria-pressed={answer[slot] === vote}
                onClick={() => setVote(slot, vote)}
                className={cn(
                  'flex-1 rounded-md border px-3 py-1.5 text-sm transition-colors sm:flex-initial',
                  answer[slot] === vote ? ACTIVE[vote] : 'border-border bg-background text-muted-foreground hover:border-foreground/40',
                )}
              >
                {VOTE_LABELS[vote]}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
    </div>
  );
};
