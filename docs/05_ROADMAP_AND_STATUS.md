# Roberto & Sara · Roadmap e stato

## 22 dicembre 2026 · Fase 10.1

- **Sito pubblico GO.** Dominio canonico HTTPS operativo. Deploy CLI Vercel con Next.js 16.5.3 e Node 24.x. Il deploy attivo non riporta la SHA sorgente.
- **Collaudo operativo CONDITIONAL GO.** Preview protetta, due database distinti e 10/10 migrazioni applicate su entrambi. Test mirati 99/99, pgTAP 35/35, `wedding4b.sql` e `overnight_stay.sql` superati. Build e typecheck superati, lint con 28 avvisi, suite completa 100/112.
- **Invii reali NO-GO.** Restano collaudo autenticato e mobile, verifica privacy dei log, prova di ripristino, monitor automatico e consolidamento della provenienza del deploy. Il ramo di sviluppo rimane `codex/working`, senza nuova release o tag.

[Report e checklist di accettazione](POST_DEPLOY_AUDIT.md) · [Procedura di manutenzione e rilascio](RELEASE.md)

## Fase 9.7 · Collaudo locale

Il ramo locale include il nuovo formato anagrafico e il saluto completo. La migrazione incrementale è stata provata sul database Docker. Il congelamento Git resta in attesa di Roberto. [Report di fase](PHASE_9_7_REPORT.md)

## Storico prima della pubblicazione

## 22 dicembre 2026 · Fase 9.6

**Candidata v1.0.0-rc.1 in attesa di approvazione.** Branch `codex/working`, base `447c8cc` allineata al fetch. Le 28 modifiche di partenza sono conservate. Nessuno staging, commit, tag, push o deploy. La cancellazione preesistente di `images/template-opengraph.png` resta da confermare separatamente. Le sezioni precedenti riportate sotto sono storiche.

### Esiti locali

- Migrazione pernottamento applicata sul solo stack locale. Tutti i 18 invitati iniziali erano senza assegnazione. Confronto delle tabelle risposte e token invariato. Risolti 15/15 link precedenti recuperabili. Monitor della fase 10 ancora in sospeso.
- TypeScript, build e controllo diff superati. Lint con avvisi. Test mirati 97/97. Suite completa 100/110, stessi dieci errori della fase 9.5. Nessun test disattivato. PostgreSQL con rollback, 35/35 pgTAP più wedding4b e overnight_stay. Quattro profili temporanei, separazione dal referente, revoca, RSVP e diniego non admin.
- Chrome con login amministrativo locale temporaneo, import CSV di due demo, filtro combinato, totale, reset, export, modifica, revoca e ripristino sul medesimo link. Logout e rimozione dell’account temporaneo verificati. Rimangono solo i due nuovi profili di prova. Visibilità confermata anche sui due URL LAN dal PC. Invito invalido, home e parametro URL forzato non mostrano la dedica.
- Confronto inviti a 320, 360, 390, 430 e 1280 px, font, mappa, menu e assenza di overflow a layout stabilizzato. Regressione scroll simulata su quattro larghezze e 16 salvataggi, nessun richiamo al ridimensionamento. Il relay precedente risponde ancora 403 su /indicazioni.
- Audit circoscritto alle modifiche e ai riferimenti disponibili. Il commit locale 4c911b7 contiene credenziali Supabase demo, inclusa la chiave server usata in locale. Non è antenato del candidato né dei rami remoti verificati. Non si può escludere un’esposizione precedente. Vedere [RELEASE](RELEASE.md).

### Dieci fallimenti preesistenti di Vitest

| Caso | Classificazione | Intervento proposto |
|---|---|---|
| FAQs · Get FAQs | Fixture incompatibile | Verificare le FAQ della configurazione attiva e isolare il test della tabella storica. |
| Guest Book · Gets all messages | Fixture incompatibile | Preparare messaggi visibili sintetici in ambiente isolato. |
| Guest Book · Creates, updates, and deletes guest message | Test obsoleto | Verificare il diniego anonimo e separare il ciclo autorizzato. |
| Gallery · Gets all visible images | Fixture incompatibile | Usare immagini sintetiche isolate. |
| Create placeholder image | Fixture incompatibile | Passare al test una foto sintetica definita anziché la prima di una galleria vuota. |
| Events · Update and remove event response | Test obsoleto | Usare la RPC individuale autorizzata, verificando revisione e conflitti. |
| Group Tests · Get all guests | Test obsoleto | Attendere diniego per anon e testare la lista con ruolo admin. |
| Group Tests · Create default group | Fixture incompatibile | Fornire esplicitamente eventi auto_invite sintetici. |
| Group Tests · Create new guest | Fixture incompatibile | Isolare gli eventi richiesti dal costruttore storico. |
| Group Tests · Create, Update, and Delete group | Test obsoleto | Provare la gestione autorizzata tramite manage_wedding e disattivazione. |

### Decisione

Congelamento sospeso fino a verifica Safari iPhone da Roberto, collaudo Android, riprova del relay, valutazione delle credenziali locali e risoluzione o revisione approvata dei test storici. Pubblicazione sospesa per i prerequisiti della [fase 10](RELEASE.md). Nessuna attività infrastrutturale avviata.

---

## 22 dicembre 2026 · Fase 9.5

Candidata locale `v1.0.0-rc.1` su `codex/working`. Base Git `447c8cc` allineata con origin al fetch. Nessun commit candidato, tag o push. Le note successive delle fasi precedenti sono storiche. Per il prodotto corrente vedere [requisiti](01_FUNCTIONAL_REQUIREMENTS.md), [decisioni](03_TECHNICAL_DECISIONS.md) e [guida Windows](LOCAL_DEVELOPMENT.md).

### Risultati

- Typecheck e build riusciti, lint con avvisi. Vitest mirato 87/87. Suite completa 90/100. I dieci errori in hooks e util riguardano fixture del template e operazioni anonime incompatibili con i permessi correnti. Nel test locale anon vede zero eventi con auto_invite, FAQ, immagini e messaggi visibili. Il placeholder dipende dal primo elemento della galleria. Servono fixture isolate e una revisione dei test storici senza ampliare i permessi.
- Postgres locale con rollback, 35/35 pgTAP e wedding4b.sql superato (scadenze, gruppi, revoca e privacy).
- Chrome a 320, 390, 430 e 1280 px. Home reale, mappa, programma, FAQ, ancore, menu mobile e ritorno in alto. Con dati sintetici quattro modifiche per larghezza, annulla, errore 422 simulato e ricarica con stato simulato. Prima del fix un resize dopo lo scroll richiamava il titolo di 388 px. Ora lo spostamento del contenuto rispetto allo schermo è 0 px nei 16 casi. Delega parziale simulata alle quattro larghezze senza esporre la nota privata né abilitare il calendario del referente in attesa. Sei profili calendario emulati con richiesta Google intercettata localmente.
- Accesso anonimo reindirizzato al login. Dashboard con API simulate per filtri, referente, verifica, import ed export. Login e logout coperti da test automatici. Resta da provare il ciclo autenticato reale completo con invito personale di test.
- Loopback e LAN servono home, admin, mappa e file ICS. Il vecchio relay LAN rifiuta /indicazioni con 403. In locale il redirect 307 punta al cancello corretto. Riavviare il relay dalla sessione originale come descritto nella guida locale.

### Approvazione sospesa

Prima del congelamento risolvere la suite completa, verificare la LAN e riprovare con Roberto su Safari iPhone dopo più modifiche, tastiera e barre dinamiche. Controllare anche Android e l’importazione nativa. Verificare integrazioni, permessi, segreti e trigger del tag prima di qualsiasi push. Il percorso [Fase 10](RELEASE.md) resta separato e bloccato.

---

# Archivio delle fasi precedenti · indicazioni superate dove divergono

# Roberto e Sara · 21 dicembre 2026

## Fase 9.2 · Dashboard su telefono

La copia usa il link autorizzato dell’invitato nel gesto di clic. Su HTTP locale non sicuro senza Clipboard API prova la copia sincrona. In caso di diniego o errore offre selezione manuale e condivisione se supportata. In produzione configurare APP_ORIGIN con un dominio pubblico HTTPS. Non usare link di sviluppo per inviti reali.

Il flag review segnala ambiguità dello storico, comprese note di gruppo storiche o risposte discordanti o incomplete. La RPC espone solo una risposta aggregata e uno storico testuale. Nessuna deduzione automatica per evento. L’assenza di un URL recuperabile non dimostra che non esista un token. La generazione richiede conferma. I gruppi sono valori di organization_group e la delega va confermata nuovamente dopo lo spostamento.

La disattivazione imposta guests.is_active a false e revoca i token personali e quelli legacy del nucleo. wedding_scope esclude sia attore sia destinatario inattivi. Nessuna riattivazione dalla dashboard. Gli inattivi sono esportabili selezionandoli, sempre senza URL. La navigazione pubblica non espone strumenti amministrativi. Usare /admin.

Verifiche locali su Chrome con home e login reali, dashboard isolata con dati sintetici a 320, 390 e 1280 px. Mappa SVG visibile dopo scorrimento. Copia e incolla, menu CSV, vista alimentare, gruppi e annullamento provati con simulazione. Da verificare Safari fisico, sessione amministrativa reale, invito valido e HTTPS pubblico.

## Fase 9 · Invitati mobile-first

Implementata in locale su /guestList con accesso da /admin. Riferimenti nel pacchetto FASE_9_CODEX.md e Invitati-mobile.pdf.

| Passo | Stato | Criterio di completamento |
|---|---|---|
| 9A · Elenco | Implementato | Ricerca immediata, contatori selezionabili, copia diretta e verifica indipendente dalla risposta. |
| 9B · Scheda | Implementato | Aggiunta e modifica su richiesta, ritorno alla stessa posizione, conferme per le azioni sensibili. |
| 9C · Strumenti | Implementato | Filtri condivisi, CSV nel menu ed esigenze dei presenti consultabili. |
| 9D · Invio | Rinviato | Nessun tracciamento di invio nella fase attuale. |
| 9E · Collaudo | Parziale | Prove locali con dati sintetici. Restano telefono reale e sessione completa con archivio di prova. |

La lista usa tutti i record restituiti dalla RPC senza paginazione. I contatori comprendono solo gli attivi. Il flag review deriva dallo storico RSVP, visualizzato quando disponibile. La mancanza di link apre la scheda. Se l’archivio è indisponibile la generazione è bloccata. La quinta colonna resta Referente gruppo. L’export conserva le intestazioni con Link vuoto.

Chrome headless, componente isolato con API simulate, 320, 390, 430 e 1280 × 820 px. Verificati assenza di overflow con nome lungo, cinque nomi visibili a 390 px, Escape e ritorno del focus, annullamento di rigenerazione e disattivazione, copia diretta di due link distinti nello stesso gruppo dopo ricarica, appunti negati, filtri combinati, note, aggiunta, modifica, importazione ed export, caricamento, errore e lista vuota. La ricarica verifica il riuso dei valori restituiti dalla simulazione, non la persistenza nel database.

TypeScript, build Next, git diff --check e 66 test mirati superati, inclusi login, logout e redirect senza autorizzazione. Nella prima esecuzione completa 65 test su 75 superati. Dieci errori fuori dalla dashboard in groups, events, faqs, gallery, guest book e util per permessi, dati attesi assenti o immagine mancante. Accesso e autorizzazioni provati con mock. Navigazione pubblica controllata nel codice. Non verificati zoom e tastiera virtuale su dispositivo, sessione reale e persistenza end-to-end.

Problema di accesso mobile separato. Il 21 dicembre sono state segnalate difficoltà su /guestList e /admin tramite IP LAN. Verificare su telefono reale separatamente dal layout simulato. Nessuna conclusione sulla pubblicazione online prima della prova HTTPS.

## Storico del 18 dicembre 2026 · Fase 4A

Roberto ha avviato il prompt su Codex locale. Attendere hash, esiti dei test e verifica dei collegamenti desktop. Controllare login da browser pulito, ruolo, refresh e logout. Il ritorno da /guestList alla home resta da diagnosticare.

### Test su telefono ancora aperto

Il telefono sulla stessa rete non ha caricato http://192.168.1.81:3000/. IP osservato, da ricontrollare. Non è stato registrato un codice di errore.

1. Sul PC confrontare la risposta su loopback con quella sull’IPv4 LAN corrente. Verificare porta, processo e interfaccia di ascolto.
2. Se risponde solo il loopback, controllare la modalità Mobile. Se entrambi rispondono, verificare profilo privato, regole TCP 3000 e isolamento Wi-Fi.
3. Sul telefono aprire prima la home, poi un invito sintetico. Se manca solo il contenuto dinamico verificare chiamate API e riferimenti a localhost.
4. Registrare dispositivo, browser, URL senza token, esito ed eventuale errore. Un test dal PC non conferma quello sul telefono.

## Fase B · Invitati e navigazione

Foglio in preparazione. Verificare la mappatura delle cinque colonne su dati demo. Provare due persone dello stesso gruppo con link indipendenti. Copiare il link dopo riavvio, controllare il saluto e completare un RSVP senza modificare l’altro. Verificare che il menu conservi il contesto.

## Fase C · Grafica e contenuti

Valutare il primo schermo su telefono reale. Rifinire programma, location, illustrazioni e FAQ. Seguiranno anteprima HTTPS, collaudo e pubblicazione. Hosting e dominio restano da scegliere.

## Fase 9.3 · Calendario e rifiniture

Nuova funzione calendario personale. Correzioni per mappa LAN, riepilogo alimentare, verifica delle risposte precedenti, checkbox del referente e vista alimentare dedicata. Branch codex/working, Next 14.2.0, React 18.2.0, Mantine 7.12.2. Fase 10 ancora bloccata come indicato in RELEASE.md.

Verificati 79 test mirati con TZ America/New_York, typecheck, lint con avvisi, build e file ICS. Chrome a 320/390/430/1280 px su home reale e componente invito sintetico. Relay provato su secondo loopback, con WebSocket HMR di sviluppo non inoltrato. Dashboard con risposte API simulate, inclusi export, filtri, checkbox e rettifica dopo refresh. La suite completa ha segnalato anche errori nei test storici hooks e util, da approfondire separatamente.

Restano da verificare la LAN fisica (lettura firewall negata), Safari e tastiera iOS, importazione Apple e Android/Google, sessione admin reale, invito e persistenza end-to-end con dati di prova autorizzati. Nessun deploy.

## Fase 9.4 · Calendario a un tocco e ingresso di Via Milano

Verificati build, typecheck, 57 test mirati e Chrome con sei profili simulati su invito sintetico. La richiesta Google è stata intercettata in locale. Redirect 307 verificato in locale e con il relay aggiornato su loopback. Il relay LAN precedente restituiva 403 su /indicazioni durante il collaudo. Riprovare dopo il riavvio del relay. Restano le prove native iOS/Android, con invito personale reale di test e dominio HTTPS configurato.

## Wedding Gift · stato della prossima candidata

La dedica e la configurazione server sono state consolidate nel checkpoint `8b2bf48`. Roberto ha approvato il collaudo mobile locale e autorizzato la pubblicazione v1.0.0-rc.2 dopo le verifiche di release. La candidata aggiunge il contratto CSV definitivo, omonimi distinti, conferma ripetibile e audit individuale. L’importazione reale resta a cura di Roberto. La distribuzione richiede esito GO dell’audit reale e autorizzazione esplicita. [Guida al rilascio](RELEASE.md)

## Fase 11

[Stato, prove e rilascio](PHASE_11_REPORT.md)
