# Roadmap · 18 dicembre 2026

## 4A completata secondo report locale

Branch codex/working, senza push. 0f0f5c7 grafica, 35c5b08 admin, d1ceddf desktop, 15eaed4 LAN, 3c0481d documentazione. Roberto ha confermato accesso alla dashboard e visualizzazione da smartphone. Build e tipi superati, 9 avvisi lint, 32/32 API e autenticazione, 34/45 complessivi con 11 fallimenti preesistenti. Quattro link demo persistenti. Isolamento in lettura verificato prima della delega. Scrittura end-to-end da verificare. Preservare modifiche locali ai documenti.

## 4B · Collaudo locale

- Migrazioni 20261218000100 e 20261218000200. Simulazione su 17 schede, una risposta concorde, 10 pendenti e 6 da verificare. Nessuna riga storica eliminata. I conteggi usano wedding_id() e i soli attivi.
- Import CSV atomico, identità individuale, saluto esplicito, delega e controllo revisioni. Verificato reimport con un nome lungo sintetico. Al termine dei test 18 schede, 16 attive. Marco in attesa, Giulia assente dopo modifica autonoma. Il vecchio modulo ha ricevuto un conflitto.
- Home e modulo condivisi, scadenze Europe/Rome applicate dal database. Verificati 35 controlli pgTAP e lo scenario transazionale wedding4b.sql. I test Vitest passano da 34/45 a 42/52, con 39/39 controlli API, login e CSV e 10 errori storici. Il vecchio test che attende tre eventi ora passa per il nuovo record, non dimostra l'esclusione dello storico. Lint con 9 avvisi.
- 4C · Inseriti indicazioni, acquerello e cinque punti sincronizzati. Confermare le posizioni con la tenuta. Illustrazione geografica del Lago Maggiore in attesa di una base verificabile.
- Prima della distribuzione risolvere i 6 casi storici e controllare le scadenze dei link preesistenti. Due vecchi token di gruppo non garantiscono identità individuale e non autorizzano più il modulo.
- Fase 5 · Emulazione desktop e mobile a zoom 100%, 360, 390, 393, 430 e 1440 px. Ripetere su telefoni fisici con tastiera, barre del browser e rete domestica. Confrontare prima l'URL IPv4 dal PC con il loopback, poi verificare profilo privato, regole TCP 3000 e isolamento Wi-Fi. Annotare dispositivo, browser, URL senza token ed eventuale errore. Verificare anche la consegna di link, senza usare dati reali.
- Fase 6 · Preview HTTPS, hosting, dominio e pubblicazione restano da pianificare separatamente.

## 4C.1 · Programma e risposte

- Proposta A. Sotto 900 px il dettaglio resta vicino al punto o sotto l’acquerello se manca spazio. Il programma completo è espandibile. Da 900 px compare a fianco. Le posizioni sono ancora indicative.
- L’invito mostra il ringraziamento dopo invio e rilettura, il riepilogo alla riapertura e le azioni consentite per ogni persona. Le scadenze restano applicate dal server. Test di interfaccia con dati sintetici in `src/tests/Attendance.test.tsx`.

## 4C.2 · Cartina e scadenza

- Cartina schematica di Ispra fornita dagli sposi. Punto 4 del programma spostato da (75%, 44%) a (63%, 44%) per liberare il pozzo a 360 px.
- L’invito comunica il 30 aprile 2027 solo quando resta una prima risposta possibile. Permessi individuali e orari Europe/Rome invariati.
