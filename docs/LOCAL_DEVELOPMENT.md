# Roberto e Sara · Sviluppo locale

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

In **Gestione invitati → Link personali** usa **Apri** o **Copia** per Marco Rossi, Giulia Bianchi, Luca Verdi e Francesca Neri. Marco e Giulia condividono il gruppo organizzativo Demo Rossi-Bianchi. I quattro token individuali restano cifrati nel database e dipendono dalla chiave server locale. Non cambiare chiave e non usare **Rigenera link** per cambiare indirizzo. I dati demo sono nel volume di questo PC, non in un seed automatico.

## Prova da smartphone

Solo dati sintetici e rete di casa fidata. Docker Desktop può pubblicare le porte anche su tutte le interfacce IPv6. Prima di abilitare la LAN, da PowerShell **come amministratore** nella cartella del progetto esegui una volta

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Protect-Wedding.ps1
```

Le regole bloccano in ingresso TCP 54321, 54322, 54323, 54327 e 55324 per tutti i profili e consentono Node TCP 3000 solo sul profilo Privato dalla sottorete locale. Il blocco riguarda le porte indicate anche se usate da altri programmi. Non disattivare il firewall. Se la connessione è pubblica, verifica prima che sia davvero la rete di casa, poi seleziona Impostazioni → Rete e Internet → Ethernet o Wi-Fi → Proprietà → Privata. Non farlo su reti condivise.

1. Collega il telefono alla stessa LAN, senza isolamento ospiti. Fai doppio clic su **Test mobile**. Il launcher sceglie la scheda fisica privata con priorità di routing più alta.
2. Scansiona il QR nella finestra o digita l'URL mostrato. La porta resta 3000. Il relay accetta solo pagine e API invitati, senza cookie admin. Scade dopo due ore. Chiudilo con **Avvia sito** prima di cambiare rete.
3. Per un invito sintetico, copia il link dalla dashboard sul PC ed esegui nella cartella del progetto
   `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Show-WeddingQR.ps1`.
   Scansiona il QR e svuota gli appunti. La generazione usa qrcode-terminal incluso in alcune installazioni npm. In alternativa sostituisci solo 127.0.0.1 con l'IPv4 mostrato, oppure inserisci il codice finale in /invite. Non condividere QR o URL e non usare servizi esterni.
4. Controlla saluto, eventi e modulo. HTTP non cifra i dati, i cookie Secure possono essere esclusi e la Clipboard API può non funzionare. Per l'admin resta sul PC. Il relay non inoltra il live reload di Next, aggiorna manualmente.

## Se qualcosa non parte

- Porta occupata — controlla `Get-NetTCPConnection -LocalPort 3000 -State Listen`. Non terminare processi sconosciuti. Usa **Arresta sito** e poi **Avvia sito** per questo progetto.
- Docker lento — attendi che il motore Linux sia pronto e riprova. Se mancano servizi usa **Arresta sito** e riparti. Evita reset, pulizia dei volumi e stop globali.
- Per eseguire una build ferma prima Next con `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Stop-Wedding.ps1 -KeepSupabase`. Non eseguire build e dev insieme sulla stessa .next.
- Se il telefono non risponde, verifica prima l'URL LAN dal PC, poi profilo, regole firewall e isolamento Wi-Fi. Non aprire porte sul router.
- Usa i launcher o npm run dev per il filtro delle tracce Next 14. Verifica nuovamente il filtro dopo aggiornamenti di Next. Non condividere log, file .env o CSV con link.
