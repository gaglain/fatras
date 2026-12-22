# Architecture rules

- The Resend event receiver uses its dedicated endpoint signing secret, with the legacy name as a fallback, and rejects unsigned event deliveries because each provider webhook has a distinct signature.
- Resend webhook monitoring reads provider delivery history server-side for administrators only and replays through the provider, so no signing secret or privileged credential reaches the browser.
- Persist the provider event ID and original timestamp in Resend analytics, with a unique index on that ID, so retries do not inflate engagement or change its chronology.
- Booking email drafting uses an authenticated management-team Edge Function with request-local Lovable AI Responses streaming and server-resolved show/template facts; generated plain text is escaped into a reviewable draft and never sent automatically.
- All new-message entry points reuse BookingEmailAssistant, including the contact template form and inline compose tab, so drafting is discoverable regardless of the email screen.
- All Resend calls in Edge Functions go through _shared/resendClient.ts (connector gateway), because RESEND_API_KEY is a gateway connection key, not a provider key.
- Public website forms filter spam server-side via _shared/antispam.ts (timing + content signals; a filled trap field alone never rejects, due to autofill) and answer bots with a fake success.
- Public forms read other participants' answers only through the get_form_shared_answers RPC, which returns the name field plus survey-type fields that have sharing on, because form_submissions stays owner-only and holds contact details.
- New AI calls in Edge Functions use npm:@lovable.dev/ai-gateway with the generated types in _shared/ai-gateway; survey summaries read answers with the caller's JWT so row-level rules decide access.
- Answer formatting for emails, tasks and AI prompts lives in _shared/formAnswer.ts, since survey answers are stored as objects, not strings.
- Signature line-break handling lives in _shared/signatureHtml.ts, imported by both the app and the campaign sender, so previews and sent emails cannot diverge; HTML-authored signatures are never altered.
- Every rejection by _shared/antispam.ts is recorded through _shared/spamLog.ts into spam_rejections (size-capped, pruned after 90 days, readable by management roles only), because visitors get a fake success and a wrong rejection would otherwise be invisible.
- The public home (FrontHome) is a fixed one-page layout whose texts and streaming links live in one app_settings row (key in src/lib/onePageSettings.ts, anon-readable by policy); it no longer renders page-builder blocks, because the mosaic fills itself from shows, photos and confirmed events.
