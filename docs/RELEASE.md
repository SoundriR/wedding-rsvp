# Fase 10 · Roberto e Sara

## Stato locale

Il [candidato 9.6](05_ROADMAP_AND_STATUS.md) è in verifica. Nessuna autorizzazione alla pubblicazione. Il blocco dei deploy per codex/working in vercel.json non certifica i trigger sui tag o le integrazioni esterne. Verificare anche la provenienza delle credenziali di sviluppo in vecchi rami locali, isolare gli artefatti Docker e pianificare la rotazione se riutilizzate o esposte.

Pubblicazione bloccata su Next 14.2.0. Seguire il [piano di aggiornamento isolato](PREVIEW_SETUP.md#1-aggiornamento-isolato-prima-di-https) da una revisione che includa le modifiche locali. Usare Node 24, passare da 15 a 16 aggiornato e React 19 compatibile. Riesaminare anche auth-js 2.64.2, Supabase JS 2.43.5 e SSR 0.4.0, in particolare i cookie e le dipendenze transitive. [Supporto Next](https://nextjs.org/support-policy) · [Avviso middleware](https://github.com/vercel/next.js/security/advisories/GHSA-7gfc-8cq8-jh5f) · [Avviso Auth](https://github.com/advisories/GHSA-8r88-6cj9-9fh5)

Yarn Classic con yarn.lock. In PowerShell, con dipendenze installate e Docker locale, eseguire dalla radice. Fermare prima il solo server Next per la build secondo [sviluppo locale](LOCAL_DEVELOPMENT.md). Dopo la migrazione adattare lint e ricontrollare il filtro dei log.

```powershell
git status -sb
yarn.cmd tsc --noEmit
yarn.cmd lint
yarn.cmd test run
yarn.cmd test run src/tests/calendar.test.ts src/tests/api src/tests/requestOrigin.test.ts src/tests/Attendance.test.tsx src/tests/GuestManagement.test.tsx
git diff --check
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Stop-Wedding.ps1 -KeepSupabase
if ($LASTEXITCODE) { exit 1 }
yarn.cmd build
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Start-Wedding.ps1 -Mode Mobile -NoBrowser
```

Il codice controlla la configurazione cloud alla build, applica header privati e crea i link dai token cifrati. Le date SQL coincidono con la regola funzionale. Prima risposta entro 30 aprile 2027, modifiche entro 2 maggio inclusi, Europe/Rome. GET e HEAD possono incrementare il rate limit di lettura. Non salvano presenze.

| Variabile | Sviluppo | Preview | Production |
|---|---|---|---|
| VERCEL_ENV | assente | preview | production |
| APP_ORIGIN | vuota per loopback e LAN | alias HTTPS stabile | HTTPS canonico, candidato https://saraeroberto.it |
| NEXT_PUBLIC_SUPABASE_URL | API Docker locale | progetto UE sintetico | progetto UE dedicato |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | anon locale | JWT anon Preview | JWT anon Production |
| SUPABASE_SERVICE_ROLE_KEY | server locale | server Preview | server Production |

Origini senza slash finale. Vercel fornisce VERCEL_ENV. NODE_ENV può essere production anche sul PC. Impostare separatamente tutte le variabili per ciascun ambiente, verificare ref diversi e ricompilare a ogni cambio dominio. Il controllo dei claim verifica coerenza, la firma viene verificata da Supabase. Conservare la chiave server in cassaforte separata dal backup, serve anche a decifrare i link. Prima di ruotarla pianificare ricifratura o riemissione. Lasciare assenti le variabili email del template.

## Operazioni manuali in ordine

1. Completare l'aggiornamento e ripetere i test. Verificare visibilità del fork, storico segreti, protezioni, webhook, GitHub Apps e branch predefinito. In locale origin/HEAD indica main. Controllare che il codice approvato sia presente sul ramo destinato al rilascio.
2. Creare Supabase Free in UE per Preview. Confrontare il ref della dashboard con URL, destinazione CLI e database selezionato. Rivedere il piano di migrazione in dry run, applicare solo supabase/migrations in ordine su progetto vuoto, escludere seed, local e tests. Controllare RLS, privilegi anon e utente senza ruolo. Disabilitare signup, limitare Site URL e redirect all'origine e ai soli percorsi necessari. Creare admin con password e app_metadata.role admin lato privilegiato. Per OTP usare /admin/access con hash nel frammento. Per recupero o OTP esterni al team configurare SMTP dedicato, il servizio incluso è limitato. [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
3. Collegare il fork a Vercel Hobby dopo aver verificato uso personale e limiti. Impostare Production Branch separatamente su main se confermato, proteggere Preview prima del primo deploy e sospendere pubblicazione Production fino al via libera. Verificare che un push su codex/working venga ignorato. La regola in vercel.json esclude quel ramo dai deploy Git automatici. [Configurazione Git](https://vercel.com/docs/project-configuration/git-configuration)
4. Collaudare l'alias Preview con soli dati sintetici. Verificare TLS, accesso anonimo negato alla dashboard /guestList, /login verso /admin, rinnovo sessione, logout, copia, /invite, /invite/[token], /rsvp/[token], delega, conferma, modifica senza duplicati dopo riavvio e revoca. Simulare DB offline. Controllare cache, cookie Secure e HttpOnly, noindex e no-referrer. Cercare un token sintetico in log Vercel, proxy, trace, errori e analytics. Se resta leggibile bloccare gli invii fino alla mitigazione. Verificare retention e permessi.
5. Ripetere provisioning e controlli per Production separata. Provare backup cifrato di database e file e ripristino isolato con recupero link. Verificare isolamento Auth e assenza demo. Al registrar usare i valori indicati da Vercel per A su @ e CNAME su www. Configurare redirect permanente www verso l'origine canonica su Vercel prima del middleware, preservando percorso e query. Verificare certificato e DNS su entrambe le varianti.
6. Su telefono fisico via 4G/5G provare login e invito sintetico. Verificare anteprima generica WhatsApp con link sacrificabile su host accessibile, poi revocarlo e rimuovere i dati di prova. Dopo verifica finale inviare un piccolo lotto pilota. Per rollback ripromuovere una build sicura compatibile con lo schema. Per danni DB sospendere scritture, ripristinare separatamente e riconciliare risposte successive.
7. Dopo l'evento disattivare monitor, revocare link e sessioni prima di ritirare sito e DB, eliminare dati secondo la conservazione prevista e decidere sul rinnovo prima della scadenza del dominio.

## Monitor facoltativo

Sul branch predefinito dopo la migrazione configurare GitHub Actions con variabile DB_MONITOR_URL uguale all'origine API del progetto e secret DB_MONITOR_PUBLISHABLE_KEY di tipo publishable. Impostare la variabile DB_MONITOR_ENABLED a true soltanto per attivarlo. Usare Run workflow sul ramo predefinito, controllare esito verde e verificare lo skip impostando false. Abilitare notifiche Actions per fallimenti e controllare il destinatario dopo modifiche al cron. [Notifiche GitHub](https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs)

Alle 05:17, 13:17 e 21:17 UTC la Data API deve restituire 200 e 1. Sono possibili ritardi, limiti di minuti e disattivazione dopo 60 giorni di inattività nei repository pubblici. La sonda verifica PostgreSQL, lascia da collaudare il percorso RSVP e non garantisce di evitare la pausa Free. Spegnere con false e rimuovere il secret.

## Congelamento locale

Prima del tag verificare [stato e test](05_ROADMAP_AND_STATUS.md), autorizzazioni della migrazione pernottamento, verdetto sui test ereditati, relay aggiornato, collaudo fisico e approvazione di Roberto. Le credenziali demo di un ramo storico locale non vanno pubblicate né riutilizzate in cloud. La chiave server locale coincide con una chiave storica. Verificare l’eventuale esposizione e pianificare separatamente un’eventuale rotazione con ricifratura e verifica dei link prima di ritirare la vecchia chiave. Nessuna rotazione automatica.

Solo dopo approvazione, messaggio proposto `release: consolidate wedding website v1.0.0-rc.1`. Il tag annotato deve identificare esattamente il commit approvato. Le operazioni cloud rimangono separate.

## Wedding Gift · configurazione manuale su Vercel

1. Aprire [Settings → Environment Variables per wedding-rsvp](https://vercel.com/roby-2053/wedding-rsvp/settings/environment-variables) e verificare di essere nel team e nel progetto corretti.
2. Creare `WEDDING_GIFT_IBAN` con il proprio IBAN e `WEDDING_GIFT_ACCOUNT_HOLDER` con l’intestatario effettivo. Inserire entrambi privatamente nella dashboard Vercel.
3. Impostare `WEDDING_GIFT_ENABLED=true`. Selezionare esclusivamente Production per tutte e tre le variabili e salvare. La configurazione predefinita tiene la sezione disabilitata.
4. Dopo il via libera, effettuare un nuovo deployment Production dal sorgente approvato. Usare un invito sintetico confermato autorizzato per verificare personalmente intestatario e IBAN. Tenere valori e link fuori da screenshot, log e report.
5. Per disattivare la sezione impostare `WEDDING_GIFT_ENABLED=false` in Production ed effettuare un nuovo deployment. I deployment precedenti conservano la propria configurazione. Se occorre ritirare anche un vecchio deployment, verificare gli URL ancora raggiungibili e concordarne il ritiro.

Per configurare la dedica bastano le variabili Vercel. Il codice e Supabase non richiedono modifiche e l’IBAN resta privato, senza condividerlo con l’AI. La validazione formale non verifica la titolarità del conto. [Guida Vercel alle variabili d’ambiente](https://vercel.com/docs/environment-variables/managing-environment-variables).
