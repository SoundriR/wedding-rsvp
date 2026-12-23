# Fase 9.7 · Anagrafica invitati e saluto personalizzato

## Esito e implementazione

Prima della fase 9.7, il database trattava il saluto come un prefisso e la hero aggiungeva il nome e una virgola. Anche l’anteprima nel pannello amministrativo ricomponeva il testo. La validazione rifiutava saluti che finivano con il nome, contenevano una virgola o superavano 80 caratteri.

Il saluto ora coincide con il testo completo inserito dall’amministratore. Vengono rimossi gli spazi esterni e il testo viene reso come testo semplice. Home pubblica, invito non valido e profilo storico privo di saluto usano la hero condivisa. Il layout lascia andare a capo le frasi lunghe e cresce in altezza mantenendo tipografia e decorazioni.

Nome e saluto sono richiesti. Il cognome può essere lasciato vuoto o cancellato e viene persistito come `NULL`. La dashboard mostra il nome disponibile, ordina i cognomi assenti dopo quelli presenti e segnala gli omonimi in importazione. Un saluto al plurale appartiene alla singola scheda e le deleghe continuano a dipendere dal gruppo e dal referente.

## CSV

```csv
Nome;Cognome;Saluto;Gruppo;Referente gruppo;Pernottamento
Leonardo;Martucci;Caro Leonardo;Famiglia Martucci Senior;No;No
Giulia;;Cara Giulia;;No;Sì
```

Il file può usare punto e virgola o virgola, codifica UTF-8 con o senza BOM e campi tra virgolette. Il formato a cinque colonne assegna `No` al pernottamento. I flag vuoti valgono `No`. L’anteprima segnala duplicati e campi obbligatori assenti. La conferma crea schede nuove. L’esportazione operativa conserva il saluto e il campo cognome vuoto e lascia vuota la colonna Link.

## Database Docker

Il comando di migrazione ha operato sul progetto locale `wedding-rsvp` a `127.0.0.1:54322`. Ha portato lo stack da otto a undici migrazioni applicando due migrazioni già nel repository, `20261221000100` e `20261222000200`, e la nuova `20261222000300_guest_identity.sql`. Quest’ultima aggiorna le RPC esistenti senza modificare le autorizzazioni. La colonna del cognome era già nullable.

Lo script locale ha aggiornato sette saluti con ID e valore precedente verificati. Subito dopo la correzione c’erano ancora 20 invitati, 49 risposte evento, 19 gruppi e 24 record token. Le migrazioni consolidate sono rimaste nella cronologia originale. I profili sintetici della fase sono definiti in [phase97-demo.csv](../supabase/local/phase97-demo.csv).

## Verifiche automatiche

| Controllo | Esito |
|---|---|
| TypeScript e build Yarn Classic | Superati |
| ESLint | 0 errori, 28 avvisi preesistenti |
| Test mirati API, RSVP, dashboard, calendario e origine | 106/106 |
| Suite completa sullo stack Docker | 109/119 |
| pgTAP | 35/35 |
| SQL aggiuntivo | `wedding4b.sql`, `overnight_stay.sql` e `guest_identity.sql` superati con rollback |

La Fase 9.6 riportava 97/97 test mirati e 100/110 test complessivi, con dieci fallimenti. Una copia isolata di HEAD sottoposta oggi allo stesso stack Docker restituisce 102/112. I dieci test falliti coincidono per nome con quelli della fase 9.7. Riguardano fixture mancanti e hook storici di gruppi, eventi, FAQ, galleria e guestbook. Anche il test del placeholder della galleria dipende dalla presenza di un’immagine di test.

## Evidenze nel browser

Chrome ha verificato quattro saluti alle larghezze di 320, 360, 390, 430, 768 e 1280 px. La verifica ha controllato il testo esatto, l’assenza di overflow orizzontale e la posizione del saluto sopra il titolo. Gli screenshot di Leonardo, Carmela e della frase più lunga sono in `test-results/phase97` alle larghezze di 390 e 1280 px. La cartella contiene anche il dettaglio mobile di Carmela.

Il collaudo ha esercitato la creazione manuale con e senza cognome, la rimozione del cognome, il saluto con caratteri HTML resi come testo, il ricaricamento dello stesso link, la preview CSV senza scritture, il rifiuto degli omonimi, la ricerca, l’ordinamento, la copia e l’export.

Su Chrome con viewport mobile sono stati verificati lo scorrimento, il menu e il download del calendario. La modalità iPhone ha mostrato il collegamento al file ICS. Sono state verificate le risposte persistenti di Leonardo e Giulia, la delega di Carmela senza accesso alla nota privata di Leonardo e il pernottamento individuale di Giulia. I profili demo conservano le risposte del collaudo. Il test di accesso amministrativo ha verificato il login in locale e il diniego anonimo sulle due origini.

Next è stato riavviato in modalità Mobile sulla porta 3000 con il relay LAN esistente. Resta il collaudo da uno smartphone fisico.

## File della fase

- Validazione, presentazione e API. `src/util/invitation.ts`, `src/util/weddingGuests.ts`, `src/app/WeddingHome.tsx`, `src/app/home.module.css`, `src/app/api/admin/guests/route.ts`, `src/features/GuestListTable/GuestManagement.tsx`, `src/features/GuestListTable/dashboard.module.css`, `src/features/RsvpForm/index.tsx`.
- Migrazioni, fixture e regressioni. `supabase/migrations/20261222000300_guest_identity.sql`, `supabase/local/phase97-demo.csv`, `supabase/local/phase97-update-greetings.sql`, `supabase/local/phase4b.sql`, `supabase/local/local-rsvp-demo.sql`, `supabase/local/phase6-guest-fixtures.sql`, `supabase/tests/guest_identity.sql`, `supabase/tests/wedding4b.sql`, `supabase/tests/overnight_stay.sql`, `src/tests/api/adminGuests.test.ts`, `src/tests/api/csv.test.ts`, `.gitignore`.
- Documentazione. `00_PROJECT_OVERVIEW.md`, `01_FUNCTIONAL_REQUIREMENTS.md`, `02_TECHNICAL_ARCHITECTURE.md`, `03_TECHNICAL_DECISIONS.md`, `04_DESIGN_SYSTEM.md`, `05_ROADMAP_AND_STATUS.md`, `LOCAL_DEVELOPMENT.md`, `PREVIEW_SETUP.md`, `RELEASE.md` e questo report.

## Git e candidata

Il preflight ha rilevato `codex/working` su `7b9279e`, allineato al fork, e modifiche locali di documentazione della fase 10.1. La verifica finale su GitHub conferma la stessa SHA, con zero commit di differenza. Le modifiche della fase 9.7 sono nella working tree. La candidata resta in attesa di approvazione di Roberto e dei controlli operativi già tracciati nell’audit 10.1.
