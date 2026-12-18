// Line breaks of an email signature, shared by the app and the campaign sender.
// A signature typed by hand (plain lines, possibly mixed with a few tags) keeps its
// line breaks; a signature that is already HTML (template, pasted table) is left
// untouched, because its newlines are only source formatting.
const BLOCK = "div|p|ul|ol|li|h[1-6]|table|thead|tbody|tfoot|tr|td|th|br|img|hr|blockquote";
const AFTER_BLOCK = new RegExp(`(<\\/?(?:${BLOCK})\\b[^>]*>)[ \\t]*\\r?\\n[ \\t]*`, "gi");
const BEFORE_BLOCK = new RegExp(`[ \\t]*\\r?\\n[ \\t]*(?=<\\/?(?:${BLOCK})\\b)`, "gi");
// a newline with visitor-typed text on both sides
const TYPED_LINE = /[^>\s][ \t]*\r?\n[ \t]*[^<\s]/;

export function signatureLineBreaks(signature: string | null | undefined): string {
  const s = (signature ?? "").trim();
  if (!s || !TYPED_LINE.test(s)) return s;
  return s.replace(AFTER_BLOCK, "$1").replace(BEFORE_BLOCK, "").replace(/\r?\n/g, "<br/>");
}
