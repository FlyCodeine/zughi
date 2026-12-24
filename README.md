# Giochi per la compagnia

**[Gioca](https://giochicompagnia.pages.dev)**

Siete insieme e volete giocare: il sito distribuisce i ruoli, tiene il tempo e conta i voti. Niente account.

**Giocabili adesso (16):** Killer, Lupi e contadini, Impostore, Infiltrato cieco, Luogo segreto, Il mimetico, Domanda sbagliata, Notte di scambi, Parole vietate, Bigliettini, La bomba, Non ho mai, Chi è più probabile che, Il gregge, Minoranza, Missioni segrete. Gli altri 40 sono descritti in [docs/SPECIFICA.md](docs/SPECIFICA.md).

## Come funziona

- **Un telefono a testa.** Chi apre il tavolo riceve una sigla di quattro lettere e un QR. Ogni tavolo è una Durable Object di Cloudflare: è l'unica autorità su sorteggi e scadenze e manda a ciascuno solo ciò che può sapere.
- **Un telefono per tutti.** Lo stesso motore gira nel browser, senza rete.

La specifica proponeva WebRTC con un doppio QR per ogni ospite. Qui si usa un piccolo server: si entra con una sola scansione, anche da reti diverse, e la partita non finisce se si chiude il telefono di chi conduce.

| Cartella | Contenuto |
|---|---|
| `src/core` | Motore, senza dipendenze da interfaccia o server. Un file per gioco in `games/` |
| `src/content` | Catalogo e mazzi. `mazzi.json` si rigenera dalla specifica, `extra.json` e `seconda.ts` sono scritti a mano |
| `src/ui` | Interfaccia React. `Play.tsx` disegna qualunque gioco a partire dai blocchi del motore |
| `worker` | Stanze e WebSocket |
| `pages` | Indirizzo pubblico: serve il sito e inoltra `/api` al Worker |

Per aggiungere un gioco: scrivere `src/core/games/gXX.ts` con `start`, `act`, `expire` e `view`, poi registrarlo in `games/index.ts`. L'interfaccia non va toccata se bastano i blocchi esistenti.

## Sviluppo

```bash
npm install
npm run dev      # http://localhost:8787
npm test         # partite simulate, segreti, casi della specifica
npm run e2e      # partite vere contro il server locale (serve npm run dev attivo)
node scripts/ospiti.mjs SIGLA 5   # ospiti finti a un tavolo
```

## Pubblicazione

```bash
npx wrangler login
npm run deploy
```

Rientra nel piano gratuito di Cloudflare Workers. I tavoli si cancellano dopo sei ore di inattività.
