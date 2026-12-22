# Resend webhook monitoring

## Personalized booking emails

- [x] Expose the shared assistant in the contact's new-message form and the inline email compose tab, preserving reviewable HTML drafts.

- [x] Add programmer/show inputs and a reviewable AI draft in the email composer.
- [x] Generate through authenticated server-side Lovable AI with cancellation and visible errors.
- [x] Test draft safety rules (2 passing tests), actual SDK generation, function authentication rejection, and isolated desktop/mobile presentation. Authenticated end-to-end checks are unavailable for this external Supabase project.

- [x] Add an administrator-only Resend event monitor in Preferences.
- [x] Show delivery statuses, pagination and attempt errors from Resend.
- [x] Replay failed events through Resend with confirmation and deduplicated analytics.
- [x] Validate six tests, live replay receipt (HTTP 200), and isolated desktop/mobile rendering with actual provider data. Authenticated end-to-end checks are unavailable on this external Supabase project; no analytics row was found for the replayed event.
## Surveys in forms

- [x] Date poll field (Oui / Peut-être / Non per date) and timed comments on a video or audio, in both form layouts.
- [x] Summary view of answers (counts, bars, averages, best date, comments on a timeline).
- [x] Participants see other people's date votes and timed comments on the public form.
- [x] Written summary of free-text answers generated on demand (signed-in generation not exercised: no session available here).

## Buzz messaging pilot

- [ ] Connect https://fatras.communities.buzz.xyz and validate bidirectional messaging on a single test channel. Verified 18 Dec: the relay announces requires_nip_fi=true; the CLI docs say a human adapter session cannot authorize an agent key, and the "Agent setup" page only configures local agents on the user's Mac (no key or token for a server). Unattended access therefore needs either the community allowlist (relay virtual issuer, off by default, enabled by the Buzz operator) or an agent grant from Buzz. Membership page checked 18 Dec: only Members / Invite / Links, no service-key list (the user's "Fatras" account is Owner). NIP-FA documents an agent grant (owner adapter session + agent key, POST /v1/nip-fi/agent-grant, limited lifetime) but the app exposes neither the session nor the grant. Waiting on: Buzz's answer on a service key or exportable agent grant for hosted communities. No messages transferred yet.

## Public site: one-page masonry redesign

- [x] One-page home (mosaic with filters, Tournée, Musique, Compagnie, Contact), minimal header and footer; checked in the browser on desktop and mobile.
- [x] Spotify / Deezer / Apple Music links and home texts editable in Gestion du site → Accueil (screen not opened signed-in; Spotify player not reachable from the sandbox).
- [x] Inner pages (catalogue, show detail with its four tabs, /tournee, free pages, contact) use the same header, footer and style; tour dates filter by show and name the show played; contact form lets the visitor pick a show (checked in the browser, desktop and mobile).
- [ ] Contact-form messages are emailed but not stored: send-contact-form logs a foreign-key error when saving the submission (placeholder form id). Not fixed; offered to the user.
- [ ] Legal pages (/mentions-legales, /cgv, /politique-confidentialite) return "Page non trouvée": they were never published as site pages. Waiting on: the user's legal texts.
- [ ] Per-show streaming links (album/playlist on each show page).
