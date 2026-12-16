import React, { useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { FormData, FormField } from './types';
import { TimedMediaPlayer, TimedMediaHandle } from './TimedMediaPlayer';
import {
  VOTE_LABELS, PollVote, collectTimedComments, formatAnswer, formatSlot, formatTimecode, isPollAnswer,
  pollSlots, respondentName, summarizeChoices, summarizeDatePoll, summarizeNumbers,
} from './surveyValues';

interface Row { id: string; data: Record<string, any> }
interface Props { form: FormData; submissions: Row[] }

const Bar: React.FC<{ label: string; count: number; percent: number }> = ({ label, count, percent }) => (
  <div className="space-y-1">
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <span className="min-w-0 break-words">{label}</span>
      <span className="shrink-0 tabular-nums text-muted-foreground">{count} · {percent} %</span>
    </div>
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
    </div>
  </div>
);

const VOTE_CELL: Record<PollVote, string> = {
  yes: 'bg-primary/15 text-foreground',
  maybe: 'bg-secondary text-secondary-foreground',
  no: 'bg-destructive/10 text-muted-foreground',
};

const DatePollSummary: React.FC<{ field: FormField; people: { name: string; value: any }[] }> = ({ field, people }) => {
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

const MediaReviewSummary: React.FC<{ field: FormField; people: { name: string; value: any }[] }> = ({ field, people }) => {
  const player = useRef<TimedMediaHandle>(null);
  const comments = collectTimedComments(people.map((p) => ({ author: p.name, value: p.value })));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <TimedMediaPlayer ref={player} url={field.mediaUrl || ''} kind={field.mediaKind} />
      <div className="max-h-[420px] space-y-1.5 overflow-y-auto">
        {comments.length === 0 && <p className="text-sm text-muted-foreground">Aucun commentaire pour l'instant.</p>}
        {comments.map((c, i) => (
          <button
            key={i}
            type="button"
            onClick={() => player.current?.seek(c.t)}
            className="flex w-full items-start gap-2 rounded-md border p-2 text-left text-sm hover:border-primary/50 hover:bg-accent"
            title="Aller à ce passage"
          >
            <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-primary">{formatTimecode(c.t)}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-muted-foreground">{c.author}</span>
              <span className="whitespace-pre-wrap break-words">{c.text}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export const FormSummary: React.FC<Props> = ({ form, submissions }) => {
  const people = useMemo(
    () => submissions.map((s, i) => ({ name: respondentName(form.fields, s.data, submissions.length - 1 - i), data: s.data || {} })),
    [form.fields, submissions],
  );
  const fields = form.fields.filter((f) => !['heading', 'paragraph'].includes(f.type));

  if (submissions.length === 0) {
    return <div className="py-12 text-center text-muted-foreground">Aucune réponse à résumer pour ce formulaire.</div>;
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{submissions.length}</span> réponse{submissions.length > 1 ? 's' : ''} à « {form.name} »
      </p>
      {fields.map((field) => {
        const values = people.map((p) => p.data[field.id]);
        const named = people.map((p) => ({ name: p.name, value: p.data[field.id] }));
        const answered = values.filter((v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)).length;
        let body: React.ReactNode;

        if (field.type === 'date_poll') {
          body = <DatePollSummary field={field} people={named} />;
        } else if (field.type === 'media_review') {
          body = <MediaReviewSummary field={field} people={named} />;
        } else if (['select', 'radio', 'checkbox'].includes(field.type)) {
          const { rows } = summarizeChoices(field.options || [], values);
          body = <div className="space-y-3">{rows.map((r) => <Bar key={r.option} label={r.option} count={r.count} percent={r.percent} />)}</div>;
        } else if (field.type === 'rating') {
          const { average } = summarizeNumbers(values);
          const { rows } = summarizeChoices(['5', '4', '3', '2', '1'], values.map((v) => (v ? String(v) : '')));
          body = (
            <div className="space-y-3">
              <p className="text-2xl font-semibold tabular-nums">{average ?? '—'} <span className="text-base font-normal text-muted-foreground">/ 5 en moyenne</span></p>
              {rows.map((r) => <Bar key={r.option} label={`${r.option} ★`} count={r.count} percent={r.percent} />)}
            </div>
          );
        } else if (field.type === 'number') {
          const { average } = summarizeNumbers(values);
          body = <p className="text-2xl font-semibold tabular-nums">{average ?? '—'} <span className="text-base font-normal text-muted-foreground">en moyenne</span></p>;
        } else {
          const texts = named.filter((p) => p.value !== undefined && p.value !== null && p.value !== '');
          body = texts.length === 0
            ? <p className="text-sm text-muted-foreground">Aucune réponse.</p>
            : (
              <ul className="max-h-64 space-y-1.5 overflow-y-auto text-sm">
                {texts.map((p, i) => (
                  <li key={i} className="rounded-md border p-2 whitespace-pre-wrap break-words">{formatAnswer(field, p.value)}</li>
                ))}
              </ul>
            );
        }

        return (
          <Card key={field.id}>
            <CardHeader className="pb-3">
              <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                <span className="min-w-0 break-words">{field.label}</span>
                <Badge variant="secondary">{answered} réponse{answered > 1 ? 's' : ''}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>{body}</CardContent>
          </Card>
        );
      })}
    </div>
  );
};
