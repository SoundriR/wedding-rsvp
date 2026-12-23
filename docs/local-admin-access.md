# Accesso amministrativo in locale

1. Avvia Supabase locale e configura Next.js con URL, anon key e service-role key dello stack locale. Avvia il sito su `http://127.0.0.1:3000`.
2. In Supabase Studio individua un utente Auth di prova o creane uno con un indirizzo sintetico. Imposta `app_metadata.role` a `admin` tramite l'API Auth Admin e annota l'ID dell'utente.
3. Esegui `node scripts/local-admin-link.cjs <ID utente Auth>` da un terminale privato. Se usi una porta diversa, passa l'origine locale come secondo argomento, ad esempio `http://127.0.0.1:3018`. Il comando usa Supabase Auth per generare il link monouso. Apri subito il link e premi **Accedi**. La scadenza del link segue l'impostazione OTP Email di Supabase.
4. Apri **Area amministrativa** su `http://127.0.0.1:3000/admin`. Con una sessione admin valida la route apre `/guestList`. La dashboard e le API richiedono un ruolo admin verificato e un accesso effettuato nelle ultime otto ore. Il limite applicativo vale anche quando Supabase rinnova il JWT.
5. Premi **Esci** nella dashboard per revocare la sessione corrente. Per revocare l'accesso a un utente, rimuovi il ruolo da `app_metadata` tramite Auth Admin e revoca le sue sessioni. Per l'accesso diretto alle API Supabase, eventuali JWT già emessi restano validi fino alla loro scadenza.

Il link usa il frammento URL, che il browser rimuove prima dell'invio del modulo. Trattalo come una password e tienilo fuori da log, screenshot e chat. Il sito usa la sessione Supabase su cookie.
