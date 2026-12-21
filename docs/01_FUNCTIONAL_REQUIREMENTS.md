# Functional requirements
## 21 December 2026 · Guest list and invitation scope

Use one row per person. The agreed working sheet has these exact headers.

| Nome | Cognome | Saluto | Gruppo | Referente gruppo |
|---|---|---|---|---|
| Marco | Rossi | Caro | Famiglia Rossi | No |
| Giulia | Bianchi | Cara | Famiglia Rossi | Sì |

These are synthetic examples. Compose “Caro Marco,” from Saluto and Nome. Leave Gruppo blank if unused. The optional representative may respond for members of their own group under the existing authorization rules. Membership alone grants no delegation. Verify accepted values against the importer. Never map a legacy companion flag to representative permissions. Validate import mapping before loading real data. Flag ambiguous duplicates for review. Each row has an independent RSVP and a system-generated link available through a copy action beside the guest in the authorized dashboard. Copying after refresh or restart must return the same valid link. Rotation is an explicit action.

Both home routes share the full experience. A valid invitation opens with the guest’s name and leads directly to their RSVP. Public visitors can enter a code via `/invite`. Never show another person’s data for an invalid link.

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
RSVP deadline: **30 April 2027**.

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

Canonical route: `/invite/[token]`.\
Legacy/compatibility route: `/rsvp/[token]` redirects to the canonical route.\
Fallback route: `/invite`.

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

Open details to verify in the repository:
- No additional unnamed companion flow is planned.
- Whether dietary requirements are free text, predefined options or both.
- Whether RSVP updates are allowed after initial submission and until what cutoff.
- Whether the deadline is enforced in the UI only or also in server/database logic.

## 6. Administration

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
