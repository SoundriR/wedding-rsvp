# Roberto & Sara · Sito del matrimonio

Il sito del matrimonio del 2 giugno 2027 è online su [saraeroberto.it](https://saraeroberto.it/). Vercel serve Next.js 16.5.3 da un deploy CLI privo di riferimento Git. Il ramo di sviluppo è `codex/working`. Gli inviti reali attendono il collaudo operativo e l’approvazione del proprietario. [Audit del 22 dicembre 2026](docs/POST_DEPLOY_AUDIT.md).

Gli inviti personali possono includere il pernottamento in tenuta. La [guida locale](docs/LOCAL_DEVELOPMENT.md) descrive migrazione, CSV a sei colonne e verifica con due profili demo.

## Sviluppo su Windows

Usare Node 24, Yarn Classic 1.22.22 con `yarn.lock`, Docker Desktop e Supabase locale. Seguire la [guida locale](docs/LOCAL_DEVELOPMENT.md) per configurazione, avvio e test su telefono. Dalla radice, con ambiente configurato, avviare `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Start-Wedding.ps1`. La home è su http://127.0.0.1:3000/. Eseguire dev e build in sequenza sulla stessa cartella.

Per i percorsi e le regole del prodotto consultare i [requisiti](docs/01_FUNCTIONAL_REQUIREMENTS.md). Per le decisioni tecniche vedere il [registro](docs/03_TECHNICAL_DECISIONS.md). Il [piano di rilascio](docs/RELEASE.md) resta separato dal collaudo locale.

Progetto derivato da Spielberger Wedding Website, distribuito con [licenza MIT](LICENSE.md).
