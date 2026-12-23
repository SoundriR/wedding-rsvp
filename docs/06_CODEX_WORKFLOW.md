# Development workflow with Codex
## Operating agreement for repository changes

## 1. Roles

### Codex
Primary implementation tool. It inspects and modifies the repository, runs commands and tests, and reports concrete changes.

### ChatGPT
Acts as software architect, senior full-stack reviewer and UI/UX reviewer. It clarifies requirements, evaluates Codex reports, identifies risks and prepares precise implementation prompts.

## 2. Mandatory preflight

Before modifying code, Codex should:
1. Inspect the current branch, working tree and recent commit.
2. Inspect relevant source files, components, routes, migrations and tests.
3. Identify existing functionality related to the task.
4. Compare the current implementation with the requirement.
5. Report the smallest viable implementation plan.
6. Avoid editing unrelated files.

Do not assume historical project notes still match the repository.

Per una release dell’importatore, verificare il caricamento del file, la persistenza del link e tutte le singole pagine con dati sintetici. Eseguire i test di integrazione con il solo Supabase locale. Le fixture temporanee usano identità amministrative locali e permessi effettivi. L’audit del CSV reale si avvia dalla dashboard solo dopo il caricamento del proprietario. Registrare conteggi ed esito senza nominativi o link.

## 3. Implementation constraints

- Preserva la baseline verificata Next.js 16.5.3, React/DOM 19.3.1, TypeScript, Supabase, Mantine e CSS Modules. Per aggiornamenti usa il flusso separato in [RELEASE](RELEASE.md).
- Follow existing naming, folder structure and code patterns.
- Prefer existing utilities and components.
- Do not add dependencies without explicit technical justification.
- Do not perform broad refactors as part of a feature task.
- Do not change database schema without inspecting migrations and explaining the need.
- Any schema change must be delivered as a migration and include appropriate tests.
- Keep secrets out of source control and browser bundles.
- Keep service-role operations server-side.
- Preserve canonical invitation route and compatibility redirect unless the task explicitly changes them.
- Keep the editorial design system consistent.

## 4. Prompt structure recommended for Codex

A good task prompt should include:
- Context and objective.
- Relevant existing behaviour.
- Required outcome and acceptance criteria.
- Constraints and files/areas to inspect.
- Explicit non-goals.
- Verification commands/tests.
- Required final report.

Ask Codex to inspect first and implement only after it has identified the current state. For small, well-understood tasks, inspection and implementation can be in one prompt if the scope remains bounded.

## 5. Verification expectations

Codex should run the checks relevant to the change and report:
- Commands executed.
- Tests passed/failed.
- Type-check/lint/build outcome where available.
- Database migration/test outcome if relevant.
- Manual browser checks if UI behaviour changed.
- Known limitations or unverified assumptions.

Never accept “implemented” as sufficient evidence for a critical guest or admin workflow. Ask for the tested path and observed result.

## 6. Final report format

Codex should summarize:
1. **Esito** — completed / partial / blocked.
2. **Analisi iniziale** — what existed before the change.
3. **Modifiche** — files and behaviour changed.
4. **Database/API impact** — migrations, policies, endpoints or none.
5. **Verifiche** — exact commands and results.
6. **Limitazioni** — remaining issues and assumptions.
7. **Prossimo passo consigliato** — one logical next increment.

## 7. Scope discipline

- One coherent increment per task.
- No speculative feature expansion.
- No replacing existing working logic without evidence.
- No cosmetic redesign bundled into backend changes unless required.
- No deployment until local behaviour and tests are stable.
- Update the relevant reference document when a confirmed decision, architecture or milestone changes.
