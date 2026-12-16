// Readable text for one form answer (date polls and timed comments are stored as objects).
const pad = (n: number) => String(n).padStart(2, "0");

export const formatTimecode = (seconds: number): string => {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
};

const formatSlot = (slot: string): string => {
  const [d, t] = String(slot).split("T");
  const date = new Date(`${d}T12:00:00Z`);
  if (isNaN(date.getTime())) return String(slot);
  const label = date.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return t ? `${label} à ${t}` : label;
};

const VOTES: Record<string, string> = { yes: "Oui", maybe: "Peut-être", no: "Non" };

export function formatAnswer(value: unknown): string {
  if (value === null || value === undefined || value === "") return "-";
  if (Array.isArray(value)) {
    if (value.length && value.every((c) => c && typeof c === "object" && typeof (c as any).t === "number")) {
      return [...(value as any[])].sort((a, b) => a.t - b.t).map((c) => `[${formatTimecode(c.t)}] ${c.text}`).join("\n");
    }
    return value.join(", ");
  }
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([slot, vote]) => `${formatSlot(slot)} : ${VOTES[String(vote)] || String(vote)}`)
      .join("\n");
  }
  return String(value);
}

export const escapeHtml = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
