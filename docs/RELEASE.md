# Manutenzione e rilascio · Roberto & Sara

## Stato verificato il 22 dicembre 2026

Il sito pubblico è online su [saraeroberto.it](https://saraeroberto.it/). Vercel Hobby serve Next.js 16.5.3 con Node 24.x dal deploy CLI `dpl_73dUD1s4AxzFpVvpT5NqvjvAyw5e`. Il progetto non ha un repository collegato. Sviluppo avviene su `codex/working`, allineato al fork alla SHA `7b9279e` alla data dell’audit. Il predefinito del fork è `main`, ancora sulla base del template. La candidata 9.6 e la migrazione Next 16 sono documentate in Git. Il deploy corrente non contiene una SHA sorgente. Ogni futura release e tag richiede una decisione del proprietario. [Audit e stato di accettazione](POST_DEPLOY_AUDIT.md)

| Impostazione | Sviluppo | Preview | Production |
|---|---|---|---|
| `VERCEL_ENV` | Assente quando si usa il server locale | `preview` | `production` |
| `APP_ORIGIN` | Vuota per loopback e LAN | Origine HTTPS verificata, diversa da Production | `https://saraeroberto.it` |
| `NEXT_PUBLIC_SUPABASE_URL` | API Docker locale | `wedding-rsvp-preview`, Irlanda | `wedding-rsvp-production`, Francoforte |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon locale | JWT anon Preview | JWT anon Production |
| `SUPABASE_SERVICE_ROLE_KEY` | Server locale | Chiave Preview, server | Chiave Production, server |

L’ambito Vercel Development è vuoto. Custodire separatamente le credenziali dei tre ambienti. La configurazione cloud richiede origine HTTPS senza slash finale, una URL Supabase e JWT con ruoli e ref coerenti. La firma viene verificata da Supabase. L’origine è incorporata nella build. Le variabili email ereditate dal template restano fuori dal percorso operativo corrente. Il signup va mantenuto disabilitato e l’unico redirect Auth previsto per ambiente è `/admin/access` sulla propria origine HTTPS.

## Preparare un aggiornamento

1. Confermare comportamento atteso, branch e SHA, poi lavorare su una revisione isolata quando serve. Installare con Node 24 e Yarn Classic usando `yarn install --frozen-lockfile`. Tenere configurazioni e fixture sintetiche sullo stack locale. Eseguire `git diff --check`, `yarn.cmd tsc --noEmit`, `yarn.cmd lint`, `yarn.cmd test run` e i test mirati. Documentare esito e motivazione dei fallimenti.
2. Fermare soltanto Next di questo repository prima della build. Eseguire `yarn.cmd build`, quindi riavviare `yarn.cmd dev` sulla porta 3000 e verificare la home nel browser. Per mantenere operativa una sessione LAN usare il relay previsto dalla [guida locale](LOCAL_DEVELOPMENT.md).
3. Per v1.0.0-rc.2 confrontare la cronologia e il dry run in ciascun ambiente. La baseline cloud ha dieci versioni. Applicare `20261222000300_guest_identity.sql` e `20261223000100_wedding_csv_import.sql` nei rispettivi progetti. La prima conserva lo schema anagrafico e aggiorna le RPC per il saluto completo e il cognome assente. La seconda aggiunge una ricevuta privata per ogni importazione, senza modificare le schede esistenti. Valutare insieme il codice precedente e la migrazione, poiché l’hero precedente interpretava il saluto come prefisso. I test e le fixture hanno percorsi distinti dalle migrazioni.
4. Usare Preview protetta con il database di prova e confrontare commit/layout, origine, protezione, dipendenze e migrazioni. Registrare SHA, stato della working tree, ID del deploy e ambiente. Eseguire la [checklist sintetica](POST_DEPLOY_AUDIT.md#j-prossimi-passi-e-checklist-prima-degli-invii) su browser e telefoni fisici.
5. Pubblicare l’artefatto verificato per Production dalla stessa SHA del tag annotato. Per un progetto senza integrazione Git, indicare la SHA in `vercel deploy --prod --skip-domain --meta releaseCommit=<SHA>`. Verificare stato Ready, target e metadati sul deploy preparato. La policy dell’host richiede il dominio canonico per lo smoke test funzionale dopo la promozione. Registrare ID e SHA, poi verificare HTTPS, redirect, accesso amministrativo, calendario e asset sul dominio. La regola in `vercel.json` esclude `codex/working` dai deploy Git automatici nel caso si aggiunga un collegamento. [Vercel Deploy](https://vercel.com/docs/cli/deploy) · [Promozione](https://vercel.com/docs/deployments/promoting-a-deployment)

## Importazione reale e audit

1. Accedere come amministratore da [saraeroberto.it/admin](https://saraeroberto.it/admin). Aprire **Menu**, **Gestione CSV**, **Importa CSV** e scegliere il file UTF-8 dal proprio dispositivo. Conservare tutte le intestazioni del [modello sintetico](../supabase/local/rc2-guests.csv).

   ```csv
   Nome,Cognome,Saluto,Gruppo,Referente gruppo,Pernottamento
   Marco,,"Caro Marco, amico di sempre!",Famiglia Demo,No,Sì
   ```

2. Controllare che il totale coincida con le righe attese, correggere gli errori nel file e selezionarlo di nuovo. Verificare gli avvisi di omonimia e i referenti. Nome e saluto sono obbligatori. Cognome e gruppo possono restare vuoti. Referente e pernottamento hanno default No.
3. Scegliere **Conferma importazione**. Ogni nuova scheda riceve il proprio link sul dominio di Production, disponibile con **Copia** nei dettagli o nella lista. HTTPS usa `/invite/access#<token>` per tenere il token fuori dagli URL delle richieste. Se l’esito di rete è incerto, selezionare lo stesso file e riconfermare. Una ricevuta completata conserva i link esistenti.
4. Con il CSV ancora selezionato scegliere **Verifica link del CSV**, oppure riaprire lo stesso file dopo aver ricaricato la dashboard. Tenere la scheda aperta fino al risultato. Per 120 righe servono almeno cinque minuti. L’audit controlla anagrafica, token, hero, modulo RSVP, delega, pernottamento e sezioni riservate alla conferma senza inviare risposte. Il report indica conteggi, righe con anomalie e GO o NO-GO. Eseguirlo prima di condividere gli inviti.
5. In caso di NO-GO, verificare le righe indicate nella dashboard e rieseguire l’audit dopo le correzioni. Un ospite che ha già risposto viene segnalato come diverso dallo stato iniziale. Condividere soltanto conteggi ed esiti e tenere CSV e link personali sul proprio dispositivo.

## Backup, monitoraggio e ritiro

- Supabase ha riportato WAL-G abilitato, zero backup fisici elencati e PITR disabilitato in entrambi i progetti. Il ripristino rimane da provare su un ambiente separato. Concordare cadenza, conservazione e destinatari per database, file e chiave server. Custodire la chiave separatamente dal backup. Il recupero dei link richiede anche il materiale server dell’archivio. Una rotazione richiede pianificazione di ricifratura o riemissione.
- `Database monitor` è definito su `codex/working` e richiama `db_monitor` alle 05:17, 13:17 e 21:17 UTC. Il workflow manca su `main`, ramo predefinito. In caso di attivazione approvata, verificare `DB_MONITOR_URL`, `DB_MONITOR_ENABLED`, `DB_MONITOR_PUBLISHABLE_KEY` e notifiche di errore senza scriverne i valori nei documenti. La sonda da sola non garantisce continuità del servizio. [Sospensione Supabase Free](https://supabase.com/docs/guides/platform/free-project-pausing)
- Per rollback applicativo usare `vercel rollback <deployment-precedente>` e verificare il dominio dopo il ripristino. Scegliere un artefatto compatibile con lo schema corrente. La versione precedente alla RC 2 mostrava il saluto come prefisso, quindi dopo un’importazione va ripristinato prima un artefatto con la semantica del saluto completo. In caso di danno al database, sospendere le scritture e riconciliare le risposte dopo un ripristino isolato. [Rollback Vercel](https://vercel.com/docs/cli/rollback)

## Checkpoint storico sulle credenziali di sviluppo

`4c911b7` contiene materiale demo e resta sul branch locale `Tamplate-ready`. L’audit non lo ha trovato raggiungibile da branch o tag remoti. Un confronto in memoria ha confermato che la chiave server nello stack locale coincide con quella storica. L’eventuale riutilizzo cloud resta da verificare. Tenere le credenziali storiche fuori dal flusso di pubblicazione e preservare la recuperabilità dei link prima di ogni intervento concordato.

## Wedding Gift · configurazione manuale su Vercel

1. Aprire [Settings → Environment Variables per wedding-rsvp](https://vercel.com/roby-2053/wedding-rsvp/settings/environment-variables) e verificare di essere nel team e nel progetto corretti.
2. Creare `WEDDING_GIFT_IBAN` con il proprio IBAN e `WEDDING_GIFT_ACCOUNT_HOLDER` con l’intestatario effettivo. Inserire entrambi privatamente nella dashboard Vercel.
3. Impostare `WEDDING_GIFT_ENABLED=true`. Selezionare esclusivamente Production per tutte e tre le variabili e salvare. La configurazione predefinita tiene la sezione disabilitata.
4. Dopo il via libera, effettuare un nuovo deployment Production dal sorgente approvato. Usare un invito sintetico autorizzato per verificare personalmente intestatario e IBAN. Tenere valori e link fuori da screenshot, log e report.
5. Per disattivare la sezione impostare `WEDDING_GIFT_ENABLED=false` in Production ed effettuare un nuovo deployment. I deployment precedenti conservano la propria configurazione. Se occorre ritirare anche un vecchio deployment, verificare gli URL ancora raggiungibili e concordarne il ritiro.

Per configurare la dedica bastano le variabili Vercel. Il codice e Supabase non richiedono modifiche e l’IBAN resta privato, senza condividerlo con l’AI. La validazione formale non verifica la titolarità del conto. [Guida Vercel alle variabili d’ambiente](https://vercel.com/docs/environment-variables/managing-environment-variables).

## Fase 11

Applicare 20261224000100_multiple_delegates_reset.sql prima del frontend dopo dry run separato per ambiente. Verificare backup, conteggi e cronologia. Per rollback ripromuovere il deployment precedente compatibile lasciando la RPC inutilizzata. Reintrodurre l’unicità richiederebbe prima una decisione sui gruppi con più referenti.
