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
