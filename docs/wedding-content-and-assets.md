# Contenuti e asset del matrimonio

## Contenuti

Modifica `src/config/wedding-content.ts` per aggiornare:

- nomi della coppia e data;
- testo della scadenza (`deadlineLabel`), mantenendolo coerente con la funzione SQL `wedding_open`;
- testi della home, sezioni della giornata e FAQ;
- percorsi dei due decori floreali della hero.

La home, il countdown, i metadati, il calendario e il testo RSVP leggono da questa configurazione. Il file contiene solo contenuti pubblici; non inserirvi token, nomi reali degli invitati o credenziali.

## Fotografie e immagini

Gli asset pubblici risiedono in `public/assets/images/` e si usano con percorsi web che iniziano da `/assets/images/`. Sostituire un’immagine mantenendo il nome aggiornerebbe tutte le sue occorrenze; per un nuovo asset, aggiungere il file alla cartella, aggiornare `weddingContent.assets` e le regole CSS/componenti che lo usano. I token colore, tipografia e superfici si trovano in `src/app/globals.css`; gli stili delle sezioni home sono in `src/app/home.module.css`.

## Inviti di prova

Le vecchie fixture multi-evento e i relativi link di esempio sono superati. Seguire [sviluppo locale](LOCAL_DEVELOPMENT.md). Non salvare i link nei documenti. La mappa pubblica è `public/images/Ispra.svg`. Usare `venue.entrance` per gli ospiti e riservare `venue.officialAddress` alla sede formale.

Il saluto personale proviene dal CSV o dalla scheda invitato. Scrivere la frase completa. Nel CSV racchiudere i saluti con virgole tra virgolette doppie e raddoppiare le virgolette intenzionali. L’invito mostra il testo interpretato integralmente, anche per gli invitati senza cognome. [Modello sintetico](../supabase/local/rc2-guests.csv)

## Dedica «Un pensiero per noi»

Titolo, testi, firma, etichette dei controlli, causale facoltativa e avviso dimostrativo sono in `src/config/wedding-content.ts`. I valori bancari provengono dalla configurazione server del singolo ambiente. La dedica usa i font locali e i colori esistenti.
