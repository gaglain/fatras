import { FormField } from './types';

export type PollVote = 'yes' | 'maybe' | 'no';
export type PollAnswer = Record<string, PollVote>;
export interface TimedComment { t: number; text: string }

export const VOTE_LABELS: Record<PollVote, string> = { yes: 'Oui', maybe: 'Peut-être', no: 'Non' };

const pad = (n: number) => String(n).padStart(2, '0');

/** 75 -> "1:15", 3725 -> "1:02:05" */
export const formatTimecode = (seconds: number): string => {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
};

/** A slot is "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm". */
export const formatSlot = (slot: string): string => {
  const [d, t] = String(slot).split('T');
  const date = new Date(`${d}T12:00:00`);
  if (isNaN(date.getTime())) return String(slot);
  const label = date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  return t ? `${label} · ${t}` : label;
};

export const pollSlots = (field: Pick<FormField, 'options'>): string[] =>
  (field.options || []).filter((s) => /^\d{4}-\d{2}-\d{2}/.test(s));

export const isPollAnswer = (v: any): v is PollAnswer =>
  !!v && typeof v === 'object' && !Array.isArray(v);

export const isTimedComments = (v: any): v is TimedComment[] =>
  Array.isArray(v) && v.every((c) => c && typeof c === 'object' && typeof c.t === 'number');

export interface SlotSummary { slot: string; yes: number; maybe: number; no: number; best: boolean }

/** Best date = most "Oui"; ties are broken by the most "Peut-être". */
export const summarizeDatePoll = (slots: string[], answers: any[]): SlotSummary[] => {
  const rows = slots.map((slot) => {
    const row = { slot, yes: 0, maybe: 0, no: 0, best: false };
    answers.forEach((a) => {
      const vote = isPollAnswer(a) ? a[slot] : undefined;
      if (vote === 'yes' || vote === 'maybe' || vote === 'no') row[vote] += 1;
    });
    return row;
  });
  const topYes = Math.max(0, ...rows.map((r) => r.yes));
  if (topYes > 0) {
    const topMaybe = Math.max(...rows.filter((r) => r.yes === topYes).map((r) => r.maybe));
    rows.forEach((r) => { r.best = r.yes === topYes && r.maybe === topMaybe; });
  }
  return rows;
};

export interface ChoiceSummary { option: string; count: number; percent: number }

/** Percent is the share of people who answered the question. */
export const summarizeChoices = (options: string[], values: any[]): { answered: number; rows: ChoiceSummary[] } => {
  const lists = values
    .map((v) => (Array.isArray(v) ? v : v === undefined || v === null || v === '' ? [] : [v]))
    .filter((l) => l.length > 0);
  const answered = lists.length;
  const rows = options.map((option) => {
    const count = lists.filter((l) => l.includes(option)).length;
    return { option, count, percent: answered ? Math.round((count / answered) * 100) : 0 };
  });
  return { answered, rows };
};

export const summarizeNumbers = (values: any[]): { count: number; average: number | null } => {
  const nums = values.filter((v) => v !== '' && v !== null && v !== undefined).map(Number).filter((n) => !isNaN(n));
  return { count: nums.length, average: nums.length ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : null };
};

export const collectTimedComments = (entries: { author: string; value: any }[]) =>
  entries
    .flatMap((e) => (isTimedComments(e.value) ? e.value.map((c) => ({ ...c, author: e.author })) : []))
    .filter((c) => c.text?.trim())
    .sort((a, b) => a.t - b.t);

/** Readable text for any answer, used in lists, details and exports. */
export const formatAnswer = (field: FormField | undefined, value: any): string => {
  if (value === null || value === undefined || value === '') return '-';
  if (isTimedComments(value) && (field?.type === 'media_review' || value.length > 0)) {
    return [...value].sort((a, b) => a.t - b.t).map((c) => `[${formatTimecode(c.t)}] ${c.text}`).join(' | ') || '-';
  }
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
  if (isPollAnswer(value)) {
    return Object.entries(value)
      .map(([slot, vote]) => `${formatSlot(slot)} : ${VOTE_LABELS[vote as PollVote] || vote}`)
      .join(' | ') || '-';
  }
  return String(value);
};

/** Name shown for a respondent: a "nom" field, else the first short text, else the email. */
export const respondentName = (fields: FormField[], data: Record<string, any>, index: number): string => {
  const texts = fields.filter((f) => f.type === 'text' && data?.[f.id]);
  const named = texts.filter((f) => /nom|name/i.test(f.label));
  const pick = named.length ? named : texts.slice(0, 1);
  const name = pick.map((f) => String(data[f.id]).trim()).filter(Boolean).join(' ');
  if (name) return name;
  const email = fields.find((f) => f.type === 'email' && data?.[f.id]);
  return email ? String(data[email.id]) : `Réponse ${index + 1}`;
};
