# Anteprima HTTPS riservata · Roberto & Sara

## Stato verificato il 22 dicembre 2026

Il progetto Vercel `wedding-rsvp` ha tre deploy Preview READY. Gli URL diretti richiedono Vercel Authentication. L’ambito Preview ha origine HTTPS separata e punta al progetto Supabase `wedding-rsvp-preview` in Irlanda, PostgreSQL 17.12, con 10/10 migrazioni. Il collaudo end-to-end autenticato della Preview resta da eseguire con fixture autorizzate.

Prima di un nuovo collaudo confrontare alias, protezione, origine, ref cloud, Site URL, redirect e migrazioni. Usare credenziali e dati sintetici dedicati. Il [rilascio](RELEASE.md) definisce i passaggi correnti e il [report](POST_DEPLOY_AUDIT.md#j-prossimi-passi-e-checklist-prima-degli-invii) raccoglie i criteri di accettazione.

Per v1.0.0-rc.2 verificare nel piano anche `20261222000300_guest_identity.sql` e `20261223000100_wedding_csv_import.sql`. Dalla dashboard protetta provare il [CSV sintetico](../supabase/local/rc2-guests.csv) e verificare i link sul medesimo dominio Preview. Il file usa le sei intestazioni, saluti quotati, cognomi vuoti, omonimi, gruppi e pernottamento.

## Archivio della preparazione

Le sezioni seguenti documentano il piano prima dell’aggiornamento e della pubblicazione. Versioni, creazione di nuovi progetti e blocchi descritti appartengono al checkpoint storico.

## Stato storico al checkpoint 4C.2

**Pubblicazione sospesa.** Il lockfile e i pacchetti installati confermano Next 14.2.0 e React/React DOM 18.2.0. La [policy Next](https://nextjs.org/support-policy) classifica 14 fuori supporto. Nessun deploy di questa revisione, neppure protetto. Node 24.21.0, Yarn Classic 1.22.22, TypeScript 5.1.3, Supabase CLI 3.5.0. Su [Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) selezionare Node 24.x esplicitamente.

Lo stack locale di sviluppo resta separato. Non sovrascrivere .env.local, non scaricare variabili cloud nella cartella di sviluppo e non copiare il database. Nessun progetto cloud associato. Al controllo GitHub il ramo predefinito era main, nessun workflow e nessun deployment registrato per codex/working. Prima di ogni collegamento verificare anche Apps, webhook, integrazioni e Production Branch nei pannelli privati. Preferire un progetto Vercel senza integrazione Git.

## 1. Aggiornamento isolato prima di HTTPS

Da PowerShell nella radice, con Docker locale disponibile per i test storici, usare una copia separata.

```powershell
git status -sb
git worktree add ../wedding-preview -b codex/next-supported HEAD
Set-Location ../wedding-preview
node --version
yarn --version
yarn install --frozen-lockfile
yarn why next
yarn why react
npm view next dist-tags --json
npm view next@16 peerDependencies engines
```

Scegliere una patch stabile e corretta della linea 16 dopo nuova verifica di supporto e [avvisi di sicurezza](https://github.com/vercel/next.js/security/advisories). Seguire le guide [15](https://nextjs.org/docs/app/guides/upgrading/version-15) e [16](https://nextjs.org/docs/app/guides/upgrading/version-16) con commit distinti. Non pubblicare la tappa intermedia. Allineare React/DOM e tipi a React 19, analyzer 14.1.4 ed eslint-config-next 13.5.2 al framework. Sostituire next lint con ESLint CLI. Mantine 7.12.2, @hello-pangea/dnd 16.6.0 e react-copy-to-clipboard 5.1.0 escludono React 19 nei peer installati. Aggiornare o sostituire prima di accettare il lockfile. Verificare sharp 0.32.6 su Linux, configurazione bundler, middleware/proxy e rinnovo cookie Supabase SSR, headers, cookies, params asincroni e cache delle route.

```powershell
yarn tsc --noEmit
yarn lint
yarn test run src/tests/api src/tests/Attendance.test.tsx
yarn test run
yarn build
git diff --check
```

Usare solo variabili di test nella copia e un DB sacrificabile per la suite completa. Baseline 55/55 mirati, 58/68 totali e 9 avvisi. Confrontare i singoli fallimenti del template (immagini, eventi, FAQ, galleria, gruppi e guest book). Ripetere i test SQL e browser prima del via libera. Per tornare indietro usare il worktree originale in locale. Non ripubblicare Next 14.

## 2. Supabase Cloud di prova

Creare un progetto vuoto dedicato in UE, per esempio Francoforte se disponibile senza costi. Confermare ref, regione, versione PostgreSQL e assenza di dati prima dei comandi. Non usare un progetto esistente per somiglianza del nome. Conservare password e chiavi nel gestore di segreti. La CLI installata usa il locale per default e accetta un ref esplicito. Solo dopo autorizzazione alla verifica del progetto dedicato eseguire nella copia separata

```powershell
$sb = (Resolve-Path .\node_modules\.bin\supabase.cmd).Path
& $sb --version
& $sb login
$ref = Read-Host 'Ref del solo progetto di prova UE'
if ($ref -notmatch '^[a-z0-9]{20}$') { throw 'Ref non valido' }
Get-ChildItem .\supabase\migrations\*.sql | Sort-Object Name | Select-Object Name
& $sb migration list "--remote=$ref"
& $sb db push "--remote=$ref" --dry-run
```

La sequenza corrente include `20261222000300_guest_identity.sql`, che introduce la nuova semantica del saluto e del cognome nelle RPC. L’audit 10.1 documenta le dieci migrazioni precedenti. Verificare l’intera sequenza in ambiente isolato. La prova storica seguente riguarda le prime sette. Confrontare il piano con la sequenza provata da zero su Postgres 15 isolato. Schema, RLS, Storage, accesso RPC, RSVP individuale, matrimonio, permessi. Sette migrazioni da 20261115000100 a 20261218000200, seed disattivato. Tutte le tabelle public con RLS, 35/35 pgTAP e wedding4b.sql superato con tre ospiti sintetici e claim admin. Il secondo test richiede le sue fixture specifiche. Scadenze Europe/Rome verificate dal 30 aprile al 3 maggio. Se la versione cloud differisce, ripetere su quella versione prima di applicare.

**Fermarsi al dry-run.** L’applicazione del piano verificato richiede autorizzazione separata. Non caricare supabase/local, dump, esportazioni o token di sviluppo. Dopo applicazione verificare migration list, RLS e divieto di lettura anonima di ospiti, risposte e token. I bucket gallery e guest_gallery sono pubblici. Lasciarli vuoti. Il remotePatterns storico in next.config.mjs contiene un host di template, da sostituire solo se si abilita Storage remoto.

Disabilitare signup pubblico. Creare un utente Auth di prova confermato con password casuale e assegnare tramite Admin API fidata app_metadata.role uguale ad admin. Mai usare user_metadata. L’accesso ordinario usa email e password da /admin e porta a /guestList. Impostare Site URL all’origine HTTPS stabile della Preview protetta e autorizzare solo il percorso esatto /admin/access su quella origine se si prova l’accesso OTP. Questo handler legge token_hash dal frammento, verifica con POST same-origin e rinvia a /. Nessuna callback OAuth necessaria. Non attivare email reali.

Importare mediante dashboard solo un CSV di prova come il seguente, generando link nuovi sul dominio di anteprima.

```csv
Nome;Cognome;Saluto;Gruppo;Referente gruppo;Pernottamento
Alfa;Prova;Ciao Alfa!;Test A;Sì;No
Beta;;Ciao Beta!;Test A;No;Sì
Gamma;Prova;Ciao Gamma!;;No;No
```

## 3. Vercel Preview

Configurare progetto separato con preset Next.js, radice repository, installazione yarn install --frozen-lockfile, build yarn build, output automatico. Attivare Deployment Protection con autenticazione Vercel prima di caricare codice. Verificare che includa alias e URL univoci e che non richieda spese. Nessun dominio di produzione, deploy hook o promozione automatica. Abilitare le [variabili di sistema](https://vercel.com/docs/environment-variables/system-environment-variables).

| Nome | Obbligo e ambito | Origine e ambiente |
| --- | --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | richiesta, browser e server | URL API HTTPS del progetto UE, solo Preview |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | richiesta, browser e server | chiave anon del medesimo progetto, solo Preview |
| SUPABASE_SERVICE_ROLE_KEY | richiesta, solo server, sensibile | service_role dello stesso progetto, solo Preview |
| EMAIL | facoltativa, server | account SMTP template, omettere in Preview |
| PASS | facoltativa, server | password SMTP template, omettere in Preview |
| EMAIL_RECIPIENTS | facoltativa, server | indirizzi template, omettere in Preview |
| VERCEL_ENV | automatica, server/build | deve valere preview |
| APP_ORIGIN | richiesta | origine HTTPS esatta e stabile della Preview |

In sviluppo le tre variabili Supabase provengono esclusivamente dallo stack locale. La service_role protegge anche l’archivio cifrato dei link. La rotazione richiede un piano di rigenerazione. Non assegnare segreti a variabili pubbliche. Ricompilare dopo modifiche. Anche la sitemap inattiva usa APP_ORIGIN.

Solo dopo aggiornamento, test e autorizzazione al deploy di prova, da worktree pulito con CLI Vercel autenticata e progetto già protetto

```powershell
vercel login
vercel link
vercel env ls preview
vercel deploy
```

Controllare team e progetto nella selezione. Non usare --prod. La CLI deve caricare solo sorgenti necessari. .vercelignore esclude anche il disegno social del template, file locali, dati e log. Usare solo titolo e descrizione generici. robots.txt blocca la Preview e gli analytics del layout sono disattivati. Le regole vercel.json aggiungono protezioni sui percorsi privati. Verificarle sull’edge reale, incluso il comportamento degli header impostati da Next.

## 4. Accettazione e ritiro

- In una finestra anonima senza autorizzazione verificare il blocco prima dell’app. Dopo accesso aprire /admin, testare login, logout, rifiuto non admin e scadenza della sessione a otto ore.
- Generare link solo dall’alias HTTPS scelto. La UI usa APP_ORIGIN in fase di build e location.origin in locale, le API confrontano Origin, host e protocollo. Verificare che dominio e schema corrispondano, senza loopback o IP privati. Non usare un URL canonico contenente il percorso personale.
- Provare invito individuale, delega parziale, note private, conflitto fra schede, conferma, refresh, annullamento e modifica. Provare touch, tastiera e zoom su telefoni fisici. Controllare no-store, no-referrer, noindex, metadati generici, link revocato e assenza di segreti nei chunk.
- I percorsi di invito e API contengono token. La mascheratura scripts/private-logs.cjs riguarda solo dev. Prima di dati veri verificare log Vercel, proxy, trace, errori, analytics e retention con token sintetici. Se i path sono conservati in chiaro bloccare l’uso reale finché non siano rimossi o sostituiti da uno scambio sicuro. La protezione della Preview non sostituisce RLS.
- Per ritirare l’anteprima disabilitare accessi e alias, revocare link e sessioni di prova, ritirare il deployment o ripristinare solo una build supportata già verificata. Non ripristinare il DB di sviluppo. Per problemi di schema fermarsi e preparare una migrazione correttiva verificata.
