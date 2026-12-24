# Fase 11 · 24 dicembre 2026

## Implementazione

Base codex/working 3ec828d, un commit avanti al fork dcaae19. Production osservata su saraeroberto.it con deployment dpl_HVdkntXuqDTWnvDQgRphAWqNAgAP, SHA non restituita da inspect. Candidata v1.0.0-rc.3, tag da approvare.

- Programme e home.module.css introducono Il luogo come h2 e Tenuta La Quassa come h3.
- readRsvpGuest e Attendance mostrano la dedica a ogni titolare attivo con token e configurazione validi. Il calendario richiede Accepted. I nomi perdono il suffisso anche nell’audit.
- weddingGuests accetta più referenti. La migrazione 20261224000100 rimuove solo wedding_delegate e crea reset_wedding_rsvp. Le RPC di importazione e delega usano già il flag personale.
- GuestManagement chiede conferma e ricarica la lista. POST /api/admin/guests controlla origine, sessione e revisione. Il reset cancella note personali e delegate, mantiene review e applica il termine del 30 aprile alla nuova risposta. Le modifiche ordinarie restano consentite fino al 2 maggio.

## Verifiche locali

Node 24.21.0 e Yarn 1.22.22. Installazione frozen, tsc, build e diff check riusciti. Lint con 28 avvisi e zero errori. Baseline 144/144, finale 145/145, mirati 130/130. Supabase Docker aggiornato da 12 a 13 migrazioni. Rollback riuscito per rsvp_security, wedding4b, overnight_stay, guest_identity, wedding_csv_import e phase11. Le prove SQL simulano revisioni concorrenti in sequenza.

Edge emulato a 320×720, 360×800, 390×844, 430×932, 768×1024 e 1440×900 con payload sintetico di gruppo senza overflow orizzontale. A 390 px anche sessione amministrativa temporanea, quattro demo con due referenti, conferma con nota, annullamento dialogo, reset, dedica e nuova risposta negativa sul link originale. Prova ripetuta dopo la build. Screenshot locali in test-results/phase11. Nessun dispositivo fisico. Copia del valore demo verificata negli appunti di Edge. Dashboard senza overflow nelle sei dimensioni. Il focus iniziale è su Annulla. Esc chiude solo la conferma dopo la correzione del Drawer. Restano da estendere i controlli di tastiera e la verifica simultanea su due browser.

## Rilascio

GO locale per Preview. Il primo push del commit 59d19f6 è stato bloccato dalla revisione automatica in attesa di autorizzazione esplicita per il fork pubblico SoundriR/wedding-rsvp. Verificati progetto Vercel wedding-rsvp e origine Preview dedicata, Supabase qpyzovdcpkjzldtqxuik distinto da Production niidfsflwqilpoakaosr. Dry run Preview con la sola migrazione 20261224000100. Configurazione regalo assente in Preview. Per il rollback ripromuovere l’artefatto precedente, conservare lo schema e le risposte come descritto in RELEASE.md.
