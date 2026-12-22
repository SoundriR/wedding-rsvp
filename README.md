# Roberto & Sara — versione consolidata pre-pubblicazione

Candidata locale `v1.0.0-rc.1` per il matrimonio del 2 giugno 2027. [Stato delle verifiche e blocchi](docs/05_ROADMAP_AND_STATUS.md).

Gli inviti personali possono includere il pernottamento in tenuta. La [guida locale](docs/LOCAL_DEVELOPMENT.md) descrive migrazione, CSV a sei colonne e verifica con due profili demo.

## Sviluppo su Windows

Usare Yarn Classic 1.22.22 con `yarn.lock`, Docker Desktop e Supabase locale. Seguire la [guida locale](docs/LOCAL_DEVELOPMENT.md) per configurazione, avvio e test su telefono. Dalla radice, con ambiente configurato, avviare `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Start-Wedding.ps1`. La home è su http://127.0.0.1:3000/. Non eseguire dev e build insieme.

Per i percorsi e le regole del prodotto consultare i [requisiti](docs/01_FUNCTIONAL_REQUIREMENTS.md). Per le decisioni tecniche vedere il [registro](docs/03_TECHNICAL_DECISIONS.md). Il [piano di rilascio](docs/RELEASE.md) resta separato dal collaudo locale.

Progetto derivato da Spielberger Wedding Website, distribuito con [licenza MIT](LICENSE.md).
