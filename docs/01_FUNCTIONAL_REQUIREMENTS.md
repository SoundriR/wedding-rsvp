# Requisiti funzionali · Fase 4B

## Importazione e anagrafica

Una riga per invitato nominativo. Preparare in Excel ed esportare CSV UTF-8. XLSX diretto fuori ambito.

| Nome | Cognome | Saluto | Gruppo | Referente gruppo |
|---|---|---|---|---|
| Marco | Rossi | Caro | Demo Rossi-Bianchi | Sì |
| Giulia | Bianchi | Cara | Demo Rossi-Bianchi | No |
| Luca | Verdi | Caro | | No |

I primi tre campi sono obbligatori. Saluto senza nome o virgola. Compilare il ruolo con Sì o No, vuoto equivale a No. Nessuna colonna intermedia necessaria. Non sono previsti accompagnatori aggiuntivi. Validare anche contro i dati esistenti, con anteprima e segnalazione degli omonimi. Mantenere identità e link durante le modifiche.

## Autorizzazioni e risposta unica

Un token persistente per persona. Gruppo opzionale con massimo un referente esplicito, mai senza gruppo. Raggruppare solo chi può condividere la gestione se si nomina un referente. Ogni altro membro accede solo alla propria scheda. Il referente può aggiornare anche singole persone del gruppo, lasciando altre in sospeso. Gli interessati conservano il controllo della propria risposta. Non divulgare note private altrui né sovrascrivere cambiamenti concorrenti.

Un solo matrimonio. In attesa, presente o assente per ciascuna persona. Esigenze alimentari facoltative per i presenti. Prima risposta entro il 30 aprile 2027 e modifiche entro il 2 maggio inclusi, ora italiana. Verifica per persona anche in invii familiari. Mostrare conferma e stato salvato alla riapertura. Dopo la scadenza applicabile mostrare il riepilogo in sola lettura.

## Visitatore e amministratore

La home pubblica esclude saluto e RSVP. Il link valido apre la stessa pagina con saluto e risposta integrata. Nessuna ricerca pubblica per nome o immissione di codici. Link non valido senza dati privati. Login Supabase su /admin. Dashboard con modifica anagrafica, filtri, referente, risposta, note, copia e apertura link per riga. Conteggi per persona e un solo evento. Nessun invio automatico. Solo dati demo nei test.

## Accettazione

Marco può confermare Giulia senza rispondere per sé. Giulia può modificare la propria risposta, mai quella di Marco. Un form di Marco rimasto aperto deve rilevare il conflitto. Cambiando gruppo o referente, le autorizzazioni cambiano subito. Verificare anche tentativi di accesso fuori gruppo e import duplicato.

## 7. Access and privacy

- Guest access is based on the private token URL; no public guest directory.
- Admin functions must require authenticated/authorized access.
- Supabase Row Level Security and server-side authorization must be consistent with the actual access model.
- Never put service-role credentials in browser code.
- Collect only data needed to manage the invitation and attendance.
- Expose only the minimum named status to an explicitly authorised delegate. Never share private notes.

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
