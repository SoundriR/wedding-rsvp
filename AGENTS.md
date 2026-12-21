# Verifica locale

Prima di una build arresta solo il server Next di wedding-rsvp che usa la stessa directory .next. Non eseguire mai dev e build contemporaneamente. Dopo l’ultima build riavvia yarn dev sulla porta 3000 mantenendo il supporto LAN esistente. Rigenera .next solo se necessario, a server fermo e dopo verifica del percorso. Controlla il rendering nel browser e lascia il server attivo.
