# Roberto & Sara — Wedding Website
## Stato verificato il 22 dicembre 2026 · Fase 10.1

Il pernottamento è una dedica privata assegnata alla singola persona dagli amministratori. È indipendente dalla risposta RSVP e dal gruppo. Il congelamento richiede il collaudo del proprietario.

Il dominio canonico è [saraeroberto.it](https://saraeroberto.it/). Vercel serve Next 16.5.3 con Node 24.x da un deploy CLI. Il codice locale su `codex/working` è allineato al fork alla SHA `7b9279e`. Vercel non associa una SHA al deploy attivo. Gli esiti e le verifiche aperte sono nel [report post-deploy](POST_DEPLOY_AUDIT.md). Il flusso di manutenzione è in [RELEASE](RELEASE.md).

## Anagrafiche e importazione v1.0.0-rc.2

Nome e saluto completo sono le informazioni principali. Il cognome è facoltativo per limitare la raccolta dei dati personali. Ogni riga distinta crea una scheda RSVP e un link personale, anche in caso di omonimia. Il collaudo usa profili sintetici sullo stack Docker. [Procedura di importazione e audit](RELEASE.md#importazione-reale-e-audit)

## Project overview and source-of-truth index

**Document status:** updated reference\
**Last consolidated:** 22 December 2026\
**Wedding date:** 2 June 2027\
**First RSVP:** 30 April 2027 · **Edits:** 2 May 2027 inclusive (Europe/Rome)

## 1. Purpose

The project is a premium digital wedding invitation and guest-management website for Roberto and Sara. It must combine an elegant public-facing experience with a practical, secure-enough RSVP workflow and a lightweight administration area.

This is a bounded private project, not a SaaS product. Prefer the simplest maintainable implementation that satisfies the requirements. Avoid unnecessary infrastructure, abstractions, migrations and dependencies.

## 2. Source-of-truth rules

Use this documentation together with the current repository. **The repository is authoritative for what is actually implemented.** These documents record agreed intent and the latest consolidated project context; they do not override the code or database migrations.

When sources disagree:
1. Inspect the current branch, code, migrations and tests.
2. Preserve working behaviour unless a concrete defect or requirement justifies a change.
3. Treat items labelled *planned*, *to verify* or *open decision* as not yet implemented/approved.
4. Update the relevant reference document after a material architectural or product decision.

## 3. Technology baseline

- Next.js 16.5.3 — App Router, Webpack e proxy
- React e React DOM 19.3.1
- TypeScript 5.9.3
- Supabase JS 2.121.0 e SSR 0.12.7 con PostgreSQL 15 locale e 17.12 nei due progetti cloud
- Mantine 7.17.8
- CSS Modules
- Local development uses Supabase CLI and Docker.

Do not propose a framework/database migration or add dependencies unless repository inspection demonstrates a specific need.

## 4. Product scope

### Public website
- Present wedding information in a refined, editorial experience.
- Provide venue, schedule and practical information when final content is available.
- Provide a personalized invitation/RSVP journey.

### Guest and RSVP management
- Store invitees in the database, including names and optional family/group association.
- Generate an individual unique token and personalized link for each invitee.
- Resolve the token to the corresponding invitee record.
- Display a personalized greeting (for example, “Caro [Nome]”).
- Collect individual RSVP answers, optional group representative information and dietary requirements.
- Allow the administrator to inspect invitees, their links and RSVP status.

### Administration
- Protected admin area for managing the guest list and monitoring confirmations.
- Provide a direct copy action per invitee and open the invitation from its detail view.
- Support the operational workflow of preparing and distributing invitations.

## 5. Historical context through 9 December

- Repository working directory previously used: `C:\Users\robys\OneDrive\Documents\Projects\wedding-rsvp`
- Git branch last reported: `codex/working`
- Earlier checkpoint commit: `79e0577`
- The branch was reported clean and aligned with GitHub at that checkpoint; it was not the production `main` branch and the site was not yet hosted.
- Local Supabase project: `wedding-rsvp`
- Local services previously used: API `127.0.0.1:54321`, PostgreSQL `127.0.0.1:54322`, Studio `127.0.0.1:54323`, Mailpit `127.0.0.1:55324`.
- Four migrations were present at the recorded checkpoint.
- Database tests: pgTAP 25/25 at the recorded checkpoint.
- Application tests: 17 passing at the recorded checkpoint.
- `.env.local` is gitignored.
- Canonical invite route: `/invite/[token]`.
- `/rsvp/[token]` redirects to the canonical invite route.
- `/invite` redirects to the public home.
- No public guest-name search is intended.
- Central wedding content configuration: `src/config/wedding-content.ts`.
- Local fixture scripts exist.
- On 8 December 2026, a stale `.next` cache caused CSS 404s during local development. This was resolved by preserving the old `.next` folder temporarily and starting `next dev` with a clean build cache. No code, database, API or dependency changes were made for that fix.

These are historical checkpoints, not a guarantee of current repository state. Recheck before acting.

## 6. Document index

| File | Purpose |
|---|---|
| `01_FUNCTIONAL_REQUIREMENTS.md` | Product scope, user journeys and acceptance criteria |
| `02_TECHNICAL_ARCHITECTURE.md` | Stack, application boundaries, data concepts and security |
| `03_TECHNICAL_DECISIONS.md` | Confirmed decisions, rationale and open decisions |
| `04_DESIGN_SYSTEM.md` | Visual direction, palette, typography and UX rules |
| `05_ROADMAP_AND_STATUS.md` | Delivery phases, known status and next steps |

## 7. How to use this knowledge base

Before proposing implementation:
- Read the relevant reference document.
- Inspect the repository and current migrations.
- Identify what already exists and what is missing.
- Propose the smallest coherent increment.
- Define verification steps proportional to the change.
- Update documentation when decisions or status materially change.

## Wedding Gift

«Un pensiero per noi» è la dedica facoltativa degli sposi negli inviti personalizzati. Il titolare del link la vede dopo la presenza confermata e può aprire le coordinate per un bonifico. Il sito pubblico conserva l’esperienza attuale. [Requisiti e visibilità](01_FUNCTIONAL_REQUIREMENTS.md).
