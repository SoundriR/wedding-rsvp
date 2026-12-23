# Audit post-deploy · Fase 10.1

22 dicembre 2026 · Roberto & Sara

## A. Sintesi

| Decisione | Giudizio | Evidenza e condizioni |
|---|---|---|
| Sito pubblico online e funzionante | GO | Homepage HTTPS, redirect, navigazione, countdown, programma, mappe e FAQ verificati. La home attuale non prevede un recapito di contatto, da confermare editorialmente se richiesto. |
| Inviti e dashboard pronti per il collaudo operativo | CONDITIONAL GO | Preview protetta, migrazioni allineate, controlli SQL e simulati superati. Il collaudo autenticato richiede un ambiente esplicitamente autorizzato con sole fixture sintetiche. |
| Invio degli inviti reali | NO-GO | Mancano collaudo end-to-end con persistenza e revoca, prova sui telefoni, verifica dei log con link sintetico, prova di ripristino e identificazione verificabile della sorgente dell’artefatto. |

La Fase 10 ha portato online il sito con Next.js 16 e ha separato i database cloud. Restano aperti il congelamento Git della release, il monitor automatico e l’accettazione operativa.

## B. Git e versione pubblicata

Repository locale `wedding-rsvp`. Il fork pubblico deriva da `zachspiel/wedding-rsvp`. Fetch di entrambi i remote e dei tag completato. Il ramo predefinito del fork è `main`. GitHub non elenca tag, release, workflow o esecuzioni. Il worktree iniziale era pulito. Nessun merge, cherry-pick, revert, rebase o bisect in corso. [Fork GitHub](https://github.com/SoundriR/wedding-rsvp)

| Branch locale | Commit locale | Riferimento remoto | Locale/remoto esclusivi | Ruolo |
|---|---|---|---|---|
| `codex/working` | `7b9279e08eb3ea5843860120bf90474c1790ef00` | `origin/codex/working` stessa SHA | 0 / 0 | Sviluppo del sito e base dell’audit |
| `main` | `e4d856d` | `origin/main e4d856d`; `upstream/main e6ffba8` | 0 / 0 sul fork; 0 / 7 su upstream | Ramo predefinito del fork, base del template |
| `Tamplate-ready` | `4c911b7` | `origin/Tamplate-ready e4d856d` | 1 / 0 | Checkpoint storico locale |
| `codex/rc96` | `e36f18e` | Nessun omonimo; `origin/codex/working 7b9279e` | 0 / 1 rispetto a working | Worktree `wedding-rc96`, migrazione completata prima dell’ultimo fix |
| `codex/next-supported` | `3bd139d` | Nessun omonimo; `origin/codex/working 7b9279e` | 1 / 4 rispetto a working | Worktree `wedding-preview`, aggiornamento iniziale |
| Produzione Vercel | — | Deploy CLI `dpl_73dUD1s4AxzFpVvpT5NqvjvAyw5e` | — | Nessun branch Git collegato e nessuna SHA nei metadati |

`origin/main` precede `origin/codex/working` di 24 commit. La cronologia mostra il checkpoint 9.6 `bd25bff`, la migrazione in `c56992a` e `e36f18e`, poi il consolidamento di link HTTPS e grants dell’archivio in `7b9279e`. `4c911b7` è raggiungibile solo da `Tamplate-ready` fra i branch e i tag controllati dopo il fetch. Un confronto in memoria ha confermato la corrispondenza tra la chiave server del commit storico e quella del PC. Eventuali copie fuori dai riferimenti esaminati e riutilizzo cloud delle credenziali demo restano da accertare. [Guida di rilascio](RELEASE.md)

Il deploy attivo del 22 dicembre è READY, sorgente CLI. I log di build identificano **Next.js 16.5.3** e Yarn Classic **1.22.19**. Vercel registra Node **24.x**. Il manifest locale conserva `spiel-wedding@1.17.0`, versione ereditata dal template. La versione applicativa del deploy e la corrispondenza esatta con `7b9279e` rimangono indeterminate.

## C. Infrastruttura

**Vercel.** Progetto `wedding-rsvp`, piano Hobby, preset Next.js, `yarn install --frozen-lockfile` e `yarn build`. La lista espone cinque deploy READY, due Production e tre Preview, senza errori visibili nella lista. Gli URL dei tre Preview rispondono 302 verso Vercel Authentication. La protezione è configurata per tutti i deploy eccetto i domini personalizzati. Il repository non è collegato. `vercel.json` esclude esplicitamente `codex/working` dai deploy Git qualora in futuro venga collegato. Trigger esterni e webhook privati GitHub non verificati.

**Ambienti.** Tutte e quattro le variabili richieste sono presenti in Preview e Production. L’ambito Vercel Development è vuoto. `APP_ORIGIN` di Production coincide con il canonico e Preview usa un’origine HTTPS diversa. L’URL Supabase seleziona un progetto diverso per ambiente. Il file locale punta a loopback. La chiave privilegiata è letta da un modulo server-only. Nessun candidato service-role nei 14 script iniziali della home esaminati, controllo circoscritto alle risorse pubbliche osservate.

**Dominio.** `https://saraeroberto.it/` risponde 200. HTTPS con www e le due varianti HTTP rispondono 308 verso il canonico. Prova con percorso e query su www riuscita. TLS di entrambi gli host validato da curl. A dell’apice su Vercel e CNAME www verso Vercel. Nessun riferimento a host privati osservato nell’HTML/DOM della home di produzione. Caricati stili, script, font e due immagini delle mappe. Le richieste ai 14 script e ai sette asset CSS/font iniziali hanno avuto successo.

| Supabase | Regione e stato | PostgreSQL | Migrazioni | Backup gestiti |
|---|---|---|---|---|
| `wedding-rsvp-production` | Francoforte, `eu-central-1`, attivo e sano | 17.12 | 10/10 | WAL-G abilitato, zero backup elencati, PITR disabilitato |
| `wedding-rsvp-preview` | Irlanda, `eu-west-1`, attivo e sano | 17.12 | 10/10 | WAL-G abilitato, zero backup elencati, PITR disabilitato |
| Docker locale | Loopback, stack del PC distinto dai progetti cloud | 15 nel config | Tutte e dieci su nuova istanza isolata per i test | Nessuna prova di ripristino cloud svolta |

Il piano Supabase dei due progetti e l’esistenza di copie indipendenti non sono attestati dalle risposte disponibili. Lo storico remoto è stato letto da `supabase_migrations.schema_migrations` con `supabase db query --remote=<ref verificato> --read-only`. Le dieci versioni coincidono in entrambi gli ambienti, comprese `20261221000100`, `20261222000100` e `20261222000200`. Il controllo del catalogo conferma colonna booleana, proiezione nella RPC personale, grants mirati all’archivio, RLS sulle quattro tabelle private campionate e nessun SELECT anonimo su di esse. Le RPC RSVP personali sono riservate al service role. La RPC di gruppo obsoleta è preclusa ai tre ruoli campionati. Le RPC amministrative campionate sono invocabili da `authenticated` e dipendono dal controllo applicativo/SQL del ruolo. Production concede a `service_role` EXECUTE aggiuntivo su `manage_wedding` e `issue_guest_rsvp_token` rispetto a Preview. I conteggi per gli identificatori e i gruppi demo noti sono zero in entrambi gli ambienti. La query non attesta l’assenza di fixture di altra origine.

**Auth.** Signup pubblico disabilitato in entrambi i progetti, verificato con un confronto di configurazione in sola lettura. I rispettivi Site URL coincidono con `APP_ORIGIN`, ciascuno ha un solo redirect autorizzato verso `/admin/access` sulla propria origine. Il catalogo di entrambi conferma che `is_wedding_admin` legge `app_metadata` e che le due RPC amministrative campionate usano la guardia.

**Monitor.** La RPC `db_monitor` esiste su entrambi i database, con EXECUTE per `anon`. Il ruolo di lettura usato dall’interfaccia di gestione non aveva EXECUTE e il percorso HTTP della sonda resta da collaudare. Il workflow in `codex/working` richiede il branch predefinito e `DB_MONITOR_ENABLED=true`. Schedulazione prevista 05:17, 13:17 e 21:17 UTC. Il predefinito `main` non contiene il workflow e GitHub non presenta esecuzioni. Il monitor automatico previsto non risulta operativo. Mancano evidenze di configurazione di variabili, secret e notifiche. Supabase Free può sospendere i progetti a bassa attività su sette giorni. Una sonda periodica può contribuire all’attività. [Sospensione Supabase](https://supabase.com/docs/guides/platform/free-project-pausing) · [Pianificazione di GitHub Actions](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows#schedule)

## D. Collaudo funzionale e privacy

| Funzione | Esito | Ambiente | Evidenza |
|---|---|---|---|
| Homepage, menu, countdown, data e programma | Pass | Production e locale | Browser. In Production menu e programma azionati da tastiera. |
| Mappa Ispra, mappa tenuta e ingresso Via Milano | Pass | Production | Immagini renderizzate, indicatore Aperitivo selezionato, `/indicazioni` 307 verso la destinazione prevista. Avvio effettivo del navigatore su telefono da provare. |
| FAQ, contatti e asset | Pass con verifica editoriale aperta | Production | FAQ espansa con Invio, focus sulla voce, immagini e font serviti. Nessun link email o telefono nella home. |
| Responsive pubblico | Pass sui casi osservati | Production, viewport browser | 320, 360, 390, 430, 768, 1280 px. Larghezza del documento uguale alla larghezza utile, inclusa la scrollbar. Controlli principali misurati 44 px di altezza. Nessun errore o avviso console rilevato nelle interazioni osservate. Nessun dispositivo fisico utilizzato. |
| Accesso anonimo amministrativo | Pass | Production e locale | In Production `/guestList` e `/login` reindirizzano a `/admin`, che mostra il form. `/api/admin/guests` restituisce 401. In locale form renderizzato. |
| Invito assente, invalido e percorsi compatibili | Parziale | Production, locale e codice | `/invite` 307 verso home in Production. Link malformato neutralizzato in locale. Compatibilità `/rsvp/[token]`, accesso individuale, scadenza, revoca e segregazione verificati a livello di codice e test. Nessun invito cloud aperto. |
| Saluto, navigazione personale, HTTPS e link copiato | Parziale | Codice e test simulati | Il flusso HTTPS corrente usa `/invite/access#…` e il contesto personale è gestito sul client. I vecchi percorsi con token restano compatibili. Da provare invito valido, persistenza del link e anteprima di condivisione. |
| RSVP, alimentazione, delega, doppioni e scadenze | Pass tecnico, E2E aperto | SQL isolato e test simulati | Conferma/rifiuto, modifica, autorizzazioni, revisioni e note coperte dai test. Verificate le soglie 30 aprile e 2 maggio 2027 inclusi in Europe/Rome. Persistenza cross-browser e scrolling dopo salvataggio su mobile da provare. |
| Calendario | Pass tecnico, dispositivi da provare | Production e test simulati | ICS 200 con `text/calendar`, 2 giugno 14:00 UTC–22:00 UTC, ingresso Via Milano. Visibilità dell’azione dopo presenza personale e URL Google testati in locale. Importazione iOS, Android e desktop aperta. |
| Pernottamento, filtri e CSV a sei colonne | Pass tecnico, E2E aperto | Cloud cataloghi, SQL isolato e test simulati | Flag e RPC presenti. Dedica indipendente da referente e RSVP nei test. Import e filtro coperti. Esportazione operativa, ricarica e autorizzazioni da collaudare nel browser autenticato. |
| Login, logout, sessione di 8 ore e dashboard | Parziale | Production anonimo, codice e test simulati | Autorizzazione con `app_metadata.role`, orario Auth verificato dal server, cookie HttpOnly/SameSite=Lax/Secure su HTTPS nel codice. Contatori, ricerca, filtri, modifica, gruppi, copia, revoca e disattivazione esaminati in sorgente. Persistenza, rigenerazione, CSV completo e uso mobile richiedono un profilo sintetico via browser. |
| Preview | Pass infrastrutturale | Preview | Tre URL protetti da Vercel Authentication. Nessun collaudo funzionale autenticato in Preview. |

Le route riservate campionate hanno `private, no-store`, `no-referrer` e `noindex, nofollow, noarchive`. `robots.txt` esclude le aree private. La home osservata ha titolo e anteprima pubblici generici. I metadati delle pagine invito sono generici nel codice. Gli analytics del sito escludono gli indirizzi invito/RSVP. Verifica live di cookie autenticati, anteprime WhatsApp, analytics, log e trace con un link sintetico ancora aperta. I file env e i dump sono esclusi da Git e dall’upload Vercel. Nel tracciato corrente figura soltanto `.env.example`.

## E. Test e stack

| Verifica | Esito del 22 dicembre |
|---|---|
| `yarn.cmd build` | Pass. Compilazione Webpack e prerender completati. Avviso `metadataBase` locale, asset Open Graph di produzione verificato su HTTPS canonico. |
| `yarn.cmd tsc --noEmit` | Pass. |
| Script lint `eslint src` | 0 errori, 28 avvisi, principalmente React Hooks e regole Next sulle navigazioni. |
| Vitest mirato | 99/99, da 97/97. CSV 9, login 5, ospiti admin 11, token admin 4, RSVP API 23, origini 7, calendario 5, Attendance 26, GuestManagement 9. |
| Vitest completo | 100/112, 7 fallimenti effettivi e 5 casi dei gruppi bloccati nel setup. Sei file rossi. Timeout/asserzioni in FAQ, galleria, guest book, eventi, gruppi e placeholder immagine. Eseguito con configurazione loopback e valori fittizi, senza database applicativo. Il confronto con 100/110 documentati non dimostra che i dieci fallimenti storici siano risolti. |
| pgTAP `rsvp_security.test.sql` | 35/35. |
| `wedding4b.sql` e `overnight_stay.sql` | Entrambi pass, con rollback delle transazioni di test. Fixture minime inserite esclusivamente nell’istanza Docker dell’audit, partita da zero e scollegata dalla rete prima dei test. |

Il primo tentativo di build è stato bloccato dalla cache `.next` preesistente. Lo spostamento iniziale sotto `test-results` ha fatto includere tipi generati nel typecheck. La build e il typecheck finali sono passati dopo aver spostato le cache generate in un percorso escluso da TypeScript, con server fermo. Poi `yarn dev` è stato riavviato su porta 3000 e verificato in un browser.

Manifest, lockfile v1, `yarn why` e installato concordano per Next **16.5.3**, React/DOM **19.3.1**, Mantine **7.17.8**, Supabase JS **2.121.0** e SSR **0.12.7**. TypeScript **5.9.3**, ESLint **9.39.5**, Vitest **2.0.5**. Node locale **24.21.0**, npm **11.19.0**, Yarn **1.22.22**, Supabase CLI **3.5.0**. React/DOM soddisfano i peer di Next e Mantine, e Supabase SSR è allineato al client. Next usa App Router, Webpack e proxy, con lint flat config e test jsdom. Supabase JS richiede Node 22 o superiore. Vercel usa Node 24.x. Il manifest non fissa una versione Node/Yarn. La linea Next 16 è Active LTS. [Policy Next.js](https://nextjs.org/support-policy) · [Guida Next 16](https://nextjs.org/docs/app/guides/upgrading/version-16) · [Runtime Node su Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

`yarn audit --json` ha segnalato 11 occorrenze critiche, 109 alte, 107 moderate e 13 basse nella risoluzione complessiva. Le critiche individuate si concentrano nella catena locale di test/strumenti: Vite, Vitest, Tinypool, jsdom/form-data e cross-env/cross-spawn. I percorsi operativi verificati usano Next Webpack e non includono il server/API di test. Nessuna critica individuata per Next, React o Supabase dal controllo eseguito. L’analisi non ricostruisce l’intero bundle server del deploy CLI. PapaParse compare fra gli avvisi alti ed è usato nel percorso CSV amministrativo. Il manifest conserva anche dipendenze del template da riesaminare, fra cui strumenti Vite e componenti multimediali. [Avvisi Next](https://github.com/vercel/next.js/security/advisories) · [Avviso Vite](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) · [Avviso PapaParse](https://github.com/advisories/GHSA-2m3w-6mh6-8j3w)

## F. Attività della Fase 10

| Attività | Classificazione | Evidenza |
|---|---|---|
| Funzionalità Fase 9.6 | COMPLETATA E VERIFICATA | Checkpoint `bd25bff`, regressioni mirate e suite SQL dell’audit. Accettazione mobile operativa ancora aperta. |
| Congelamento candidata | PARZIALMENTE COMPLETATA | Checkpoint e worktree esistono. Nessun tag né release. |
| Next, React/DOM, Mantine e Supabase JS/SSR | COMPLETATA E VERIFICATA | Manifest/lock/installato concordi. Build locale e Next attivo verificati. Versioni transitive dell’intero artefatto CLI non attestate. |
| Runtime Node | COMPLETATA E VERIFICATA | Locale 24.21.0, runtime Vercel 24.x. |
| Variabili e separazione cloud | COMPLETATA E VERIFICATA | Quattro variabili nei due ambiti e mapping URL verso due database distinti. |
| Migrazioni in Preview e Production | COMPLETATA E VERIFICATA | Dieci versioni, cataloghi e grants campionati. |
| Preview e Production Vercel | COMPLETATA E VERIFICATA | Deploy READY, Preview protetta, Production HTTPS. Collaudo funzionale Preview aperto. |
| Dominio personalizzato | COMPLETATA E VERIFICATA | TLS, DNS e redirect controllati. |
| Runbook di backup e ripristino | NON VERIFICABILE | Nessun backup elencato e nessun ripristino dimostrato. |
| Monitor automatico | PARZIALMENTE COMPLETATA | Workflow e RPC esistono, pianificazione assente sul ramo predefinito. |
| Documentazione pre-pubblicazione | PARZIALMENTE COMPLETATA | I documenti precedenti precedevano il deploy, aggiornati localmente durante questo audit. |

## G. Problemi

- **P0.** Nessun problema P0 confermato dai controlli eseguiti.
- **P1.** Inviti e dashboard da collaudare con scritture, autenticazione, rigenerazione e revoca su fixture sintetiche. Controllare la riservatezza dei link storici nei log e chiarire il riutilizzo della chiave demo fuori dallo stack locale prima degli invii.
- **P1.** Nessun backup gestito elencato e ripristino con recupero degli inviti non dimostrato. Definire copertura di database, file e chiave server.
- **P1.** Deploy CLI senza SHA. Registrare sorgente e artefatto alla prossima release approvata. Valutare gli avvisi runtime pertinenti, incluso CSV, e separare gli avvisi dei tool di test dal runtime.
- **P2.** Monitor automatico non operativo e configurazione avvisi ignota. Definire come rilevare interruzioni durante il periodo RSVP.
- **P2.** La suite completa resta rossa. Persistono dipendenze e test del template, con fixture e aspettative da riesaminare. Lint con 28 avvisi. Sono da chiarire i grant ulteriori del service role rispetto a Preview.
- **P3.** Confermare il recapito per contatti da rendere pubblico, se previsto. Verificare su telefono reale tastiera, app calendario, clipboard, scorrimento e navigatore.

## H. Documentazione

- `README.md`, `00_PROJECT_OVERVIEW.md`, `05_ROADMAP_AND_STATUS.md` — pubblicazione, stack, risultati e stato della release.
- `01_FUNCTIONAL_REQUIREMENTS.md`, `02_TECHNICAL_ARCHITECTURE.md`, `03_TECHNICAL_DECISIONS.md`, `04_DESIGN_SYSTEM.md` — link individuali correnti, architettura, decisioni post-deploy e visibilità del modulo RSVP.
- `06_CODEX_WORKFLOW.md`, `LOCAL_DEVELOPMENT.md`, `local-admin-access.md`, `PREVIEW_SETUP.md`, `RELEASE.md` — separazione operativa, istruzioni locali, procedura per futuri aggiornamenti e limiti di verifica.
- `POST_DEPLOY_AUDIT.md` — evidenze, esiti e checklist. `wedding-content-and-assets.md` resta il riferimento editoriale.

## I. Repository finale

`git status -sb`, `git diff --stat` e `git diff --check` verificati dopo gli aggiornamenti. Il ramo resta `codex/working` sulla stessa SHA, allineato a `origin/codex/working`, con soli aggiornamenti Markdown locali e il report nuovo. Nessun commit, push, deploy, promozione, cambio DNS/cloud, modifica al database remoto o modifica applicativa. Il database Docker di prova è stato arrestato dopo il collaudo. Il server Next resta attivo su `http://127.0.0.1:3000/`. La modalità LAN resta disponibile tramite il relay privato dei launcher. L’audit ha verificato il rendering su loopback, senza avviare il relay.

## J. Prossimi passi e checklist prima degli invii

1. Rivedere i risultati, identificare un commit approvato e definire una registrazione univoca di commit e artefatto per il prossimo rilascio. Rivedere gli avvisi che riguardano il percorso CSV e i privilegi Production prima di eventuali modifiche.
2. In Preview espressamente abilitata ai test sintetici, preparare profili indipendenti, gruppo con referente, persona con pernottamento e non-admin. Collaudare link HTTPS e legacy, saluti, isolamento, scadenza e revoca, conferma/rifiuto/modifica, note, delega e ricarica. Provare due schede concorrenti e impedire duplicati.
3. Con gli stessi profili, provare login/logout, sessione di otto ore, diniego non-admin, contatori e filtri combinati, aggiunta/modifica, copia persistente, rigenerazione, disattivazione e andata/ritorno CSV. Su iPhone e Android verificare tastiera e scrolling dopo salvataggio, app calendario, navigatore e anteprima di condivisione.
4. Cercare esclusivamente un identificatore sintetico nei log, trace, analytics e anteprime dell’ambiente autorizzato. Registrare soltanto l’esito. Preparare e provare un ripristino isolato con archivio link, file e chiave server custodita separatamente. Stabilire copertura e destinatario delle notifiche del monitor.
5. Se il proprietario autorizza un successivo smoke test in Production, concordare una fixture sacrificabile separata dagli invitati reali. Verificare un ciclo autenticato, RSVP, ricarica e revoca, poi rimuovere la fixture secondo approvazione. Prima dell’invio effettivo ottenere l’accettazione del proprietario.
