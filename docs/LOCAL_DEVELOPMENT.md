Per il collaudo HTTPS segui la [guida al rilascio](RELEASE.md). Usa esclusivamente credenziali Supabase locali e lascia APP_ORIGIN vuota in locale. Baseline verificata il 22 dicembre 2026 su Node 24.21.0, Yarn Classic 1.22.22, Next 16.5.3 e Supabase CLI 3.5.0. [Risultati dell’audit](POST_DEPLOY_AUDIT.md#e-test-e-stack).

# Roberto e Sara · Sviluppo locale

## Evitare conflitti tra sviluppo e build

Next.js usa la stessa cartella `.next` per sviluppo e produzione. Arresta il server di sviluppo prima di eseguire `yarn build`. A build terminata, se compaiono errori di chunk mancanti, verifica di essere nella radice di wedding-rsvp e rimuovi solo `.next` a server fermo. Riavvia con `yarn dev`, attendi Ready e ricarica la pagina senza cache. Controlla che il browser carichi CSS e JavaScript e che la dashboard completi il caricamento dopo il login.

## Doppio clic sul Desktop

- **Roberto & Sara - Avvia sito** apre http://127.0.0.1:3000 e chiude l'eventuale accesso mobile.
- **Admin** apre http://127.0.0.1:3000/admin sul PC. Usa sempre 127.0.0.1 per mantenere i cookie dello stesso host.
- **Test mobile** mostra indirizzo e QR su rete domestica privata. Lascia attivo il sito sul PC.
- **Arresta sito** ferma il sito e lo stack Supabase wedding-rsvp conservando i volumi. Docker Desktop rimane attivo.

Per ricreare i collegamenti dopo uno spostamento, apri PowerShell nella cartella del progetto ed esegui
`powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Install-WeddingShortcuts.ps1`.
La policy vale per il singolo processo. Servono Docker Desktop con container Linux, Node 22 o 24 con npm, dipendenze installate e .env.local con URL http://127.0.0.1:54321 e chiavi dello stack locale.
Il launcher controlla database, Auth, REST e Storage. Esclude Vector e Logflare, facoltativi per il sito.

## Accesso e inviti demo

Usa email e password di un amministratore Supabase locale. Se non le conosci, con il sito avviato crea un account con un indirizzo nuovo da PowerShell nella cartella del progetto.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\New-WeddingAdmin.ps1
```

La password è nascosta e richiede almeno 12 caratteri. Lo script crea un account locale senza sovrascrivere account esistenti. Il signup pubblico è disabilitato nello stack locale. Il server verifica app_metadata.role e richiede un nuovo login dopo otto ore. Premi **Esci** per chiudere la sessione. Il browser di collaudo ha cookie separati.

In **Gestione invitati**, sulla riga della persona, usa **Apri** o **Copia** per Marco Rossi, Giulia Bianchi, Luca Verdi e Francesca Neri. Marco e Giulia condividono il gruppo organizzativo Demo Rossi-Bianchi. I quattro token individuali restano cifrati nel database e dipendono dalla chiave server locale. Non cambiare chiave e non usare **Rigenera link** per cambiare indirizzo. I dati demo sono nel volume di questo PC, non in un seed automatico.

## Prova da smartphone

Solo dati sintetici e rete di casa fidata. Docker Desktop può pubblicare le porte anche su tutte le interfacce IPv6. Prima di abilitare la LAN, da PowerShell **come amministratore** nella cartella del progetto esegui una volta

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Protect-Wedding.ps1
```

Le regole bloccano in ingresso TCP 54321, 54322, 54323, 54327 e 55324 per tutti i profili e consentono Node TCP 3000 solo sul profilo Privato dalla sottorete locale. Il blocco riguarda le porte indicate anche se usate da altri programmi. Non disattivare il firewall. Se la connessione è pubblica, verifica prima che sia davvero la rete di casa, poi seleziona Impostazioni → Rete e Internet → Ethernet o Wi-Fi → Proprietà → Privata. Non farlo su reti condivise.

1. Collega il telefono alla stessa LAN, senza isolamento ospiti. Fai doppio clic su **Test mobile**. Il launcher sceglie la scheda fisica privata con priorità di routing più alta.
2. Scansiona il QR nella finestra o digita l'URL mostrato. La porta resta 3000. Per il login aggiungi /admin all’URL mostrato. Ogni host e browser richiede un accesso separato. La dashboard è /guestList con L maiuscola. Scade dopo due ore. Chiudilo con **Avvia sito** prima di cambiare rete.
3. Per un invito sintetico, copia il link dalla dashboard sul PC ed esegui nella cartella del progetto
   `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Show-WeddingQR.ps1`.
   Scansiona il QR e svuota gli appunti. La generazione usa qrcode-terminal incluso in alcune installazioni npm. In alternativa sostituisci solo 127.0.0.1 con l'IPv4 mostrato. Non condividere QR o URL e non usare servizi esterni.
4. Controlla saluto, eventi e modulo. HTTP non cifra i dati, i cookie Secure possono essere esclusi e la Clipboard API può non funzionare. Usa solo credenziali locali di prova sulla rete privata. Se necessario seleziona e copia il link manualmente. Il relay non inoltra il live reload di Next, aggiorna manualmente.

## Se qualcosa non parte

- Porta occupata — controlla `Get-NetTCPConnection -LocalPort 3000 -State Listen`. Non terminare processi sconosciuti. Usa **Arresta sito** e poi **Avvia sito** per questo progetto.
- Docker lento — attendi che il motore Linux sia pronto e riprova. Se mancano servizi usa **Arresta sito** e riparti. Evita reset, pulizia dei volumi e stop globali.
- Per eseguire una build ferma prima Next con `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Stop-Wedding.ps1 -KeepSupabase`. Non eseguire build e dev insieme sulla stessa .next.
- Se il telefono non risponde, verifica prima l'URL LAN dal PC, poi profilo, regole firewall e isolamento Wi-Fi. Non aprire porte sul router.
- Usa i launcher o `yarn.cmd dev` per il filtro delle tracce del server Next. Verifica nuovamente il filtro dopo aggiornamenti di Next. Tieni log, file .env e CSV con link fuori dal repository.

## Fase 4B

Usa CSV UTF-8 da Excel con virgola o punto e virgola. Intestazioni, nell'ordine

    Nome;Cognome;Saluto;Gruppo;Referente gruppo;Pernottamento

Nome e saluto sono obbligatori. Cognome e gruppo sono facoltativi. Mantieni le sei intestazioni anche quando alcuni valori sono vuoti. Il saluto è la frase completa. Usa virgolette doppie per i campi con il separatore e raddoppiale per una virgoletta intenzionale. Referente e pernottamento accettano Sì, Si, No o vuoto con default No. Il precedente formato a cinque colonne resta leggibile. Il CSV crea nuove schede e link in una transazione. Una seconda conferma dello stesso file restituisce la ricevuta della prima. L’anteprima è in sola lettura. Correggi le righe non valide e controlla gli omonimi segnalati. L’esportazione operativa contiene dati privati. Per iniziare usa il [modello sintetico](../supabase/local/rc2-guests.csv).

Per ripetere il collaudo RC 2, applica le migrazioni locali e usa il modello da 120 righe o una copia con nuovi nominativi sintetici. Dopo Conferma importazione, scegli Verifica link del CSV. L’audit apre un invito alla volta con un intervallo minimo di 2,5 secondi, senza cambiare RSVP. La suite Vitest estesa richiede lo stack Supabase su loopback. Crea fixture e account di test temporanei. Includi `supabase/tests/wedding_csv_import.sql` nei test SQL con rollback.

Filtra per gruppo Demo Rossi-Bianchi. Apri Marco e Giulia in due schede. Marco può rispondere per Giulia lasciando se stesso in attesa. Giulia vede solo la propria scheda. Dopo una modifica concorrente, ricarica prima di riprovare. Le note altrui non sono visibili al referente. Apri Luca Verdi per verificare “Caro Luca,”. Per i casi “Da verificare” usa Modifica, controlla lo storico e seleziona la risposta solo dopo conferma. Compila anche il saluto mancante.

La home pubblica non chiede codici. /invite rimanda alla home. I percorsi individuali precedenti conservano il token nella pagina unica. I token condivisi di gruppo sono esclusi. Le scadenze per la scrittura non revocano i token. Prima risposta entro 30 aprile e modifiche entro 2 maggio 2027 inclusi, ora italiana.

Se un relay avviato da un'altra sessione occupa l'IPv4, usa Arresta sito con gli stessi privilegi della sessione iniziale, poi Test mobile. Non terminare processi sconosciuti. Il sito locale può essere avviato separatamente su loopback. Il relay aggiornato accetta l'immagine ottimizzata della tenuta. Se un relay precedente la rifiuta, viene visualizzato l'originale.

Per il collaudo SQL su questo ambiente usa i file supabase/tests/rsvp_security.test.sql e supabase/tests/wedding4b.sql con psql sul database locale. Entrambi usano rollback. Il secondo richiede le quattro schede demo della 4A aggiornate con supabase/local/phase4b.sql. Gli script storici di pulizia non sono necessari. Per la Fase 9.7 applica la migrazione incrementale con `supabase migration up --local --include-all` dopo aver verificato il progetto Docker. Usa `supabase/local/phase97-demo.csv` per i nuovi invitati sintetici e `supabase/tests/guest_identity.sql` per la regressione SQL con rollback. Lo script `phase97-update-greetings.sql` riguarda i soli sette ID demo rilevati e aggiorna solo il valore precedente esatto.

## Dopo la build

Dopo la build riavvia con Start-Wedding.ps1 -Mode Mobile -NoBrowser sulla rete privata autorizzata. Se la lettura di WeddingLocalBackend restituisce Access denied, verifica i privilegi di Windows prima di dedurre che la regola manchi. Non aggirare i controlli del launcher. Controlla su loopback e LAN /images/Ispra.svg (image/svg+xml) e /matrimonio.ics (text/calendar). Scorri fino alla mappa e ricarica. Con invito sintetico confermato verifica su telefono l’importazione dalle 16 del 2 giugno alla mezzanotte del 3 giugno 2027, ora italiana.

## Verifica delle indicazioni

Dopo un aggiornamento di scripts/mobile.cjs riavvia il relay con Test mobile dalla stessa sessione e con gli stessi privilegi del lancio precedente. Un relay ancora in memoria può rispondere 403 sul nuovo percorso anche se la home funziona. Controlla con curl.exe -I su /indicazioni sia da 127.0.0.1:3000 sia dall’host LAN. Atteso 307 verso Google Maps con destinazione 45.804404,8.609368. I link locali nell’evento funzionano solo quando il relativo server è raggiungibile. Prima del rilascio verifica l’origine HTTPS configurata e importa un evento nuovo.

## Collaudo del candidato 9.5

Su Safari iPhone apri un invito sintetico, modifica la nota con la tastiera aperta, salva, passa ad assente e poi torna presente. Dopo ogni conferma scorri fino alla tenuta e al footer facendo comparire e scomparire le barre. Verifica che il titolo resti sotto la barra solo al primo allineamento e che la pagina non torni da sola al riepilogo. Prova anche annulla, menu, ancore e ricarica. Con presenza confermata deve esserci una sola azione calendario. Controlla ICS su iOS e Google su Android.

## Verifica pernottamento 9.6

Con la CLI 3.5.0, `supabase migration list` usa il database locale per impostazione predefinita. Il checkpoint 9.6 applicò localmente la sola migrazione del pernottamento in una directory temporanea. L’audit 10.1 ha collaudato tutte le migrazioni su un database nuovo, con rete scollegata durante le fixture. Lo stato dello stack persistente va verificato prima di ogni intervento. Per `overnight_stay.sql`, `wedding4b.sql` e pgTAP usare psql con ON_ERROR_STOP su un database di prova verificato, con sole fixture sintetiche e transazioni con rollback.

In dashboard cercare Prova96. Aprire Aurora (Sì) e Bruno (No, referente dello stesso gruppo). Verificare che solo Aurora veda la dedica dopo la mappa. Cambiare l’assegnazione, ricaricare il medesimo link e ripristinare il valore originale. Nessun link personale va salvato in Git.

## Collaudo locale Wedding Gift

In `.env.local` impostare `WEDDING_GIFT_ENABLED=true`, `WEDDING_GIFT_IBAN=IT00X0000000000000000000000` e `WEDDING_GIFT_ACCOUNT_HOLDER="Intestatario di esempio"`. Riavviare il server quando necessario. Il pannello distingue questo valore come non valido. Usare soltanto profili sintetici nello stack locale e tenere i link fuori da Git. Da Mobile LAN provare il pannello su un invito confermato, in attesa, dopo rifiuto e dopo reset. In HTTP la copia può usare la modalità compatibile già presente nel sito. Se il browser la rifiuta, selezionare l’IBAN e copiarlo manualmente.

I test tracciati della dedica si trovano in `src/tests/api/weddingGift.test.ts` e `src/tests/Attendance.test.tsx`. I casi che simulano Production usano dati fittizi. Per una build locale con la dedica disabilitata impostare `WEDDING_GIFT_ENABLED=false` nel processo di build. Lasciare assenti le variabili Vercel nell’ambiente locale.

Next mantiene l’idratazione HTTP dietro Mobile LAN tramite `experimental.reactDebugChannel=false`. Il relay continua a escludere il WebSocket di sviluppo. Ricaricare la pagina dopo modifiche al codice.

### Esito del collaudo Wedding Gift

- Chrome desktop a 320, 360, 390, 393, 430, 768 e 1280 px. Apertura da tastiera, focus, bersagli di almeno 44 px e copia senza spazi verificati.
- Chrome con profili iPhone e Android emulati, Edge e WebKit con profilo iPhone via LAN. Verificati pannello chiuso all’accesso, selezione manuale, esito di copia e ingrandimento del testo al 200% in Edge e WebKit. Il test su iPhone e Android fisici resta aperto.
- Supabase Docker ha confermato persistenza, delega individuale, transizioni di stato e assenza di coordinate in HTML e API senza un invito valido. Il salvataggio simulato in errore lascia la dedica nascosta. In Chrome mobile emulato il salvataggio mantiene un solo allineamento al riepilogo.
- La prova amministrativa in Chrome ha completato accesso, creazione di un invitato sintetico, generazione e copia del link e apertura dell’invito in attesa.
- Passati 128 test mirati, inclusi 22 nuovi casi, e quattro file SQL locali con rollback. La suite estesa conserva sette fallimenti storici e un errore nel setup dei test gruppi. Type-check e build isolati riusciti. Lint con 28 avvisi preesistenti. L’artefatto locale con flag disabilitato serve l’RSVP e omette le coordinate. Le coordinate dimostrative sono assenti dai bundle client.

Il CSV accetta più referenti per gruppo. L’audit controlla le identità senza suffisso e il calendario assente in attesa. La dedica è facoltativa. Eseguire anche phase11.sql con rollback.
