# Design system

## Saluto personalizzato nella hero

Il saluto rimane centrato in Cormorant Garamond. Le frasi lunghe vanno a capo e la hero cresce in altezza. Anche una parola molto lunga può andare a capo. Le schede del pannello mobile usano lo stesso testo completo e lo lasciano andare a capo.
## 18 December 2026 · Approved scope and current status

Review the portrait phone layout first at 360×800, 390×844, 393×852 and 430×932. Check tablet and desktop afterwards. Record viewport and zoom before changing whitespace or illustration placement. Confirm on physical phones, including browser bars and keyboard.

On a valid invitation show “Caro Marco,” or the corresponding greeting immediately without scrolling. Keep flowers clear of long names. Logo, menu, footer and back-to-top stay in the invitation. “Scopri la giornata” goes to the programme. Nella versione osservata il 22 dicembre 2026 la home pubblica presenta le informazioni della giornata. Il modulo di risposta compare nell’esperienza personale dopo la risoluzione di un invito valido. Testare ricarica e navigazione indietro durante il collaudo sintetico.

## Editorial Wedding — Elegant & Natural

**Product:** Roberto & Sara — digital wedding invitation\
**Visual priority:** premium editorial experience, natural warmth and mobile usability.

## 1. Art direction

The website should feel like a carefully art-directed wedding stationery piece translated into a digital experience.

Keywords:
- Editorial
- Elegant
- Natural
- Romantic, but restrained
- Warm and tactile
- Contemporary and timeless

Avoid:
- Generic wedding website templates.
- Excessive floral clip-art or ornamental flourishes.
- Overuse of script fonts.
- Saturated colours and pure white backgrounds.
- Heavy shadows, glossy gradients and excessive rounded cards.
- A generic SaaS/admin-dashboard appearance.

## 2. Colour palette

The following hex values are the recorded design-system palette. Keep token names consistent with the existing CSS variables where possible.

| Token / role | Hex | Intended use |
|---|---|---|
| Warm Ivory | `#F7F4ED` | Main page/background surface |
| Soft Champagne | `#E8DFD0` | Secondary warm surface, subtle emphasis |
| Sage Green | `#89947D` | Muted botanical accent |
| Deep Olive | `#535C48` | Strong natural accent, selected states |
| Warm Taupe | `#A99C8A` | Supporting text, borders and details |
| Charcoal | `#33332F` | Primary text and high-contrast elements |

Do not introduce pure white or saturated accent colours without a clear design reason. Check the actual CSS custom properties before editing; the table is a reference, not permission to duplicate tokens.

## 3. Typography

### Display / editorial
**Cormorant Garamond**
- Couple names.
- Main headings.
- Editorial statements and selected prominent dates.
- Use weight, size and line-height with restraint.

### Interface / body
**DM Sans**
- Body copy.
- Form labels and controls.
- Navigation, buttons and utility information.
- Admin interface data.

Local font integration was selected because Google Fonts requests were blocked by the development proxy at the time. A previous audit reported that the fonts were not yet loading; the later CSS cache fix did not itself establish that font loading was resolved. Verify the current repository and browser network/computed styles before considering typography complete.

## 4. Layout and composition

- Mobile-first responsive layouts.
- Clear vertical rhythm and generous whitespace.
- Editorial hierarchy rather than a stack of generic cards.
- Restrained dividers and borders.
- Use image crops and aspect ratios deliberately.
- Keep important wedding details easy to scan.
- Ensure the invitation and RSVP form are comfortable on small screens.
- Avoid horizontal overflow at narrow widths.

Use the spacing, radius, shadow and breakpoint tokens already present in the repository. Do not invent a competing token scale.

## 5. Components and interaction

### Public experience
- Strong typographic hero and clear couple/date identity.
- Navigation should remain simple and understandable.
- Information sections should feel like a coherent editorial page.
- RSVP call-to-action must be visually clear without overpowering the design.

### Personalized invitation
- Personalized greeting should be prominent and natural.
- Guest identity and event details should be clear.
- Form should feel integrated into the invitation, not like a generic form embed.
- Validation and confirmation states must use the same visual language.

### Administration · Phase 9

Use the three screens in Invitati-mobile.pdf as a visual reference. The footer showing demo page numbers belongs to the mockup only.

1. **Invitati.** Compact Roberto & Sara brand and menu. Title and + Aggiungi on one line when space permits. One pale sage strip with three equal count buttons. Independent review shortcut, search and Filtri, result count and continuous guest list. Limit sticky content to the search row when it does not obscure focus.
2. **Guest detail.** Full-screen mobile panel with a clear way back. Use a side panel on wide screens. Show response once, invitation preview, group, representative status and notes. Keep editing visible and destructive actions under Altre azioni.
3. **Da verificare.** Reuse the list with a visible active filter, reason where known, Verifica action and clear return. Reuse this pattern for Esigenze alimentari.

Use Warm Ivory with Champagne dividers and Deep Olive actions. Set headings and counts in Cormorant Garamond, operational text in DM Sans. Aim for 16–20 px mobile gutters, 16 px guest names, flexible 76–84 px rows and 44 × 44 px minimum targets. At 390 × 820 aim for five short entries at default zoom. Allow rows to grow for long names and large type. Keep a separate accessible copy button beside the detail trigger. Provide textual status, visible selection, focus restoration and announced copy feedback. Avoid full URLs, repetitive cards and form fields above the list. Keep the same hierarchy on desktop.

## 6. Responsive and accessibility rules

- Design for mobile first, then enhance for tablet/desktop.
- Use readable font sizes and adequate line-height.
- Controls must have comfortable touch targets.
- Maintain visible keyboard focus.
- Do not communicate validation or RSVP state through colour alone.
- Respect semantic heading order and form labels.
- Test long invitee names, family labels and dietary notes for wrapping/overflow.

## 7. Quality checklist

Before accepting a visual change:
- Inspect narrow mobile, standard mobile, tablet and desktop widths.
- Confirm fonts actually load; do not infer success from CSS declarations alone.
- Check image quality, crop and loading behaviour.
- Check hover, focus, active, disabled, loading, error and success states where applicable.
- Check contrast and text readability.
- Confirm no accidental default Mantine styling conflicts with the art direction.
- Confirm the change does not regress the RSVP flow.

## 8. Design-system implementation source

The CSS Modules and global styles in the repository are the implementation source of truth. This document records intended direction and known palette/typography choices. When tokens change in code, update this document to match.

## Calendario e riepilogo

Sul fondo oliva, il riepilogo personale mostra lo stato, la nota etichettata su più righe e il comando avorio Aggiungi al calendario. Il pulsante è unico. Su iPhone e iPad apre ICS, su Android Google Calendar. Su desktop e dispositivi non riconosciuti mostra le due opzioni solo dopo il clic. La conferma finale avviene nell’app. In dashboard la vista alimentare sostituisce i contatori con un conteggio pertinente e conserva la posizione dell’elenco. Checkbox referente circolare da 22 px con etichetta alta almeno 44 px.

## Dedica notturna

Tra la tenuta e il programma, una luna lineare introduce il titolo in Cormorant Garamond. Un fondo avorio con una lieve tinta salvia accompagna due paragrafi in DM Sans, data e firma. In assenza di assegnazione non si genera la sezione. La luna nella lista amministrativa ha nome accessibile “Pernottamento in tenuta”.

## Dedica Wedding Gift

La dedica centrata usa fondo Warm Ivory, Cormorant Garamond per titolo e firma, DM Sans per testo e coordinate. Il controllo secondario ha un bordo Deep Olive e un’area attiva di almeno 44 px. Il pannello Soft Champagne è inizialmente chiuso. L’IBAN è selezionabile, raggruppato a quattro caratteri e va a capo su schermi stretti. Il focus è visibile e l’animazione di comparsa del pannello segue le preferenze di movimento ridotto.

## Importazione CSV

Il pannello Importa CSV usa i controlli della dashboard. L’anteprima mostra il numero di righe valide e non valide, con messaggi accanto alla riga interessata. Un cognome vuoto lascia il solo nome. Il saluto conserva la punteggiatura e si adatta alla larghezza disponibile. Dopo l’importazione, il pannello mostra l’avanzamento dell’audit e il risultato GO o NO-GO con le righe da verificare.

«Il luogo» e «La giornata» condividono il titolo h2. La tenuta segue come h3. Il modulo mostra il nome senza etichette personali. La conferma del reset porta il focus su Annulla.
