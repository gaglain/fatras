// Conservative spam scoring shared by all public website forms.
// Autofill can fill the hidden trap field, so the trap alone never rejects.
export interface SpamInput {
  text: string;            // all visitor-written text joined
  honeypot?: string | null;
  elapsedMs?: number | null; // time between form display and submit
}

// "casino" alone is left out: it is a common name of French venues (Théâtre du Casino).
const KEYWORDS = [
  "viagra", "cialis", "online casino", "casino en ligne", "casino bonus", "crypto", "bitcoin", "forex",
  "backlink", "backlinks", "seo service", "seo services", "seo agency", "rank your website",
  "first page of google", "loan offer", "porn", "porno", "escort", "escorts", "betting", "nft", "nfts",
  "web design services", "increase your traffic",
];
// Whole words only, so that Pornic or Pornichet are not caught by "porn".
const KEYWORD_RE = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${KEYWORDS.map((k) => k.replace(/ /g, "\\s+")).join("|")})(?![\\p{L}\\p{N}])`,
  "u",
);

export function spamReasons({ text, honeypot, elapsedMs }: SpamInput): string[] {
  const reasons: string[] = [];
  const t = (text || "").toLowerCase();
  const urls = (t.match(/https?:\/\/|www\./g) || []).length;
  if (urls >= 3) reasons.push("links");
  if (/\[url=|<a\s+href/i.test(t)) reasons.push("markup");
  if (KEYWORD_RE.test(t)) reasons.push("keywords");
  const letters = t.replace(/[^\p{L}]/gu, "");
  const foreign = (t.match(/[\u0400-\u04FF\u4E00-\u9FFF\u0E00-\u0E7F]/g) || []).length;
  if (letters.length > 20 && foreign / letters.length > 0.3) reasons.push("script");
  if (typeof elapsedMs === "number" && elapsedMs >= 0 && elapsedMs < 2500) reasons.push("too_fast");
  if (honeypot && honeypot.trim() !== "") reasons.push("trap");
  return reasons;
}

// Reasons that actually reject a submission; empty when it is let through.
export function rejectionReasons(input: SpamInput): string[] {
  const r = spamReasons(input);
  // trap alone may be autofill; require a second signal
  if (r.length === 1 && r[0] === "trap") return [];
  return r;
}

export function isSpam(input: SpamInput): boolean {
  return rejectionReasons(input).length > 0;
}

export interface SpamLogRow {
  source: string;
  reasons: string[];
  sender_name: string | null;
  sender_email: string | null;
  content: string;
  form_id: string | null;
}

const clip = (v: unknown, max: number): string => String(v ?? "").slice(0, max);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Journal row for a rejected submission. Sizes are capped because bots control the input.
export function buildSpamLogRow(entry: {
  source: string;
  reasons: string[];
  name?: unknown;
  email?: unknown;
  fields: Array<[string, unknown]>; // [label, value] in display order
  formId?: unknown;
}): SpamLogRow {
  const lines = entry.fields
    .slice(0, 40)
    .map(([label, value]) => {
      const v = Array.isArray(value)
        ? value.map((x) => (x && typeof x === "object" ? JSON.stringify(x) : String(x))).join(", ")
        : value && typeof value === "object" ? JSON.stringify(value) : String(value ?? "");
      return v.trim() ? `${clip(label, 120)} : ${clip(v.trim(), 2000)}` : "";
    })
    .filter(Boolean);
  return {
    source: entry.source,
    reasons: entry.reasons,
    sender_name: clip(entry.name, 200).trim() || null,
    sender_email: clip(entry.email, 320).trim() || null,
    content: lines.join("\n").slice(0, 8000),
    form_id: typeof entry.formId === "string" && UUID_RE.test(entry.formId) ? entry.formId : null,
  };
}

export function fieldsText(data: unknown): string {
  if (!data || typeof data !== "object") return String(data ?? "");
  return Object.values(data as Record<string, unknown>)
    .map((v) => (Array.isArray(v) ? v.join(" ") : typeof v === "object" ? "" : String(v ?? "")))
    .join(" \n ");
}
