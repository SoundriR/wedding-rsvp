# Technical decisions and constraints
## 18 December 2026 · Approved scope and current status

Approved architecture decisions are recorded in the table below. See 05 for current verification.

## Decision register

This document separates established decisions from matters that remain open.

## 1. Confirmed decisions

| ID | Decision | Rationale / consequence |
|---|---|---|
| ADR-001 | Baseline storica Next.js 14 e React 18, superata dalla Fase 10 | I commit `c56992a` e `e36f18e` documentano la migrazione a Next.js 16 e React 19. |
| ADR-002 | Keep Supabase/PostgreSQL | Existing database and local development workflow. |
| ADR-003 | Keep Mantine and CSS Modules | Existing UI stack; avoid unnecessary dependency changes. |
| ADR-004 | Use `/invite/[token]` as canonical personalized route | One canonical entry point for invitation links. |
| ADR-005 | Redirect `/rsvp/[token]` to `/invite/[token]` | Compatibility with older links/routes. |
| ADR-006 | Do not provide public guest-name search | Personalized token links are the intended access mechanism and reduce exposure of the guest list. |
| ADR-007 | Centralize wedding content in `src/config/wedding-content.ts` | Avoid duplicated event content and simplify updates. |
| ADR-008 | Use local Supabase CLI + Docker for development | Reproducible local database/backend workflow. |
| ADR-009 | Use local font assets/integration for Cormorant Garamond and DM Sans | Avoid relying on a blocked external Google Fonts request in the development environment. |
| ADR-010 | Keep scope proportionate to a private wedding website | Avoid SaaS-level infrastructure, abstraction and security overhead. |
| ADR-011 | Use Supabase Auth at `/admin` | Knowing a URL grants no admin rights. Avoid permanent admin links. |
| ADR-012 | Fix port 3000 and automate Windows startup | Preserve bookmarks and prevent duplicate servers. |
| ADR-013 | Share the homepage across public and personal routes | Preserve guest context during all section navigation. |
| ADR-014 | Generate one reusable URL per person | Group membership never grants access to other responses. |
| ADR-015 | Test phones on private LAN before online preview | Confirm actual mobile layout before adjusting spacing. |
| ADR-016 | Use one mobile-first guest list with contextual panels | Search, review and dietary views share filters, components and existing data. |
| ADR-017 | Keep link copying independent from link rotation and delivery | A copy action leaves the token unchanged and cannot establish delivery. |
| ADR-018 | Use an optional group representative | Only explicit delegation permits replies for other people in the same group. |

## 2. Visual decisions

- Direction: **Editorial Wedding — Elegant & Natural**.
- Mood: premium digital invitation, romantic and natural, with editorial restraint.
- Palette: Warm Ivory, Soft Champagne, Sage Green, Deep Olive, Warm Taupe and Charcoal.
- Typography: Cormorant Garamond for editorial/display hierarchy; DM Sans for interface and body text.
- Mobile-first and responsive design take priority.
- Avoid generic wedding templates, overly decorative UI and conventional admin-dashboard aesthetics.

See `04_DESIGN_SYSTEM.md` for the current token reference.

## 3. Development workflow decisions

- Codex is the primary tool for repository implementation and code modification.
- ChatGPT acts as software architect/reviewer: clarify requirements, inspect reported outputs, identify risks and prepare precise Codex tasks.
- Work incrementally; each task should have a bounded scope and explicit verification.
- Inspect existing code before proposing structural changes.
- Do not add a dependency merely for convenience when the existing stack can solve the problem.

## 4. Historical operational decision

On 8 December 2026, local development showed CSS 404 errors due to a stale `.next` cache. The issue was resolved by moving/preserving the previous cache and starting Next.js with a clean `.next` state. No application source, database, API or dependency change was needed.

Do not treat this as an application defect or repeat code changes to solve it without reproducing the issue.

## 5. Open decisions — do not assume

The following are not confirmed by the available project record:
- Production hosting provider and plan.
- Production Supabase plan/project.
- Domain name and DNS configuration.
- Transactional email provider or whether invitations will be sent manually.
- Final venue, event schedule and public-facing copy.
- Final importer file format and column mapping and bulk-import workflow.
- Use the existing review flag from RSVP history. Missing links and blank groups do not set it. Keep the existing CSV Link column empty to prevent disclosure of personal URLs.
- Optional delivery tracking remains deferred beyond Phase 9.
- Whether RSVP edits are allowed after submission and cutoff enforcement.
- Backup/export and retention policy.
- Whether a custom admin role model is needed beyond the existing authentication approach.

Resolve each only when needed, after inspecting the current implementation and constraints.

## 6. Change-control rule

Dal 22 dicembre 2026 lo stack corrente e le decisioni cloud verificate sono nel [report post-deploy](POST_DEPLOY_AUDIT.md). La release procede per deploy CLI esplicito, con Preview protetta, database separati e approvazione per le operazioni in produzione. La SHA dell’artefatto attivo va ricostruita soltanto da evidenze verificabili. Il commit `7b9279e` introduce il frammento per gli inviti HTTPS e i grant server dell’archivio, mantenendo compatibili i percorsi storici.

A new decision should record:
- Context/problem.
- Decision.
- Alternatives considered (only meaningful alternatives).
- Consequences and migration impact.
- Date/status.

Do not silently reverse a confirmed decision. Explain the concrete reason and update this file if a change is warranted.

## Fase 9.3 · Calendario e rifiniture

La route GET /matrimonio.ics usa src/util/calendar.ts e la configurazione della home. Il primo istante include +02:00, la fine dell’ultima voce passa al giorno dopo con lo stesso offset estivo. ICS in UTC, CRLF e folding a 75 ottetti. Google riceve solo campi pubblici e nessun referrer. Il relay include in lettura /images/Ispra.svg, /matrimonio.ics e /indicazioni.

Il flag event_responses.review deriva da note di gruppo storiche, risposte discordanti o copertura incompleta con risposta. La migrazione assegna No Response agli ambigui. Il conteggio usa il flag sui soli attivi. Saluto e disponibilità del link sono problemi separati. La scelta nulla in modifica conserva la verifica.

## Fase 9.4 · Accesso ospiti e calendario

La sede ufficiale in Via Luigi Cadorna resta distinta dall’ingresso ospiti di Via Milano. Home e invito puntano al cancello configurato in wedding-content.ts. Il redirect pubblico fisso /indicazioni riusa la stessa destinazione senza leggere parametri o dati personali. Il file ICS ora legge l’host della richiesta per i test locali sulla porta 3000. L’origine HTTPS configurata ha priorità sia per ICS sia per Google. Il campo GEO integra il link leggibile nella descrizione.

Dopo il caricamento il pulsante propone ICS su iPhone e iPad (anche Mac con multitouch), Google Calendar su Android e la scelta su desktop o dispositivi sconosciuti. Il gesto ricontrolla la piattaforma. Su mobile compare un solo collegamento diretto. Su desktop la scelta si apre al clic. La conferma spetta all’utente. Gli eventi già importati non si aggiornano automaticamente.

## Fase 9.5 · Scorrimento

Dopo la rilettura della risposta salvata, il titolo riceve il focus con preventScroll. Un solo requestAnimationFrame lo allinea sotto la barra tramite scroll-margin-top se ha ancora il focus. Nessun ascolto permanente dei resize di visualViewport. Il ridimensionamento delle barre mobili durante lo scorrimento non deve richiamare il riepilogo.

## Fase 9.7 · Anagrafica e saluto

Saluto contiene la frase completa. Le schede storiche con saluto mancante mostrano la hero condivisa. Cognome vuoto viene salvato come `NULL`. Il confronto dei nominativi considera anche due cognomi assenti e richiede revisione manuale degli omonimi. La migrazione incrementale `20261222000300_guest_identity.sql` aggiorna le RPC esistenti conservando le autorizzazioni. Le correzioni dei saluti demo risiedono in `supabase/local`.

## v1.0.0-rc.2 · Importazione e audit

Nome e saluto bastano per creare l’invito. Manteniamo il cognome facoltativo per minimizzare i dati. Un omonimo con dati distinti riceve una scheda indipendente, mentre due righe identiche richiedono correzione. Il CSV UTF-8 mantiene tutte e sei le intestazioni e interpreta i campi quotati. Il saluto resta completo, compresa la punteggiatura all’interno del campo. La migrazione `20261223000100_wedding_csv_import.sql` registra una ricevuta per ripetere una conferma senza creare nuove schede o sostituire i link. L’audit dalla dashboard verifica pagina e anagrafica per ogni riga prima degli invii.

## Fase 9.6 · Assegnazione individuale

L’assegnazione resta sul profilo personale, indipendente dalla delega. La revoca ha effetto ricaricando lo stesso link. Il CSV crea soltanto nuovi invitati e continua a rifiutare i duplicati. L’assenza della sesta colonna mantiene compatibilità con i file precedenti. Un amministratore revoca scegliendo No nella scheda.

## Wedding Gift · autorizzazione e configurazione

Il perimetro di lettura resta quello del token individuale. L’applicazione aggiunge le coordinate dopo la verifica del token e del titolare attivo. Il gruppo, l’apertura del modulo e le risposte degli altri membri sono indipendenti. La validazione server combina il formato nazionale dal registro Swift e la checksum MOD 97. Il valore demo esatto è ammesso solo in locale con configurazione esplicita, anche in una build locale. Vercel Preview e Production lo rifiutano. [Registro Swift](https://www.swift.com/sites/default/files/files/iban-registry_4.pdf).

Il flag delegate è individuale. La migrazione 20261224000100 rimuove l’indice wedding_delegate. Il reset mantiene review e usa lo stesso ordine dei lock della scrittura RSVP.
