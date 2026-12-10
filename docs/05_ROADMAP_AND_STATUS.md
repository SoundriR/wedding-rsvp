# Roadmap and project status
## Roberto & Sara — Wedding Website

**Last consolidated:** 9 December 2026  
**Target event:** 2 June 2027  
**RSVP deadline:** 30 April 2027

## 1. Status interpretation

This roadmap combines known historical milestones with the remaining product work. It is not a claim that every item is currently complete. Reconcile it with the live repository before starting a task.

## 2. Recorded milestones

| Phase | Recorded outcome | Status confidence |
|---|---|---|
| Initial setup and repository assessment | Existing wedding RSVP application forked and adapted for Roberto & Sara | Historical completion reported |
| Phase 1 / 1.5 / 2 | Initial project setup and implementation groundwork | Historical completion reported; inspect repository |
| Phase 3 — Design system | CSS tokens for palette, typography, spacing, radii, subtle shadow, dividers and breakpoints | Reported completed |
| Phase 4 — Content/configuration | Central configuration at `src/config/wedding-content.ts`; local fixture scripts | Reported completed |
| Token and route work | Canonical `/invite/[token]`; `/rsvp/[token]` redirect; `/invite` fallback | Reported implemented |
| Test checkpoint | 17 application tests passing; pgTAP 25/25; four migrations | Historical checkpoint only |
| Phase 5 — Visual audit | Earlier audit found CSS 404 and invitation stuck in loading state because stale build cache affected local rendering | Issue subsequently addressed locally |
| Local CSS cache recovery | Clean `.next` cache and restart resolved local CSS 404 | Reported resolved 8 Dec 2026 |
| Figma exploration | Brand Identity page/moodboard created; Design Tokens page exists but was empty at last report; Starter plan MCP write limit encountered | Partial / optional |

## 3. Immediate next priorities

### P0 — Re-establish a reliable baseline
- Confirm current Git branch and working tree.
- Confirm latest commit and whether local changes exist.
- Start the app from a clean/reproducible state.
- Verify CSS Modules/global CSS load correctly.
- Verify Cormorant Garamond and DM Sans actually load.
- Walk through home, valid invite token, invalid token and RSVP submission.
- Run current test, lint, type-check and build scripts.

### P1 — Complete the guest-list workflow
- Inspect existing migrations and admin implementation first.
- Confirm invitee and optional group/family representation.
- Confirm token creation, uniqueness and link display.
- Confirm admin can view invitees and corresponding personalized links.
- Confirm RSVP state is visible per invitee.
- Identify any missing create/edit/import/filter operations and implement only the agreed scope.

### P2 — Complete end-to-end RSVP behaviour
- Verify attendance response persistence.
- Verify companion rules and data representation.
- Verify dietary notes.
- Verify returning to an invitation loads the saved response.
- Verify invalid token, validation, loading and success states.
- Decide and enforce RSVP update/deadline behaviour consistently.

### P3 — Visual polish and responsive QA
- Review home and invitation on mobile first.
- Review form hierarchy and confirmation state.
- Review admin usability on mobile and desktop.
- Check long names and group labels.
- Verify font assets and image handling.
- Remove visual regressions and accidental default component styles.

### P4 — Production readiness
- Decide hosting and production Supabase configuration.
- Configure environment variables and secrets.
- Apply and verify migrations in production.
- Configure domain, HTTPS and any email delivery.
- Verify admin authorization and RLS.
- Test real invitation links on mobile and production RSVP persistence.
- Confirm backup/export approach and remove fixture/test records.

## 4. Suggested delivery sequence

1. Baseline audit — no code changes unless a reproducible defect is found.
2. Guest list and token administration — database-backed end-to-end workflow.
3. RSVP end-to-end — individual responses, companions and dietary notes.
4. Visual and responsive refinement.
5. Production deployment and acceptance testing.

This order may be adjusted if repository inspection shows dependencies or partially completed work.

## 5. Release acceptance checklist

- [ ] Public site contains final approved wedding information.
- [ ] Every invitee has the correct personalized link.
- [ ] Tokens are unique and invalid tokens fail safely.
- [ ] Personalized greeting resolves to the correct invitee.
- [ ] RSVP is saved against the correct invitee.
- [ ] Companion and dietary information are persisted correctly.
- [ ] Admin can monitor invitees and RSVP status.
- [ ] Admin access is protected.
- [ ] RLS and server-side authorization have been verified.
- [ ] Mobile and desktop QA completed.
- [ ] Fonts and styles load in production.
- [ ] No fixture/test guest data is exposed.
- [ ] Production backup/export approach is understood.
- [ ] RSVP deadline (30 April 2027) is communicated and enforced according to the agreed rule.

## 6. Project constraints

- The site is for one wedding and a finite guest list.
- Avoid enterprise architecture and unnecessary operational overhead.
- Avoid framework or database migrations.
- Do not add dependencies without a concrete benefit.
- Prefer incremental changes that Codex can implement and verify in bounded tasks.
