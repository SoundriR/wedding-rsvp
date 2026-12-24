# Functional requirements
## Guest list and invitation scope

Use one row per person. The agreed working sheet has these exact headers.

| Nome | Cognome | Saluto | Gruppo | Referente gruppo | Pernottamento |
|---|---|---|---|---|---|
| Leonardo | Martucci | Caro Leonardo | Famiglia Martucci Senior | No | No |
| Giulia | | Cara Giulia | | No | Sì |

These are synthetic examples. Nome and Saluto are required. Cognome and Gruppo are optional to minimize personal data. Saluto contains the complete greeting, with surrounding whitespace trimmed. CSV field delimiters are removed during parsing and punctuation inside the field is preserved. The optional representative may respond for members of their own group under the existing authorization rules. Membership alone grants no delegation. Referente gruppo and Pernottamento accept Sì, Si, No or blank, with blank defaulting to No. Preview reports invalid rows and exact duplicates. It flags possible namesakes for review and preserves each distinct row as a separate RSVP identity. Each new guest receives a stable personal link automatically, available through the dashboard copy action. Rotation is explicit. The post-import audit checks each row and personal invitation before distribution.

Both home routes share the full experience. A valid invitation displays the stored greeting as plain text and leads directly to the guest’s RSVP. Historical records with missing or blank greetings display the shared hero. `/invite` without a token redirects to the public home. Never show another person’s data for an invalid link.

Il codice corrente genera su HTTPS un link individuale con frammento in `/invite/access`. I percorsi storici `/invite/[token]` e `/rsvp/[token]` restano compatibili. Il collaudo di link persistente, rigenerazione, revoca e anteprime con profili sintetici è tracciato nel [report post-deploy](POST_DEPLOY_AUDIT.md#d-collaudo-funzionale-e-privacy).

## Roberto & Sara — Wedding Website

**Status:** agreed product baseline; implementation status must be checked against the repository.

## 1. Actors

### Guest
A person or household invited to the wedding. The guest accesses the invitation using a private personalized URL.

### Administrator
The site owner/authorized operator who manages invitees, invitation links and RSVP monitoring.

## 2. Public website

The public site must:
- Communicate the essential wedding information clearly.
- Be responsive and mobile-first.
- Use the Editorial Wedding — Elegant & Natural visual direction.
- Provide clear navigation to the invitation/RSVP experience.
- Present only confirmed event details; editable content should be centralized where practical.

Wedding date: **2 June 2027**.\
First RSVP through **30 April 2027**, edits through **2 May 2027**.

Venue, detailed schedule, accommodation, transport, gift information and final copy must be treated as configurable content and remain subject to confirmation unless present in the current project configuration.

## 3. Guest list

The administrator must be able to maintain a database-backed guest list.

Each invitee record should represent the individual person who receives an invitation/RSVP identity. The data model must also support an optional grouping concept, such as a family or household, without assuming that every group responds as one unit.

Minimum conceptual information:
- Invitee identity/name.
- Optional group/family association.
- Unique invitation token or secure token reference.
- RSVP status/response, when submitted.
- Optional group representative flag.
- Dietary requirements or other relevant food notes, if provided.

Exact columns, constraints and relationships must follow the existing Supabase migrations. Do not invent a parallel schema without first inspecting them.

## 4. Personalized invitation link

For each invitee:
1. The system creates or assigns a unique, unguessable token.
2. The token is associated with the corresponding invitee in the database.
3. The administrator can view and copy the resulting personalized URL.
4. The guest opens the URL and the application resolves the token.
5. The invitation displays a personalized greeting, such as “Caro Roberto”.
6. The guest can submit or update the RSVP according to the supported application rules.

Token requirements:
- Tokens must be unique.
- Tokens must not expose sequential database IDs or personal information.
- Invalid or unknown tokens must fail safely and show a useful fallback.
- Do not expose a public name-search mechanism as an alternative to the token link.
- Avoid logging full tokens or unnecessary personal data.

Current HTTPS route: `/invite/access` with the credential in the fragment.\
Compatibility route: `/rsvp/[token]` redirects to `/invite/[token]`.\
Without a token, `/invite` redirects to `/`.

## 5. RSVP

The RSVP flow must support an individual response associated with the invitee.

Required functional concepts:
- Attendance response (for example, attending / not attending).
- Separate answers for each person represented, where authorized.
- Dietary requirements and food-related notes.
- A clear confirmation state after successful submission.
- Persistence in Supabase.
- Reopening the personalized link should show the current saved response, where supported by the current implementation.

Important business rule: a family/group association is not automatically permission to submit one response for every group member. The current model and UI should preserve individual RSVP identity unless an explicit product decision changes this.

Nessun accompagnatore aggiuntivo. Ogni invitato ha una risposta individuale e una nota alimentare facoltativa in testo libero. Il database applica le scadenze Europe/Rome, prima risposta entro il 30 aprile 2027, modifiche fino al 2 maggio 2027 inclusi. Il referente facoltativo può rispondere per il gruppo nei limiti della delega senza leggere note private altrui.

## 6. Administration

Accesso diretto da `/admin`, assente nel menu pubblico. `/guestList` richiede una sessione amministrativa verificata. Nessun invio massivo. La copia usa gli appunti, il fallback HTTP e infine la selezione manuale. Una risposta da verificare resta sospesa finché non viene risolta esplicitamente.

### Phase 9 · Mobile guest management requirements

- Default to active guests. Show global active RSVP counts separately from the filtered result count. Presenti, In attesa and Assenti toggle the response filter. Da verificare is independent of attendance. Use the existing review rule and display a reason only when known.
- Search names and groups. Combine search with status, group, representative, dietary notes, link availability, review and active status where supported. Provide reset and empty states. Hide inactive guests by default and retain their existing restrictions.
- Tap a name for details or copy an available link directly. Show success only when confirmed. Provide an authorized manual fallback on clipboard failure. A missing link opens review. Copy and refresh must preserve the token.
- Show greeting, response, group and representative information, dietary notes and invitation actions in the detail view. Preserve add, edit and explicit link generation. Confirm rotation and deactivation. Closing a panel restores list context.
- Keep CSV preview, import and selection export in the menu with current validation and scope. The dietary shortcut opens the active confirmed guests with non-empty notes using the same list. Do not expose private links in new export fields.
- Preserve admin-only access. Keep the public invitation unchanged. No invitation-sent flag in this phase.

## 7. Access and privacy

- Guest access is based on the private token URL; no public guest directory.
- Admin functions must require authenticated/authorized access.
- Supabase Row Level Security and server-side authorization must be consistent with the actual access model.
- Never put service-role credentials in browser code.
- Collect only data needed to manage the invitation and attendance.
- Do not expose one guest's private response to another guest.

The project requires proportionate protection for invitation tokens, admin access and personal data, not enterprise-scale security architecture.

## 8. UX and accessibility acceptance criteria

- The invitation is usable on a narrow mobile viewport without horizontal scrolling.
- Primary actions and form controls are easy to tap.
- Form labels, validation and error states are understandable.
- Loading, success, empty and invalid-token states are designed rather than left blank.
- Keyboard focus is visible and interactive controls have accessible names.
- Content hierarchy remains clear when fonts fail to load.
- RSVP submission gives clear feedback and avoids accidental duplicate actions.

## 9. Definition of done for a functional change

A change is complete when:
- It meets the relevant acceptance criteria.
- It follows the existing application patterns.
- Loading, error and success states are handled.
- Database changes, if any, include an appropriate migration.
- Relevant tests are added/updated and pass.
- No unrelated refactor or dependency was introduced.
- Documentation is updated if behaviour or a technical decision changed.

## Calendario e ingresso ospiti

Dopo la conferma personale è disponibile un evento unico anche a modifiche chiuse. L’accettazione di altri membri non lo abilita. La nota personale ha un’etichetta e compare solo se significativa. La vista alimentare contiene solo presenti attivi con nota, con ricerca e CSV limitati alla selezione.

Il 2 giugno 2027 la cerimonia inizia alle 16, seguono aperitivo alle 17, cena alle 20, torta alle 21:30 e DJ set dalle 22 a mezzanotte. La mappa di Ispra e le indicazioni su home e invito accompagnano gli ospiti all’ingresso di Via Milano. Il calendario mantiene un unico evento fino alle 00:00 del 3 giugno. Per il comportamento del pulsante vedere [04](04_DESIGN_SYSTEM.md).

## Pernottamento personale

La dedica “Una notte con noi” riguarda la notte tra il 2 e il 3 giugno 2027. Compare dopo la tenuta solo per il titolare di un invito valido con assegnazione. Nessuna conferma, camera o variazione al calendario. Il rifiuto della partecipazione non revoca l’assegnazione. La delega non la estende.

In creazione e modifica scegliere Sì o No. La scheda mostra lo stato e la lista segnala le assegnazioni con una luna accessibile. Il filtro si combina con nome, gruppo e risposta. Il totale nel pannello conta tutte le assegnazioni, comprese quelle di persone disattivate. Il filtro non restringe la vista alimentare dedicata.

## Wedding Gift · Un pensiero per noi

La dedica è una sezione autonoma dopo l’RSVP e prima del congedo. Compare con un token individuale valido, un invitato attivo, e la configurazione server abilitata e valida. Le scadenze RSVP limitano la scrittura. La dedica resta disponibile dopo la chiusura delle modifiche.

La dedica resta visibile in attesa, dopo conferma, rifiuto o reset. Revoca e disattivazione escludono le coordinate. La rilettura dopo un salvataggio riuscito aggiorna la dedica nella pagina. Il pannello parte chiuso a ogni accesso. L’IBAN si può copiare in formato compatto o selezionare manualmente.

Ogni gruppo ammette da zero a tutti i membri come referenti. Il reset amministrativo rimuove risposta e note della sola persona selezionata. Il link consente una nuova prima risposta entro il 30 aprile 2027.
