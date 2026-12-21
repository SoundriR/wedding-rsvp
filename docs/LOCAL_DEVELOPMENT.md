Per il collaudo HTTPS segui la [guida al rilascio](RELEASE.md). Lascia APP_ORIGIN vuota in locale.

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
- Usa i launcher o npm run dev per il filtro delle tracce Next 14. Verifica nuovamente il filtro dopo aggiornamenti di Next. Non condividere log, file .env o CSV con link.

## Fase 4B

Usa CSV UTF-8 da Excel con virgola o punto e virgola. Intestazioni, nell'ordine

    Nome;Cognome;Saluto;Gruppo;Referente gruppo

Nome, cognome e saluto sono obbligatori. Esempio di saluto valido, “Caro”. Gruppo facoltativo. Sì, Si, No o vuoto per il referente. Nessun accompagnatore. L'anteprima non scrive nel database. Risolvi tutte le anomalie e conferma esplicitamente. Per gli omonimi fermati e verifica l'identità. L'export operativo include anche dati privati e non è un modello da reimportare.

Filtra per gruppo Demo Rossi-Bianchi. Apri Marco e Giulia in due schede. Marco può rispondere per Giulia lasciando se stesso in attesa. Giulia vede solo la propria scheda. Dopo una modifica concorrente, ricarica prima di riprovare. Le note altrui non sono visibili al referente. Apri Luca Verdi per verificare “Caro Luca,”. Per i casi “Da verificare” usa Modifica, controlla lo storico e seleziona la risposta solo dopo conferma. Compila anche il saluto mancante.

La home pubblica non chiede codici. /invite rimanda alla home. I percorsi individuali precedenti conservano il token nella pagina unica. I token condivisi di gruppo sono esclusi. Le scadenze per la scrittura non revocano i token. Prima risposta entro 30 aprile e modifiche entro 2 maggio 2027 inclusi, ora italiana.

Se un relay avviato da un'altra sessione occupa l'IPv4, usa Arresta sito con gli stessi privilegi della sessione iniziale, poi Test mobile. Non terminare processi sconosciuti. Il sito locale può essere avviato separatamente su loopback. Il relay aggiornato accetta l'immagine ottimizzata della tenuta. Se un relay precedente la rifiuta, viene visualizzato l'originale.

Per il collaudo SQL su questo ambiente usa i file supabase/tests/rsvp_security.test.sql e supabase/tests/wedding4b.sql con psql sul database locale. Entrambi usano rollback. Il secondo richiede le quattro schede demo della 4A aggiornate con supabase/local/phase4b.sql. Gli script storici di pulizia non sono necessari.
