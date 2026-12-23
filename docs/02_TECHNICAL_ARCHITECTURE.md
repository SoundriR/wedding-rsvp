# Technical architecture
## Avvio locale

Windows desktop shortcuts cover Home, Admin, Mobile and Stop. Resolve the real Desktop path including OneDrive. Check Docker Engine, project Supabase services and Next.js in order, waiting for readiness before opening the browser. Reuse healthy instances. Report port conflicts. Stop only project services and preserve data.

Default to loopback on port 3000. Mobile mode uses the active private LAN IPv4 for temporary demo tests. Keep browser requests same-origin where possible and keep internal services local. Never bake the observed IP into links. Changing the origin must preserve the token.

At `/admin`, use Supabase Auth email/password, a trusted admin role, server checks and RLS. Anonymous users see login. Deny non-admins. Verify refresh, logout and direct API calls. Keep credentials out of shortcuts and logs.

## Roberto & Sara — Wedding Website

**Baseline:** Next.js 14 / React 18 / TypeScript / Supabase / Mantine / CSS Modules.

## 1. Architectural principles

- Keep the existing stack.
- Prefer Next.js App Router conventions already used in the repository.
- Keep the application modular but small; this is a private wedding website, not a multi-tenant SaaS.
- Keep database access and privileged operations server-side.
- Centralize editable wedding copy/content where the current architecture supports it.
- Use Supabase migrations as the authoritative database schema history.
- Avoid new services and dependencies unless they solve a demonstrated requirement.

## 2. Logical components

### Presentation layer
- Public home/information pages.
- Personalized invitation page.
- RSVP form and feedback states.
- Admin dashboard and guest-management views.

**Phase 9 UI boundary.** Keep the existing protected route and data flow. Use local React state for search, filters, selected guest and the current Mantine panel. Reuse existing selectors and derive display data from the same authorized source. Keep counts independent of the visible subset. Never present a paginated subset as a global total. Share forms and handlers across breakpoints. Keep navigation changes local to administration. No schema, permission, API, routing or dependency changes. No token persistence in browser storage. Report unavailable data separately.

### Application layer
- Token resolution.
- Invitee-specific greeting and invitation context.
- RSVP validation and persistence.
- Admin operations and authorization.
- Content/configuration access.

### Data layer
- Supabase PostgreSQL.
- Existing migrations and database policies.
- Supabase client utilities and server-side access patterns already present in the repository.

This is a logical view, not a prescription to create new folders or abstractions. Follow the actual source tree.

## 3. Route conventions

Confirmed route conventions at the last project checkpoint:
- `/invite/[token]` — canonical personalized invitation route.
- `/rsvp/[token]` — redirects to canonical route.
- `/invite` redirects to `/`.
- `/indicazioni` redirects to the fixed Via Milano gate. `/matrimonio.ics` generates a public event using the configured origin or a local test host. Neither endpoint requires Supabase or a personal link.

Inspect `src/app` and route handlers before changing route behaviour. Preserve compatibility redirects unless there is a specific reason to remove them.

## 4. Configuration and content

Wedding content is centralized in:
- `src/config/wedding-content.ts`

Use this configuration for reusable event copy/details where appropriate. Avoid scattering duplicate hardcoded values across components.

The event date and RSVP deadline are:
- Wedding: `2027-06-02`
- First RSVP through `2027-04-30`, edits through `2027-05-02` (Europe/Rome, SQL `wedding_open`).

Other details must be verified in the current configuration; do not infer venue or schedule values from planning discussions.

## 5. Data model — conceptual view

The product requires the following concepts:
- **Invitee:** an individual invited person.
- **Group/household:** optional association between invitees (e.g. family).
- **Invitation token:** unique private identifier used to resolve the invitee.
- **RSVP response:** attendance response associated with the relevant invitee.
- **Group representative:** optional delegation within a group, subject to existing server checks.
- **Dietary information:** food requirements or notes.

The exact table names, foreign keys, cardinalities, token storage strategy and RLS policies are **not specified in this reference**. They must be read from the current Supabase migrations and code. Do not create a second model based only on this conceptual list.

## 6. Token and RSVP request flow

Expected logical flow:
1. Guest opens `/invite/[token]`.
2. Server/application validates and resolves the token.
3. The corresponding invitee context is loaded.
4. The personalized invitation is rendered.
5. RSVP input is validated.
6. The response is persisted against the correct invitee.
7. The UI confirms success and can display the saved response on subsequent access.

Implementation details must follow current server/client boundaries and Supabase policies. Never trust a client-supplied invitee ID as proof of identity; the token-to-invitee resolution must be authoritative.

## 7. Supabase and local development

Recorded local setup:
- Supabase project name: `wedding-rsvp`
- API: `127.0.0.1:54321`
- PostgreSQL: `127.0.0.1:54322`
- Studio: `127.0.0.1:54323`
- Mailpit: `127.0.0.1:55324`
- Supabase CLI was run through `npx`; recorded version `3.5.0`.
- Docker was used to run the local Supabase services.

These ports and versions are historical reference values. Check `supabase/config.toml`, package scripts and local environment before assuming they remain current.

Environment variables:
- `.env.local` is gitignored at the recorded checkpoint.
- Never commit secrets.
- Keep service-role credentials server-only.
- Use the repository's existing environment-variable names and validation approach.

## 8. Security baseline

- Admin routes and mutations must be protected by server-side authorization.
- Public invitee access must be scoped by the unique invitation token.
- Apply least privilege to Supabase access.
- Review RLS policies for every table reachable by public/guest clients.
- Never expose Supabase service-role keys to the browser.
- Validate RSVP payloads server-side.
- Avoid leaking token values and guest personal data in logs, error messages or analytics.
- Do not introduce public name lookup.

Security should be proportionate: protect tokens, admin access and guest personal data without adding unnecessary infrastructure.

## 9. Testing and verification

Historical checkpoint:
- Four Supabase migrations.
- pgTAP: 25/25 passing.
- Application tests: 17 passing.

Always rerun the relevant current scripts rather than relying on these historical results. Inspect `package.json` and Supabase test configuration to identify the actual commands.

Recommended verification for changes:
- TypeScript/lint/build checks available in the repository.
- Relevant unit/integration tests.
- Database migration and pgTAP tests for schema/policy changes.
- Manual mobile and desktop checks for UI changes.
- Guest token flow: valid token, invalid token, existing response, new response.
- Admin access: unauthenticated and authorized cases.

## 10. Deployment posture

The project was not yet hosted at the last recorded checkpoint. Deployment provider, production Supabase project, domain, DNS, email delivery and backup approach are not confirmed in this reference.

Before production:
- Create/configure production environment variables.
- Provision production Supabase project and apply migrations.
- Configure hosting compatible with Next.js.
- Configure domain and HTTPS.
- Verify admin authentication and RLS in production.
- Test real invitation links and RSVP submission end-to-end.
- Ensure no local fixture/test data is exposed.

## Pernottamento · 9.6

La migrazione incrementale `20261222000100_overnight_stay.sql` aggiunge `public.guests.overnight_stay boolean not null default false`. Aggiorna le funzioni esistenti senza cambiare permessi o RLS. `manage_wedding` verifica il ruolo amministrativo, valida il booleano e conserva il valore in modifica se omesso. `list_guest_rsvp_statuses` lo restituisce nella lista privata. `get_rsvp_guest` legge il flag dell’attore autorizzato al livello principale, mai negli elementi di `people`. La pagina dinamica usa la lettura no-store. Nessuna modifica alle RPC di invio RSVP.

## Lettura autorizzata Wedding Gift

`readRsvpGuest` arricchisce la lettura esistente con il campo facoltativo `weddingGift` solo se `get_rsvp_guest` restituisce la riga del titolare (`self`) con stato `Accepted` e la configurazione server è valida. La RPC esclude token scaduti o revocati e invitati inattivi. Il campo usa la stessa condizione individuale del calendario e non dipende da `open`.

Gli accessi HTTPS usano il GET esistente con bearer. La pagina locale con token nel percorso usa lo stesso servizio. Le risposte personalizzate hanno `no-store`. Il POST continua a restituire l’esito del salvataggio. La rilettura successiva aggiorna anche la dedica. La configurazione è isolata nei moduli `server-only`. Il requisito usa dati RSVP e schema esistenti.
