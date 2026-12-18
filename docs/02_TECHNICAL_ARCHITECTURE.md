# Technical architecture
## 18 December 2026 · Approved scope and current status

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

Phase 4B target routes:
- `/invite/[token]` — canonical personalized invitation route.
- `/rsvp/[token]` — redirects to canonical route.
- `/invite` — redirect to / without a code form.

Inspect `src/app` and route handlers before changing route behaviour. Preserve compatibility redirects unless there is a specific reason to remove them.

## 4. Configuration and content

Wedding content is centralized in:
- `src/config/wedding-content.ts`

Use this configuration for reusable event copy/details where appropriate. Avoid scattering duplicate hardcoded values across components.

The event date and RSVP deadline are:
- Wedding: `2027-06-02`
- First reply through 2027-04-30, edits through 2027-05-02 (Europe/Rome)

Other details must be verified in the current configuration; do not infer venue or schedule values from planning discussions.

## 5. Data model — conceptual view

The product requires the following concepts:
- **Invitee:** an individual invited person.
- **Group/household:** optional association between invitees (e.g. family).
- **Invitation token:** unique private identifier used to resolve the invitee.
- **RSVP response:** attendance response associated with the relevant invitee.
- **Delegate:** explicit, optional and unique per group. No plus-ones.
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

## 4B · Persistence and permissions

Retain encrypted link recovery, RLS and the existing schema where possible. One active wedding event, unique guest/event response. Programme items are presentation data. Preserve historical rows. Surface ambiguous conversions for review. Avoid duplicate counts.
Resolve the actor from the token. Check current role, group and every target server-side in the transaction. Protect direct RPC access. Return only necessary fields. Reject stale or unauthorized writes atomically. Never expose another token. Enforce first submission before 2027-05-01 00:00 and edits before 2027-05-03 00:00, Europe/Rome, per persisted response.
