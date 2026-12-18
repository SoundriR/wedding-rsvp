# Audit 4A · 18 dicembre 2026

## Gestione invitati

Valutazione del codice di GuestManagement, GuestListTable, API admin, RPC e flusso RSVP. Le operazioni di import, esportazione e revoca non sono state tutte esercitate in browser.

| Funzione | Stato | Evidenza o limite |
|---|---|---|
| CSV | Implementato | Anteprima, avviso duplicati, selezione. Nome, Cognome, Gruppo |
| Excel nativo | Assente | Serve conversione CSV |
| Creazione manuale | Implementato | Aggiungi e genera link |
| Modifica | Implementato | Nome, cognome e gruppo |
| Nome e cognome | Implementato | Obbligatori |
| Gruppo facoltativo | Implementato | organization_group, separato dal groupId tecnico |
| Formula di saluto | Parziale | guestGreeting deduce dal nome, nessun override. Luca riceve “Cara Luca” |
| Accompagnatore consentito | Assente | Nessun flag individuale. I gruppi legacy non lo sostituiscono |
| Token individuale | Implementato | Hash di verifica e archivio AES-GCM |
| Visualizzare link | Implementato | Ricostruito sull'origine corrente per gli attivi con archivio leggibile |
| Copiare link | Implementato | Copia e selezione manuale |
| Anteprima | Implementato | Apri mostra l'invito effettivo, eventuali risposte sono reali |
| Revoca e rigenerazione | Parziale | Rigenera revoca il precedente, disattiva revoca l'invito. Manca revoca separata |
| Stato RSVP | Implementato | Per evento |
| Esigenze alimentari | Implementato | Modulo e colonna note |
| Esportazione lista | Parziale | CSV elenco legacy e CSV link separati, manca export unificato |
| Ricerca e filtri | Implementato | Nome, cognome, gruppo e stato RSVP |

## Navigazione e proposta per B

Priorità mobile-first. La home pubblica e /invite/[token] condividono già WeddingHome, con saluto e CTA personali. Il server valida il token e passa solo saluto e destinazione. Il refresh ricostruisce il contesto dal percorso. /invite accetta il codice. I token di gruppo legacy vanno al modulo. /rsvp/[token] oggi porta direttamente a /invite/[token]/rsvp.

MenuItems converte le ancore sulla home personale e il burger riusa il menu. Logo e footer globale usano percorsi pubblici, quindi si perde il contesto. Il ritorno in alto interno resta sulla stessa pagina. Le CTA personali aprono una pagina RSVP separata. Il tasto Indietro può recuperare l'invito dalla cronologia, senza garanzia di conservare dati non salvati.

1. Condividere fra Navbar, MenuItems e Footer una funzione per le destinazioni, basata sul percorso corrente. Mantenere ancore locali e percorso personale anche dal modulo. Evitare token in storage, analytics o query.
2. Integrare RsvpInvitation nella sezione #rsvp personale usando l'API relativa esistente. Conservare il percorso separato per i gruppi, evitando cicli di redirect. Portare i vecchi link individuali alla home personale. Nessuna modifica grafica in 4A.
3. Aggiungere saluto esplicito e regola accompagnatore nella gestione individuale, definendo prima validazione e mappatura delle cinque colonne. Conservare il gruppo organizzativo separato dall'identità e dai token.
4. Provare menu, logo, footer, refresh, Indietro, conferma e modifica con due invitati dello stesso gruppo. Verificare che salvare una risposta lasci intatta l'altra, anche da telefono reale.
