import React, { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sparkles, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { DatePollGrid } from './DatePollGrid';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { FormData, FormField } from './types';
import { TimedMediaPlayer, TimedMediaHandle } from './TimedMediaPlayer';
import {
  collectTimedComments, formatAnswer, formatTimecode, respondentName, summarizeChoices, summarizeNumbers,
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

const WrittenSummary: React.FC<{ formId: string }> = ({ formId }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ paragraphs: string[]; highlights: string[] } | null>(null);

  const generate = async () => {
    setBusy(true); setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Connectez-vous pour rédiger le résumé');
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/summarize-form-responses`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ formId }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'La rédaction du résumé a échoué');
      setResult({ paragraphs: body.paragraphs || [], highlights: body.highlights || [] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'La rédaction du résumé a échoué');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          <span className="flex items-center gap-2"><Sparkles className="h-4 w-4" />Résumé rédigé · Lovable AI</span>
          <Button size="sm" variant={result ? 'outline' : 'default'} onClick={generate} disabled={busy}>
            {busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {busy ? 'Rédaction en cours...' : result ? 'Rédiger à nouveau' : 'Rédiger le résumé'}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {error && <p role="alert" className="text-destructive">{error}</p>}
        {!result && !error && !busy && (
          <p className="text-muted-foreground">Un texte de synthèse est écrit à partir des réponses actuelles. Il n'est pas enregistré : relancez-le quand de nouvelles réponses arrivent.</p>
        )}
        {result && (
          <>
            {result.paragraphs.map((p, i) => <p key={i} className="whitespace-pre-wrap leading-relaxed">{p}</p>)}
            {result.highlights.length > 0 && (
              <ul className="list-disc space-y-1 pl-5">
                {result.highlights.map((h, i) => <li key={i}>{h}</li>)}
              </ul>
            )}
          </>
        )}
      </CardContent>
    </Card>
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
      <WrittenSummary key={form.id} formId={form.id} />
      {fields.map((field) => {
        const values = people.map((p) => p.data[field.id]);
        const named = people.map((p) => ({ name: p.name, value: p.data[field.id] }));
        const answered = values.filter((v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)).length;
        let body: React.ReactNode;

        if (field.type === 'date_poll') {
          body = <DatePollGrid field={field} people={named} />;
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
