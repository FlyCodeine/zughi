# Zughi

Giochi da fare con gli amici nella stessa stanza. Ognuno usa il proprio telefono: il sito dà i ruoli in segreto, tiene il tempo e conta i voti. Niente account e niente da installare.

**[Gioca su zughi.pages.dev](https://zughi.pages.dev)** · [Guarda il video](docs/media/zughi.mp4)

![Una partita all'Impostore vista da tre telefoni](docs/media/zughi.gif)

*Zughi* vuol dire «giochi» in veneto.

## I giochi

Quaranta sono giocabili adesso, da 3 a 99 persone. Dite in quanti siete e il sito mette in cima quelli che rendono meglio, spiega perché un altro è meno adatto e dice chiaramente quando siete troppo pochi.

Killer, Lupi e contadini, Impostore, Infiltrato cieco, Luogo segreto, Il mimetico, Domanda sbagliata, Notte di scambi, Parole vietate, Bigliettini, La bomba, Non ho mai, Chi è più probabile che, Il gregge, Minoranza, Missioni segrete, Sette diverse, Lingua inventata, Palio dei balordi, Telefono disegnato, "Chi, cosa, dove, quando", Battuta pronta, Carte cattive, Magliette orribili, Il colloquio, Falso artista, Sintonia, Dizionario bugiardo, Dadi bugiardi, Il tribunale, Da 1 a 100, Sabotatori, Due stanze, Parole in codice, Una parola sola, Due verità e una bugia, A occhio, Contagio, La talpa, Alibi incrociati.

Sotto ogni gioco c'è scritto a quale gioco si ispira. Zughi non è collegato ai loro editori.

Altri 25 sono già progettati in [docs/SPECIFICA.md](docs/SPECIFICA.md).

| Ogni gioco si capisce in tre mosse | Di notte il telefono fa da narratore |
|---|---|
| ![La spiegazione di Missioni segrete](docs/media/spiegazione.jpg) | ![La notte dei Lupi](docs/media/notte.jpg) |

## Scelte tecniche

**I segreti restano sul server.** Il telefono di un giocatore riceve solo ciò che quel giocatore può sapere. Il ruolo degli altri non arriva mai, quindi non si trova nemmeno con gli strumenti per sviluppatori. I test controllano le viste di ogni posto, fase per fase.

**Un solo motore, due modi di giocare.** Le regole sono TypeScript puro, senza dipendenze da rete o interfaccia. Lo stesso codice gira sul server quando c'è un telefono a testa e nel browser quando ce n'è uno solo per tutti.

**L'interfaccia non conosce le regole.** Ogni gioco descrive cosa mostrare con pochi blocchi (testo, scelta, voto, carta coperta). Un gioco nuovo di solito non richiede di toccare React.

**Un tavolo, una Durable Object.** Ogni tavolo è una Durable Object di Cloudflare con WebSocket: è l'unica a sorteggiare e a far scadere i tempi. Se cade la connessione si rientra al proprio posto. Se sparisce chi conduce, dopo 15 secondi il comando passa a un'altra persona.

**Una specifica smentita.** Il progetto iniziale prevedeva WebRTC con un doppio QR per ogni ospite. Un piccolo server fa entrare con una sola scansione, anche da reti diverse, e resta nel piano gratuito.

**Stack:** React, TypeScript, Vite, Cloudflare Workers, Durable Objects e Pages, Vitest.

## Com'è fatto

| Cartella | Contenuto |
|---|---|
| `src/core` | Motore e regole. Un file per gioco in `games/` |
| `src/content` | Catalogo, mazzi e spiegazioni dei giochi |
| `src/ui` | Interfaccia React. `Play.tsx` disegna qualunque gioco a partire dai blocchi del motore |
| `worker` | Stanze e WebSocket |
| `pages` | Indirizzo pubblico: serve il sito e inoltra `/api` al Worker |
| `tests` | Partite simulate e partite vere contro il server |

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

## Come è nato

Il motore del Palio dei balordi (`src/core/corsa`) deriva da [magical-athlete](https://github.com/pedestrian6/magical-athlete) di pedestrian6, licenza MIT inclusa nella cartella.

Idea, scelta dei giochi e direzione del prodotto sono mie. Il codice è stato scritto con [Claude Code](https://claude.com/claude-code) su mie indicazioni.
