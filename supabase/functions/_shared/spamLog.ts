// Writes rejected public submissions to the spam journal (spam_rejections).
// Never throws: a logging failure must not change the answer given to the visitor.
import { createClient } from "npm:@supabase/supabase-js@2";
import { buildSpamLogRow } from "./antispam.ts";

const RETENTION_DAYS = 90;

export async function logSpamRejection(entry: Parameters<typeof buildSpamLogRow>[0]): Promise<void> {
  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const row = buildSpamLogRow(entry);
    if (row.form_id) {
      // Show the form's own question labels instead of technical field ids.
      const { data: form } = await supabase.from("forms").select("name, fields").eq("id", row.form_id).maybeSingle();
      if (!form) row.form_id = null;
      else {
        const defs = typeof form.fields === "string" ? JSON.parse(form.fields) : form.fields;
        const labels = new Map<string, string>((Array.isArray(defs) ? defs : []).filter((f: any) => f?.id && f?.label).map((f: any) => [String(f.id), String(f.label)]));
        const relabeled = buildSpamLogRow({ ...entry, fields: entry.fields.map(([k, v]) => [labels.get(k) ?? k, v]) });
        row.content = `Formulaire : ${String(form.name ?? "").slice(0, 200)}\n${relabeled.content}`.slice(0, 8000);
      }
    }
    const { error } = await supabase.from("spam_rejections").insert(row);
    if (error) console.error("spam journal insert failed:", error.message);
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 86400000).toISOString();
    await supabase.from("spam_rejections").delete().lt("created_at", cutoff);
  } catch (e) {
    console.error("spam journal failed:", e instanceof Error ? e.message : e);
  }
}
