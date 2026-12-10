# Design system
## Editorial Wedding — Elegant & Natural

**Product:** Roberto & Sara — digital wedding invitation  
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

### Administration
- Prioritize legibility and operational speed.
- Use the same typography, palette and restrained surfaces.
- Avoid default-looking dashboard templates.
- Guest table/list must remain usable on mobile; use an appropriate responsive presentation rather than shrinking a dense desktop table indefinitely.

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
