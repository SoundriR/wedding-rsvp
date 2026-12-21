# Technical decisions and constraints
## 18 December 2026 · Approved scope and current status

Approved architecture decisions are recorded in the table below. Phase 4A implementation evidence is pending.

## Decision register

This document separates established decisions from matters that remain open.

## 1. Confirmed decisions

| ID | Decision | Rationale / consequence |
|---|---|---|
| ADR-001 | Keep Next.js 14, React 18 and TypeScript | Existing implementation; no migration justified. |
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

A new decision should record:
- Context/problem.
- Decision.
- Alternatives considered (only meaningful alternatives).
- Consequences and migration impact.
- Date/status.

Do not silently reverse a confirmed decision. Explain the concrete reason and update this file if a change is warranted.
