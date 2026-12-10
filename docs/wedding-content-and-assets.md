# Contenuti e asset del matrimonio

## Contenuti

Modifica `src/config/wedding-content.ts` per aggiornare:

- nomi della coppia e data;
- data/ora di chiusura RSVP (`deadlineIso`) e testo mostrato (`deadlineLabel`);
- testi della home, sezioni della giornata e FAQ;
- percorsi dei due decori floreali della hero.

La home, il countdown, i metadati, il fallback `/invite` e il messaggio/scadenza RSVP leggono da questa configurazione. Il file contiene solo contenuti pubblici; non inserirvi token, nomi reali degli invitati o credenziali.

## Fotografie e immagini

Gli asset pubblici risiedono in `public/assets/images/` e si usano con percorsi web che iniziano da `/assets/images/`. Sostituire un’immagine mantenendo il nome aggiornerebbe tutte le sue occorrenze; per un nuovo asset, aggiungere il file alla cartella, aggiornare `weddingContent.assets` e le regole CSS/componenti che lo usano. I token colore, tipografia e superfici si trovano in `src/app/globals.css`; gli stili delle sezioni home sono in `src/app/home.module.css`.

## Fixture RSVP esclusivamente locali

`supabase/local/local-rsvp-demo.sql` crea invitati e token fittizi. Applicarlo **solo** al container locale:

```powershell
Get-Content -Raw supabase/local/local-rsvp-demo.sql | docker exec -i supabase_db_wedding-rsvp psql -v ON_ERROR_STOP=1 -U postgres -d postgres
```

Per rimuovere soltanto queste righe demo dal database locale:

```powershell
Get-Content -Raw supabase/local/clean-rsvp-demo.sql | docker exec -i supabase_db_wedding-rsvp psql -v ON_ERROR_STOP=1 -U postgres -d postgres
```

Non eseguire questi script su un progetto Supabase remoto. I token di test sono volutamente noti e non hanno accesso ad alcun gruppo reale.

Con Next.js e Supabase locale avviati, i link demo sono:

- `http://localhost:3000/invite/1111111111111111111111111111111111111111111111111111111111111111` — invito demo per Giulia e Marco, due persone e due eventi;
- `http://localhost:3000/invite/2222222222222222222222222222222222222222222222222222222222222222` — invito demo per Luca, una persona e un evento;
- `http://localhost:3000/invite/3333333333333333333333333333333333333333333333333333333333333333` — token scaduto;
- `http://localhost:3000/invite/4444444444444444444444444444444444444444444444444444444444444444` — token revocato;
- `http://localhost:3000/invite/eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee` — token inesistente.

Anche i link `http://localhost:3000/rsvp/[token]` sono utili per verificare il redirect legacy verso la route canonica `/invite/[token]`.

Per il normale utilizzo del sito, condividere solo i link personali emessi dall’area admin: i link demo non vanno distribuiti agli invitati.

## Guest Management Fase 6 (solo locale)

La migrazione `supabase/migrations/20261209000100_individual_guest_rsvp.sql`
introduce token RSVP individuali, stato attivo, gruppo organizzativo e note
alimentari individuali. Per applicarla al solo database locale senza resettarlo:

```powershell
Get-Content -Raw supabase/migrations/20261209000100_individual_guest_rsvp.sql | docker exec -i supabase_db_wedding-rsvp psql -v ON_ERROR_STOP=1 -U postgres -d postgres
```

Per caricare le quattro fixture sintetiche usa `supabase/local/phase6-guest-fixtures.sql`;
per rimuovere soltanto loro usa `supabase/local/clean-phase6-guest-fixtures.sql`.
Poi apri `/guestList` con un utente autenticato che ha il claim trusted
`app_metadata.role=admin`: la sezione **Gestione invitati** consente l’inserimento
manuale o CSV, mostra l’anteprima modificabile e genera i link. Il CSV accetta le
intestazioni `Nome,Cognome,Gruppo` oppure `First Name,Last Name,Group`.

I link individuali sono cifrati; le note alimentari sono associate alla singola
persona. Il DB conserva anche il digest del token per la validazione. Non lanciare `supabase db reset`
su un database locale con dati che vuoi conservare.
