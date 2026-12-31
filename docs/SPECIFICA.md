# Giochi per la compagnia

**Specifica di prodotto e sviluppo · revisione 2.0 · 24 dicembre 2026**  
56 giochi per 3–99 persone nello stesso luogo. Lingua iniziale italiana. Web mobile, solo frontend statico, ingresso senza account. Le durate sono stime per il tavolo ideale. I test su gruppi reali restano da fare.

**Versione da sviluppare.** React, Vite e TypeScript, distribuiti come file statici. Un solo telefono funziona in locale. Con più telefoni la partita vive nella scheda del browser dell’host e i partecipanti si collegano direttamente con WebRTC. Nessuna API applicativa, database, funzione Vercel o servizio esterno di segnalazione. Sono prioritari il [registro facoltativo di Impostore](#registro), i [risvegli privati di Lupus](#richiami) e una [prova di collegamento](#collegamento) prima di costruire gli altri giochi.

> **Limiti espliciti.** Il codice di quattro lettere è un’etichetta del tavolo. Per collegarsi si scambiano due QR per ospite sulla stessa rete locale compatibile. L’host deve restare aperto e visibile. Il massimo di 99 riguarda le regole del catalogo. Non è una misura di capacità di un telefono con 98 connessioni. Per grandi gruppi ci sono anche giochi collettivi con un telefono e tavoli indipendenti.

**Decisione di prodotto.** La prima schermata chiede quante persone giocano, quanti telefoni sono disponibili e quanto tempo avete. In tre tocchi si arriva a una rosa di giochi praticabili. La qualità decisiva è quanto presto si torna a guardare gli amici. In Killer il telefono può sparire dopo il sorteggio. In Lupus diventa il narratore privato, con un richiamo tattile quando tocca agire.

| Per lavorare su… | Apri |
|---|---|
| Scelta del gioco e priorità | [Catalogo dei giochi](#catalogo) · [Percorsi rapidi](#percorsi) |
| Lobby, regole comuni, voti, tavoli | [Contratto di gioco](#comuni) |
| Le 40 schede riviste | [01–12 Ruoli](#ruoli) · [13–22 Parole](#parole) · [23–29 Compagnia](#compagnia) · [30–32 Bluff](#bluff) · [33–40 Gruppi](#gruppi) |
| Le 16 proposte aggiunte | [41–56 Nuove schede](#nuove) |
| Giorno, notte e risvegli | [Lupus](#g02) · [Vibrazioni, iPhone e modalità discreta](#richiami) |
| Implementazione | [Architettura e dati](#architettura) · [Protocollo e stati](#protocollo) · [Interfaccia](#interfaccia) |
| Sviluppo e collaudo | [Ordine di consegna](#consegna) · [Casi di test](#test) · [Verifiche prima della pubblicazione](#pubblicazione) |
| Contenuti | [Specifiche editoriali](#contenuti) · [Mazzi di prova importabili](#mazzi) · [Riferimenti](#fonti) |

## Cosa cambia nella pratica

| Problema della prima stesura | Decisione di questa versione |
|---|---|
| Chi gestisce il tavolo potrebbe conoscere le carte | L’interfaccia nasconde i segreti al conduttore. La memoria del dispositivo host contiene lo stato completo e richiede fiducia. |
| Lo stesso nome basta per recuperare un ruolo | Il nome identifica il posto a schermo. Il rientro richiede un identificatore privato di sessione oltre al nuovo collegamento. |
| Parità ricorsive, persone assenti, obiettivi irraggiungibili | Ogni fase automatica ha una scadenza. I giochi a ripetizione hanno un limite o una condizione che riduce i partecipanti. |
| Alcune azioni rivelano il ruolo da lontano | Notte a finestre fisse, azioni di copertura, richiamo privato e opzione sincronizzata. |
| «Anonimo» può esporre tutti con tre persone o voto unanime | Risultati aggregati con soglie, possibilità di saltare e nessun elenco di chi ha risposto. |
| 99 persone e un solo schermo | Distinzione tra conduzione collettiva, telefono passato e tavoli paralleli. |
| I contenuti sembrano un lavoro successivo | Formati, quantità, controlli e un primo insieme di dati pronti da caricare sono parte della specifica. |

<a id="catalogo"></a>

## Catalogo

La terna è **minimo / ideale / massimo per tavolo**. Le durate senza unità sono minuti. **1T** indica un dispositivo condiviso per tavolo, **TT** un dispositivo per persona. **B** indica silenzio o poche parole, **M** conversazione, **A** voce alta o tifo. **1** indica la prima versione, **2** la seconda, **3** il completamento dei 40 giochi, **N** le nuove proposte da provare. Gli ID sono stabili anche se cambia il titolo.

| ID e gioco | Posti | Minuti | Telefoni | Spazio | Voce | Fase |
|---|---|---|---|---|---|---|
| [G01 Killer](#g01) | 5/10/20 | 5–15 | 1T/TT | cerchio | M | 1 |
| [G02 Lupi e contadini](#g02) | 6/12/24 | 20–60 | TT | seduti | M | 1 |
| [G03 Impostore](#g03) | 3/6/12 | 5–10 | 1T/TT | seduti | M | 1 |
| [G04 Infiltrato cieco](#g04) | 4/7/12 | 10–18 | 1T/TT | seduti | M | 2 |
| [G05 Luogo segreto](#g05) | 4/6/8 | 8–12 | 1T/TT | seduti | M | 2 |
| [G06 Il mimetico](#g06) | 3/6/8 | 4–6/manche | 1T/TT | seduti | M | 1 |
| [G07 Domanda sbagliata](#g07) | 4/6/10 | 4–7 | TT | seduti | M | 2 |
| [G08 Notte di scambi](#g08) | 3/6/10 | 8–12 | TT | seduti | M | 2 |
| [G09 Sabotatori](#g09) | 5/7/10 | 25–40 | TT | seduti | M | 3 |
| [G10 Due stanze](#g10) | 6/16/30 | 10–20 | TT | due zone | A | 3 |
| [G11 Il suggeritore](#g11) | 4/7/10 | 7–10 | 1T/TT | seduti | M | 3 |
| [G12 Falso artista](#g12) | 5/7/10 | 8–12 | 1T | tavolo | M | 3 |
| [G13 Parole vietate](#g13) | 4/8/16 | 15–40 | 1T | seduti | A | 2 |
| [G14 Chi sono?](#g14) | 3/5/12 | 10–20 | 1T/TT | seduti | M | 3 |
| [G15 Bigliettini](#g15) | 4/8/20 | 25–45 | 1T/TT | spazio mimo | A | 2 |
| [G16 Parole in codice](#g16) | 4/8/16 | 15–30 | TT | seduti | M | 3 |
| [G17 Una parola sola](#g17) | 3/6/8 | 15–25 | TT | seduti | B | 3 |
| [G18 Sintonia](#g18) | 4/8/16 | 15–30 | 1T/TT | seduti | M | 3 |
| [G19 Telefono disegnato](#g19) | 4/7/12 | 10–25 | TT | seduti | B | 3 |
| [G20 Dizionario bugiardo](#g20) | 4/6/10 | 15–25 | TT | seduti | B | 3 |
| [G21 Nomi, cose, città](#g21) | 3/6/20 | 15–25 | TT | seduti | B | 3 |
| [G22 La bomba](#g22) | 3/8/15 | 5–12 | 1T | cerchio | A | 1 |
| [G23 Non ho mai](#g23) | 3/8/99 | 10–20 | 1T/TT | seduti | M | 1 |
| [G24 Chi è più probabile che](#g24) | 4/8/99 | 10–20 | 1T/TT | seduti | M | 1 |
| [G25 Obbligo o verità](#g25) | 3/6/12 | 10–35 | 1T | variabile | M | 3 |
| [G26 Due verità e una bugia](#g26) | 3/6/10 | 10–25 | 1T/TT | seduti | M | 3 |
| [G27 Preferiresti](#g27) | 3/12/99 | 8–15 | 1T/TT | due lati | M | 3 |
| [G28 Il gregge](#g28) | 4/10/99 | 10–25 | TT | seduti | B | 2 |
| [G29 Lo psichiatra](#g29) | 6/10/20 | 10–15 | 1T | due zone | M | 3 |
| [G30 Dadi bugiardi](#g30) | 3/5/6 | 15–30 | TT | seduti | M | 3 |
| [G31 Telepatia](#g31) | 3/4/6 | 10–20 | TT | seduti | B | 3 |
| [G32 A occhio](#g32) | 3/8/99 | 10–18 | TT | seduti | B | 3 |
| [G33 Minoranza](#g33) | 5/20/99 | 5–10 | TT | seduti | M | 1 |
| [G34 Torneo con tifo](#g34) | 8/30/99 | 5–12 | 1T | spazio libero | A | 3 |
| [G35 Catena di assassini](#g35) | 5/20/99 | 1 h–7 gg | TT | diffuso | M | 3 |
| [G36 Missioni segrete](#g36) | 4/10/99 | 1–4 h | TT | diffuso | M | 2 |
| [G37 Anime gemelle](#g37) | 8/24/99 | 5–12 | TT | spazio libero | M | 3 |
| [G38 Contagio](#g38) | 10/25/99 | 20–28 | TT | spazio libero | M | 3 |
| [G39 Il tribunale](#g39) | 4/10/99 | 5–7/causa | 1T/TT | seduti | A | 3 |
| [G40 La talpa](#g40) | 5/7/10 | 10–16 | TT | seduti | M | 3 |
| [G41 La regia al buio](#g41) | 3/5/8 | 6–10 | TT | seduti | M | N |
| [G42 Secondo me](#g42) | 3/9/99 | 4–7 | TT | seduti | B | N |
| [G43 Cambio di posto](#g43) | 4/7/12 | 5–12 | 1T | cerchio | M | N |
| [G44 Radio a pezzi](#g44) | 3/6/9 | 6–12 | 1T/TT | due zone | M | N |
| [G45 Due registi](#g45) | 5/8/16 | 8–15 | TT | spazio mimo | A | N |
| [G46 All’asta le parole](#g46) | 4/8/16 | 10–18 | 1T/TT | seduti | A | N |
| [G47 Il tavolo in ordine](#g47) | 4/8/20 | 6–10 | TT | cerchio | M | N |
| [G48 Edizione straordinaria](#g48) | 4/8/16 | 8–15 | TT | seduti | M | N |
| [G49 Posta in transito](#g49) | 8/24/99 | 6–12 | TT | spazio libero | M | N |
| [G50 Il ponte](#g50) | 3/12/99 | 6–10 | TT | seduti | M | N |
| [G51 Contiamoci](#g51) | 3/8/30 | 3–8 | 1T | cerchio | B | N |
| [G52 Passaparola a staffetta](#g52) | 4/8/20 | 6–12 | 1T | seduti | A | N |
| [G53 Alibi incrociati](#g53) | 4/7/12 | 8–15 | TT | due zone | M | N |
| [G54 Cosa manca?](#g54) | 3/6/12 | 5–10 | 1T/TT | tavolo | B | N |
| [G55 Mercato dei simboli](#g55) | 4/8/24 | 8–15 | TT | spazio libero | M | N |
| [G56 Il segnale](#g56) | 6/18/99 | 5–10 | TT | cerchio | B | N |

<a id="percorsi"></a>

## Percorsi rapidi

| Situazione | Prima scelta | Altre partite compatibili |
|---|---|---|
| 3 amici, un telefono | [Impostore](#g03) | [La bomba](#g22), [Cosa manca?](#g54) |
| 4 persone, poco rumore | [Secondo me](#g42) | [Telepatia](#g31), [Telefono disegnato](#g19) |
| 5–8 a cena | [Killer](#g01) | [Domanda sbagliata](#g07), [La regia al buio](#g41) |
| 9–12 con mezz’ora o più | [Lupi e contadini](#g02) | [Bigliettini](#g15), [Sintonia](#g18) |
| 13–20, nessuna eliminazione lunga | [Il ponte](#g50) | [Il tavolo in ordine](#g47), [Nomi, cose, città](#g21) |
| 21–30, spazio per spostarsi | [Due stanze](#g10) | [Anime gemelle](#g37), [Contagio](#g38) |
| 31–99, tutti insieme | [Minoranza](#g33) | [Il segnale](#g56), [Posta in transito](#g49) |
| 31–99, un solo telefono | [Torneo con tifo](#g34) | [Preferiresti](#g27), [Il tribunale](#g39) |
| Serata lunga, gioco in sottofondo | [Missioni segrete](#g36) da 4 | [Catena di assassini](#g35) da 5 |

**Ordinamento in home.** Escludere configurazioni impossibili per numero, telefoni, ambiente e contenuti approvati. Visualizzare i motivi in “Tutti i giochi”. Prima i giochi che entrano nel tempo scelto al limite superiore stimato, poi quelli a tavolo unico, poi distanza dall’ideale medio per tavolo e infine ID. Per giochi a manche mostrare il tempo della sessione selezionata. Non sommare tempi di tavoli simultanei. Con “Pochi minuti” privilegiare una singola manche.

<a id="comuni"></a>

## Contratto di gioco

Le eccezioni esplicite delle schede prevalgono sulle regole comuni. Le varianti si scelgono in lobby e restano bloccate fino alla rivincita. Un turno è l’azione di una persona o squadra, una manche finisce con un esito parziale, una partita produce l’esito finale. Una serata può contenere più partite.

### Ingresso e conduzione

1. **1T locale.** Inserire soprannomi o creare posti numerati. Nei giochi collettivi a mano alzata basta il numero di persone. Sorteggio e progressione sul dispositivo, niente rete dopo il caricamento dei contenuti locali. Schermata neutra “Passa a Giulia”, rivelazione tenendo premuto, copertura a rilascio o perdita del focus, conferma separata “Ho capito”. Nessun pulsante Indietro per il turno precedente. Alternativa accessibile a due tocchi con copertura automatica dopo 8 s, ripetibile prima della conferma. In 1T la riservatezza dipende anche da chi tiene il dispositivo.
2. **TT.** Il creatore riceve una sigla di quattro lettere da `ABCDEFGHJKLMNPQRSTUVWXYZ` e un identificativo casuale lungo per la stanza. La sigla può coincidere con quella di un altro gruppo. Il link statico apre lo scanner. Per ciascun posto si completa il doppio QR o lo scambio manuale descritto in [Collegamento](#collegamento). Soprannomi da 1 a 20 grafemi, spazi compattati, normalizzazione Unicode NFKC e confronto senza distinzione di maiuscole. Nomi uguali respinti anche se il primo è offline. Si entra come giocatore o organizzatore esterno. Il conteggio esclude chi osserva. Limite di prodotto di 99 posti di gioco e 5 osservatori per stanza, organizzatore esterno incluso fra questi.
3. **Pronti.** L’host seleziona il gioco, mostra i tavoli e conferma l’assetto. I giocatori controllano il posto e, in Lupus, provano il richiamo. Il motore locale blocca la lista prima del sorteggio. Mescolare con Fisher–Yates e generatore casuale di sistema, senza correzioni basate sui ruoli passati. Ogni destinatario riceve solo il necessario, inclusi eventuali alleati previsti. Chi non ha poteri attraversa le medesime schermate.
4. **Distribuzione.** Tutti confermano. Dopo 90 s mostrare i posti mancanti al referente senza ruolo. Concedere una proroga di 60 s oppure riformare il tavolo e rifare il sorteggio. Mai avviare con carte non lette. Chi segnala una carta sconosciuta prima del primo indizio cambia il contenuto per tutto il tavolo e azzera le conferme. In 1T ripartire dal primo posto. Per evitare deduzioni rifare anche l’assegnazione segreta. Se il segreto è compromesso dopo l’inizio, annullare la manche senza punti e crearne una nuova.
5. **Fine.** Mostrare vincitori, motivo, punti del turno e totale. Rivelare i ruoli solo dove il gioco lo consente. Separare “Altra manche”, “Rivincita” e “Cambia gioco”. La rivincita conserva posti, preferenze e memoria delle carte viste, azzera i punteggi e sorteggia di nuovo. Nessuna classifica globale tra tavoli con difficoltà diverse.

### Tavoli e squadre

**Tavolo unico come scelta iniziale.** Se il gruppo rientra nei limiti, resta insieme. Dividere solo oltre il massimo o su richiesta esplicita “Tavoli piccoli”. Applicare questo algoritmo alla modalità scelta. In 1T ogni tavolo parallelo ha un telefono e una partita locale autonoma. Con un solo telefono mostrare l’alternativa a turno o un altro gioco. In TT creare una stanza indipendente per tavolo con un host diverso. Il primo dispositivo può mostrare la divisione consigliata dei nomi prima del collegamento. Non esiste un coordinatore centrale fra tavoli.

```js
function tavoli(n, min, ideale, max, piccoli = false) {
  if (![n,min,ideale,max].every(Number.isInteger) ||
      n < 3 || n > 99 || min < 3 || min > ideale || ideale > max || max > 99)
    return [];
  const lo = Math.ceil(n / max), hi = Math.floor(n / min);
  if (lo > hi) return [];
  let k = lo;
  if (piccoli || n > max) {
    for (let t = lo + 1; t <= hi; t++) {
      if (Math.abs(t * ideale - n) < Math.abs(k * ideale - n)) k = t;
    }
  }
  return Array.from({length: k}, (_, i) => Math.floor(n / k) + Number(i < n % k));
}
```

- Un pareggio fra due quantità di tavoli favorisce quella minore. Con 23 persone in G09 si ottengono 8, 8, 7. Con 99 in G03 si ottengono 3 tavoli da 7 e 13 da 6. Con 99 in G33 si resta tutti insieme. Se `[]`, disabilitare l’avvio e indicare la fascia utile.
- Mescolare gli iscritti, poi riempire secondo le capienze. Mostrare “Tavolo 2 · 7 persone · referente Anna”. Al tavolo, registrare l’ordine fisico quando conta la posizione. Per le squadre usare la stessa ripartizione bilanciata con quantità fissa. Nei turni a rotazione, stessa quantità di turni per squadra, con rotazione interna dei posti.
- Il referente iniziale è l’host o una persona delegata. Può dare il via, convalidare l’esito di azioni fisiche, sospendere e annullare, senza decidere voti privati. Il telefono host rimane il coordinatore tecnico. Un tavolo può rigiocare mentre altri terminano. Per rimescolare tutta la compagnia, riunire i presenti e calcolare nuovi tavoli tra partite, rifacendo gli abbinamenti che cambiano host.

### Voti, scadenze e casi limite

| Regola | Comportamento di base |
|---|---|
| Voto segreto | Elettori e candidati fissati all’apertura. Un voto confermato e definitivo per elettore. Vietato votarsi salvo eccezione. Tempo 30 s. Chi tace si astiene. Nessun risultato parziale. |
| Maggior numero di voti | Vince il massimo positivo. Con zero voti validi si passa direttamente all’esito “nessuna scelta”. Per le accuse ordinarie vale il ballottaggio sotto. |
| Ballottaggio | 30 s totali di difesa per i pari, quindi 20 s fra i soli pari. Rivotano gli stessi elettori, esclusa la possibilità di autovoto. Nuova parità o zero voti danno “nessuna scelta”. |
| Maggioranza assoluta | Servono `floor(aventiDiritto / 2) + 1` sì. Unanimità richiede tutti i sì. Assenze e astensioni non abbassano la soglia. |
| Voto in 1T | Al conto di tre si indica insieme. Il referente registra solo l’esito o i conteggi richiesti. Se serve un segreto personale si usa il passaggio coperto. Nessuna promessa di anonimato sul dispositivo condiviso. |
| Risposte libere | Se manca un tempo esplicito, 45 s. Alla scadenza, ultima bozza valida se la schermata avverte dell’invio automatico, altrimenti passo. Campo breve 80 grafemi, testo lungo 240, nessun HTML. |
| Turno singolo | Se manca un tempo esplicito, 30 s. Alla scadenza passa senza punti. Una scelta obbligatoria omessa va al primo sostituto previsto, in mancanza si sorteggia uniformemente fra azioni lecite pubbliche. Mai inventare una votazione o un uso di potere segreto. |
| Ordine e punti | Primo posto casuale, poi rotazione in senso orario. Saltare gli esclusi. Le parità di classifica finali sono vittorie condivise se la scheda non prevede uno spareggio. Ogni spareggio aggiuntivo si gioca una volta. |
| Tavolo fermo | Le fasi dal vivo prive di orologio finiscono con conferma esplicita. Ogni 10 minuti proporre al referente di continuare o chiudere. Quando due cicli consecutivi non ricevono alcun input umano, sospendere e offrire ripresa o annullamento. Esclusi giochi in sottofondo. |
| Pausa | Congelare i secondi residui e coprire i privati. Alla ripresa, conto di 3 s, stessa fase e scelte già ricevute. Vietata la pausa tattica nei giochi di precisione, che annullano la prova interrotta. |

### Persone che entrano, escono o perdono la connessione

- **Ospite disconnesso.** Se il canale si riprende, inviare la vista corrente. Se si chiude, ripetere l’abbinamento e presentare un token di rientro conservato nella stessa scheda, con conferma dell’host. Sostituire il vecchio collegamento e ruotare il token. In assenza del token si entra come osservatore fino alla partita successiva. Nessun recupero dal solo soprannome.
- **Dispositivo host.** Se passa in secondo piano, sospendere la partita e risincronizzare al ritorno. Se la pagina si chiude, viene ricaricata o perde lo stato, la partita finisce senza punteggio. Il dispositivo di un ospite non possiede tutte le carte e quindi non subentra automaticamente. Per proseguire con un nuovo host occorre una nuova stanza.
- **Assente per meno di 60 s.** Conservare il posto. Scadenze normali e azioni mancanti trattate come passo. G31 si sospende subito. Se manca il referente delegato ma l’host è attivo, dopo 15 s trasferire i comandi al connesso più anziano idoneo. In caso di parità, ordine di iscrizione e poi ID. Al rientro nessun ripristino automatico della carica.
- **Uscita confermata o assenza oltre 60 s.** Il referente può rimuovere il posto. Prima del via ricalcolare i tavoli. A partita iniziata, una scheda con regola di uscita specifica prevale. Nei giochi a identità nascoste senza regola specifica annullare la manche per qualsiasi uscita definitiva, senza rivelare il motivo o il ruolo. Negli altri rimuovere al confine di fase, mantenere i punti già chiusi e continuare se restano i requisiti. Sotto il minimo per abbandono, tornare in lobby. Le eliminazioni di gioco non sono abbandoni.
- **Ritardatari.** Sola vista pubblica minima fino alla partita successiva, eccetto G35–36. Un osservatore non riceve mai la vista degli eliminati. In 1T la perdita del dispositivo interrompe la partita. Di base ricaricare la pagina azzera i segreti locali, con avviso prima del ricaricamento volontario.
- **Consenso.** Livello iniziale “Per tutti”. I pacchetti “Ragazzi” e “18+” sono separati, mai promossi automaticamente. Il secondo resta disabilitato nella prima versione. Per abilitarlo in seguito servono verifica del flusso di accesso e consenso individuale senza mostrare chi rifiuta. In 1T, senza procedura approvata, solo pacchetti non adulti. “Passo” sempre gratuito nelle attività personali, anche in un duello. Nessun contatto richiesto, alcol, prova rischiosa, pubblicazione esterna o registrazione audio/video. Nessuna penalità per chi sceglie un’alternativa accessibile.

<a id="ruoli"></a>

## A. Ruoli segreti

<a id="g01"></a>

### G01 · Killer

**5–20 persone · ideale 10 · 5–15 min · 1T/TT**  
Scopri chi elimina con un occhiolino.

**Preparazione.** Una carta Killer, una Detective, una Complice, il resto Cittadini. Da 5 a 9 persone il detective ha un tentativo, da 10 ne ha due. Variante a 4 attivabile a parte, senza complice, con un tentativo. Nessuna conoscenza reciproca. Alla prima partita si può dichiarare il detective in pubblico prima della distribuzione degli altri ruoli.

**Al tavolo.** Seduti in cerchio, telefoni via. Il killer fa l’occhiolino. Un cittadino colpito aspetta circa 5 s, si dichiara fuori e tace. Se due cittadini pensano di essere il bersaglio, escono entrambi. Il complice non muore e può colpire solo dopo aver ricambiato il segno al killer. Il killer può riprovare. Un segno verso killer o complice attivo non ha effetto. Il detective è immune a entrambi. Vietati falsi segnali, suggerimenti di chi assiste e sguardo costantemente nascosto. Prima della partita concordare un segno alternativo accessibile. Se il complice colpisce prima dell’attivazione, annullare.

**Risoluzione.** Il detective interrompe il gioco, nomina un vivo, questi dichiara la carta. Killer scoperto, vincono i cittadini e il detective. Complice accusato, vince il killer con il complice. Cittadino accusato, esce e si consuma un tentativo. A zero tentativi o zero cittadini vivi, vincono i colpevoli. Vale la prima dichiarazione pubblica completa, una morte già dichiarata precede l’accusa. Dopo 15 minuti senza esito il detective fa un’ultima accusa entro 30 s o perde. Il referente controlla l’ora, nessuna notifica in partita.

**App e prova.** Registrare l’esito dichiarato al tavolo, facoltativamente le accuse in ordine, poi rivelare le carte. Nessun tracciamento degli occhiolini. Con 10 giocatori, un errore su un cittadino seguito dall’accusa corretta assegna la vittoria al villaggio se resta almeno un cittadino.

[Torna al catalogo](#catalogo)

<a id="g02"></a>

### G02 · Lupi e contadini

**6–24 persone · ideale 12 · 20–60 min · TT**  
Il villaggio vota di giorno, i lupi agiscono di notte.

**Lupus in fabula · narratore automatico · TT.** Ogni notte si guarda in basso e si tiene il telefono in mano. In modalità privata chi è chiamato apre il pannello di azione. All’alba tutti i vivi ricevono il segnale di risveglio. Il [contratto dei richiami](#richiami) fa parte di questa scheda.

| Posti | Lupi | Poteri del villaggio | Contadini |
|---|---:|---|---:|
| 6–7 | 1 | Veggente | n − 2 |
| 8–11 | 2 | Veggente, Guardia | n − 4 |
| 12–15 | 3 | Veggente, Guardia, Medium, Cacciatore | n − 7 |
| 16–19 | 4 | I quattro precedenti e Strega | n − 9 |
| 20–24 | 5 | I cinque precedenti e due Massoni | n − 12 |

Il preset può essere modificato prima del via. Richiedere almeno un lupo, meno lupi del resto del villaggio, almeno un contadino, zero o due massoni, massimo uno per ciascun altro potere. Mostrare l’elenco iniziale delle carte senza assegnatari. In questa versione i massoni e i lupi conoscono i rispettivi alleati dalla notte zero. Nessuna chat.

**Sequenza obbligatoria**

| Fase | Durata | Cosa avviene |
|---|---:|---|
| Notte 0 | 5 + 15 + 20 s | Si abbassano gli sguardi. Finestra di riconoscimento delle due fazioni informate, poi controllo del veggente. Nessuna morte. |
| Alba | 8 s | Nascondere i pannelli, segnalare il risveglio e mostrare solo i nomi dei morti, compreso l’eventuale colpo del cacciatore. |
| Giorno | 180 o 300 s | 180 fino a 11 posti iniziali, 300 da 12. Il referente può chiudere dopo 60 s se tutti i vivi confermano. |
| Rogo | 30 s + eventuale ballottaggio | Votano i vivi fra i vivi. Nessuna scelta significa nessun rogo. Il ruolo non si rivela. Risolvere il cacciatore, poi verificare la vittoria. |
| Tramonto | 5 s | Copertura, invito a tenere il telefono in mano. Inizializzare la fotografia dei vivi della notte. |
| Guardia | 15 s | Protegge un altro vivo dai lupi. Vietato ripetere il protetto della notte immediatamente precedente. |
| Lupi | 25 s | Ogni lupo vota un vivo esterno al branco. Vince la pluralità, sorteggio fra pari positivi. Nessun voto significa nessuna vittima. Nessun conteggio pubblico. |
| Strega | 20 s | Vede il bersaglio dei lupi, senza sapere chi è protetto. Può salvare quel bersaglio, anche sé stessa, oppure avvelenare un altro vivo, oppure passare. Una sola azione a notte, una carica per pozione in tutta la partita. |
| Veggente | 15 s | Sceglie un altro vivo. Riceve in privato “Lupo” o “Non lupo”. |
| Medium | 10 s | Riceve in privato la fazione dell’ultimo giocatore mandato al rogo in quel giorno, oppure “Nessun rogo”. Il colpo del cacciatore non conta. |
| Risoluzione | automatica | Applicare insieme gli effetti, poi l’eventuale finestra del cacciatore. Verificare l’esito prima del nuovo giorno. |

Una finestra di un ruolo assente **dal mazzo iniziale** si omette. Se una carta distribuita è ormai fuori gioco o senza poteri, la finestra resta della durata prevista. Nessun salto dopo una risposta rapida. Ogni telefono mostra lo stesso involucro “Notte · fase 2 di 5” con numero effettivo di finestre. I contadini vedono, dietro il pannello, una scelta di copertura “Chi sospetti?” scartata sul dispositivo. Il motore locale accetta una sola azione valida per finestra e giocatore. Alla scadenza, nessuna azione per chi non ha risposto.

**Ordine degli effetti e uscita**

1. Congelare i vivi al tramonto. Un veggente, una guardia o una strega colpiti agiscono ancora quella notte. Il responso del veggente resta leggibile in privato anche se muore, senza diritto di comunicarlo.
2. La protezione e il salvataggio bloccano solo il morso. Il salvataggio su bersaglio già protetto consuma comunque la carica. Il veleno ignora la guardia. Due cause sulla stessa persona producono una sola morte. Un turno di guardia senza scelta azzera il vincolo per la notte seguente.
3. Il cacciatore appena eliminato, al rogo o di notte, ha 20 s per scegliere un superstite o passare. Una sola attivazione, nessun altro morto può agire. Se il cacciatore era nel mazzo, riservare una finestra coperta di 20 s dopo ogni rogo con vittima e prima di ogni alba ordinaria, anche se non deve sparare. Senza bersagli l’effetto è nullo.
4. Zero superstiti dà pareggio. Zero lupi dà vittoria al villaggio. Lupi almeno quanti gli altri vivi dà vittoria ai lupi. Valutare solo dopo l’eventuale colpo. Se la partita finisce di notte, segnale collettivo e schermata finale al posto di un nuovo giorno. Dopo tre cicli completi consecutivi senza morti, ultimo rogo con ballottaggio. Se ancora nessuno esce, pareggio. Altrimenti verificare la vittoria e azzerare il contatore.
5. Gli eliminati restano muti. La vista completa dei ruoli è facoltativa, disabilitata di base per limitare fughe di informazioni. Se attiva, compare solo al termine della risoluzione e dietro copertura. Riepilogo finale per giorno, rogo, protezione, morso, pozioni, controlli, colpo e superstiti. Nessuna storia dei voti individuali.
6. Si continua con i lupi presenti. Se tutti i lupi vivi mancano per due intere finestre di caccia consecutive, annullare senza vincitore. La notte zero non conta. Un lupo connesso che si astiene interrompe il conteggio. Le rimozioni definitive durante una notte aspettano la fine della risoluzione e annullano la partita se ancora in corso.

**Prova di regressione.** Restano un lupo, un contadino e il cacciatore. Il morso uccide il cacciatore. La parità intermedia 1–1 non chiude nulla. Se il cacciatore abbatte il lupo vince il villaggio, se passa vincono i lupi.

[Torna al catalogo](#catalogo)

<a id="g03"></a>

### G03 · Impostore

**3–12 persone · ideale 6 · 5–10 min · 1T/TT**  
Una parola a testa per isolare chi conosce solo l’indizio.

**Preparazione.** Un impostore in 3–6, uno in 7–9 con opzione due, due in 10–12. Gli innocenti vedono la parola. L’impostore legge un indizio vago e il numero di impostori, mai i nomi. Variante con sola categoria o senza indizio. Escludere la variante “tutti impostori” dalle partite a punti. Il motore locale estrae il primo posto con peso 1 per impostore e 2 per innocente, poi sceglie il senso del giro al 50%. Mostrare posto e direzione dopo le conferme.

**Giro.** In lobby l’host decide se attivare [Registra gli indizi](#registro). Tre giri fino a 5 persone, due negli altri casi. Una parola a testa entro 20 s, pronunciata a voce. Vietati la soluzione, sue parti, derivati, traduzioni e indizi già detti. Correggere entro il tempo residuo, altrimenti passare. A registro spento il referente avanza il turno. Con il registro attivo inviare la parola fa avanzare il turno. Poi 120 s di discussione e voto ordinario.

**Esito.** Un innocente indicato o nessuna scelta fa vincere gli impostori. Con due, rivelare solo il ruolo del primo scoperto, escluderlo da discussione e voto, concedere altri 30 s e ripetere la votazione tra i superstiti. Solo l’ultimo impostore scoperto ha 20 s e un tentativo. Risposta esatta o sinonimo accettato dalla maggioranza assoluta degli innocenti dà vittoria agli impostori. In assenza di risposta vincono gli innocenti. In 1T il referente registra l’accusa e l’esito dopo il tentativo a voce. In TT bloccare il testo prima di mostrare la soluzione. Serie facoltativa di 5 manche, +3 a ogni impostore vincente o +1 a ogni innocente vincente.

**Prova.** In 3, 1–1–1 seguito da 1–1–1 chiude a favore dell’impostore. In 10, un primo colpevole identificato non sblocca ancora la parola.

<a id="registro"></a>

#### Registro degli indizi di Impostore

In lobby, sotto “Numero di impostori”, mostrare l’interruttore **Registra gli indizi** con la spiegazione “Scrivete una parola a turno. Durante la discussione vedrete chi ha detto cosa.” Valore iniziale `false`. Il referente lo imposta prima della distribuzione. Tutti vedono la scelta e non si cambia a manche iniziata. Il registro raccoglie soltanto gli indizi detti dai partecipanti. Mai aggiungere la parola assegnata o il suggerimento privato dell’impostore.

| Scelta | Durante il turno | Durante discussione e voto |
|---|---|---|
| Spento | Gioco a voce. “Prossimo” o scadenza | Nessun campo, elenco o testo raccolto |
| Attivo in TT | Solo chi è di turno scrive sul proprio telefono, pronuncia l’indizio e preme “Conferma” | Tutti i partecipanti al tavolo possono filtrare per persona o giro |
| Attivo in 1T | Il telefono mostra “Tocca a Marta”. Marta scrive e conferma, oppure un segretario trascrive per tutti con il nome del turno già fissato | Riepilogo comune, consultabile prima di indicare il sospetto |

**Esempio dopo il secondo giro di una partita in sei.** In modalità cronologica ogni riga riporta anche l’ordine effettivo. Il riepilogo per persona mostra quanto segue.

| Giocatore | Giro 1 | Giro 2 |
|---|---|---|
| Marta | Forno | Crosta |
| Luca | Sabato | Consegna |
| Anna | Tonda | Taglio |
| Nico | Cena | Passo |
| Giulia | Cartone | Trancio |
| Leo | Impasto | Lievito |

1. Dopo l’assegnazione impostare `turnId` nuovo per ogni posto e giro. In 1T il tempo inizia quando si preme “Sono pronto”, con avvio automatico dopo 10 s di passaggio. In TT parte all’apertura del turno. Usare 20 s di base, 35 s se è attiva la durata estesa per tutti. L’input è locale finché non viene confermato. Mostrare gli indizi già confermati anche a chi è in attesa, come quelli già pronunciati a voce.
2. Una parola di 1–32 punti di codice dopo normalizzazione, lettere Unicode ed eventuali apostrofi o trattini interni. Maiuscole, spazi esterni e apostrofi tipografici non rendono nuovo un indizio. Conservare gli accenti. Bloccare duplicati di tutta la manche, anche di un giro precedente. Un errore lascia inalterato il tempo. Niente suggerimenti automatici basati sulla soluzione. Per impedire verifiche della parola segreta tramite errori del campo, controllare soltanto forma e ripetizioni. Il gruppo arbitra derivati e traduzioni. Se la soluzione viene detta per errore, annullare la manche e cambiare carta senza punti.
3. Per esempio, all’invio di “Forno”, il dispositivo host desume l’autore dal canale o dal turno 1T, mai dal nome digitato. Conferma una sola voce e avanza nello stesso aggiornamento. Doppi tocchi o ritrasmissioni restituiscono l’esito originale senza righe aggiuntive. Una parola confermata resta immutabile. Alla scadenza, anche con una bozza non spedita, registrare `text:null` e visualizzare “Passo”. Un’indicazione di stato distingue un passo da una cella futura.
4. Dopo l’ultima parola aprire automaticamente il riepilogo. Durante discussione, accusa, ballottaggio e ultimo tentativo mostrare solo il registro pubblico in sola lettura. Non far comparire ruoli, tempi di digitazione, revisioni o bozze. Mostrare la soluzione solo dopo aver bloccato l’ultimo tentativo. In caso di rientro, ricostruire il registro e il turno attuale senza azzerare il tempo.
5. Con 3–5 giocatori devono risultare `3n` righe, altrimenti `2n`, includendo i passi. A fine riepilogo, rimescolamento, cambio carta o annullamento, cancellare registro e bozze da tutti i dispositivi. Nessun caricamento, esportazione automatica o salvataggio persistente.

**Funzione di riferimento.** L’identità, l’ID di comando e la fase sono verificati nello strato comune. Questa funzione pura inserisce una parola valida. Il chiamante avanza al turno seguente oppure alla discussione, e genera i passi alla scadenza separatamente.

```js
function registraIndizio(s, attore, messaggio, ora) {
  if (!s.recordClues || s.phase !== "CLUE") throw Error("DISABLED");
  if (s.turnId !== messaggio.turnId || attore !== s.speaker) throw Error("STALE_TURN");
  if (ora >= s.deadline) throw Error("EXPIRED");
  if (s.entries.some(e => e.turnId === s.turnId)) throw Error("ALREADY_SENT");
  if (typeof messaggio.text !== "string") throw Error("INVALID_CLUE");
  const parola = messaggio.text.normalize("NFKC").trim().replaceAll("’", "'");
  if (!/^\p{L}[\p{L}\p{M}]*(?:['-]\p{L}[\p{L}\p{M}]*)*$/u.test(parola) ||
      [...parola].length > 32) throw Error("INVALID_CLUE");
  const key = parola.toLocaleLowerCase("it-IT");
  if (s.entries.some(e => e.key === key)) throw Error("DUPLICATE_CLUE");
  const entry = {turnId:s.turnId, lap:s.lap, playerId:attore, text:parola, key};
  return {...s, entries:[...s.entries,entry]};
}
```

[Torna al catalogo](#catalogo)

<a id="g04"></a>

### G04 · Infiltrato cieco

**4–12 persone · ideale 7 · 10–18 min · 1T/TT**  
Due parole simili, nessuna certezza sul proprio ruolo.

**Mazzo.** In 4, un infiltrato e nessun uomo in bianco. In 5–6, 7–9 e 10–12 rispettivamente uno, due e tre infiltrati più un uomo in bianco. Gli altri sono civili. Una coppia di termini affini viene orientata a caso. Solo l’uomo in bianco sa di essere senza parola. Tutti gli altri vedono un termine senza etichetta.

**Ciclo.** Il primo oratore di ogni giro va estratto fra chi ha una parola. Una descrizione di massimo 15 s per vivo, poi 60 s di confronto e voto. Chi pronuncia il proprio termine esce immediatamente. Rivelare solo il ruolo dell’escluso. Dopo una votazione senza esito ripetere il giro. Alla seconda consecutiva senza esclusione chiudere in pareggio.

**Esito.** Appena esce l’uomo in bianco, prima di contare le fazioni, ha 20 s per indovinare il termine civile e vincere da solo. Il motore locale confronta la risposta con gli alias ammessi. Fallito il tentativo, resta escluso dalla vittoria. Senza avversari vivi vincono i civili. Con al massimo un civile e almeno un avversario vivo vincono gli infiltrati e l’eventuale uomo in bianco ancora vivo. In 1T verifica della parola a cura di un civile, senza pronunciarla se la partita continua. Esempio di coppia “Traghetto / Crociera”.

[Torna al catalogo](#catalogo)

<a id="g05"></a>

### G05 · Luogo segreto

**4–8 persone · ideale 6 · 8–12 min · 1T/TT**  
Fai domande senza rivelare dove ti trovi.

**Preparazione.** Una spia. Gli altri ricevono un luogo comune e un mestiere diverso coerente. Mostrare a tutti lo stesso elenco di luoghi senza evidenziare quello giusto. Durata netta 6 minuti in 4, altrimenti 8.

**Gioco.** Il primo interroga un altro. Chi risponde sceglie il prossimo, escluso chi gli ha appena parlato. Ogni giocatore può fermare il timer una volta per accusare un altro. Voto di 20 s, occorre l’unanimità di tutti meno l’accusato. Se manca anche un sì riprendere il tempo congelato. La spia può dichiarare un solo luogo prima che si apra un’accusa e mentre il timer corre. La prima richiesta valida acquisita blocca le altre. In 1T fermare il cronometro al richiamo a voce.

**Esito.** Dichiarazione giusta, innocente condannato o mancata identificazione fanno vincere la spia. Dichiarazione errata o spia condannata fanno vincere il gruppo. Alla scadenza, 60 s di discussione poi voto ordinario, senza nuove dichiarazioni. Dati minimi di lancio, 30 luoghi con 8 mestieri ciascuno.

[Torna al catalogo](#catalogo)

<a id="g06"></a>

### G06 · Il mimetico

**3–8 persone · ideale 6 · 4–6 min a manche · 1T/TT**  
Sedici parole in vista, una sola da proteggere.

**Alias iniziale “Camaleonte”.** Griglia pubblica 4×4 senza evidenziazioni. Un mimetico, tutti gli altri ricevono la stessa parola segreta estratta uniformemente fra le 16. In TT solo la propria vista coperta può indicare la casella. In 1T mostrare il termine durante il passaggio, poi fissare la griglia pubblica al centro.

**Manche.** 30 s di preparazione, un solo giro in ordine casuale di partenza con 10 s a testa, poi 120 s di discussione e voto ordinario. Sono ammessi indizi ripetuti. Vietati i termini scritti sulla griglia, loro derivati e traduzioni. Scoperto, il mimetico indica una sola casella entro 20 s. Se non risponde sbaglia.

**Punti.** Mancata scoperta, compresa la seconda parità, +2 al mimetico. Scoperto ma scelta giusta, +1 al mimetico. Scelta sbagliata, +2 a tutti gli altri. Primo traguardo a 5 punti o 10 manche, prevale il totale più alto. Disponibile la manche singola. Cambiare griglia dopo ogni manche finché il mazzo lo consente. Verificare che premendo “Indietro” in 1T non riappaia il termine.

[Torna al catalogo](#catalogo)

<a id="g07"></a>

### G07 · Domanda sbagliata

**4–10 persone · ideale 6 · 4–7 min · TT**  
Giustifica una risposta data alla domanda sbagliata.

**Setup.** Un impostore, secondo facoltativo da 8. Estrarre due domande con stessa unità e formato. Per esempio “Quanti minuti impieghi a prepararti?” e “Quanto dura la tua pausa pranzo in minuti?”. Assegnare la seconda a tutti gli impostori, senza etichette.

**Flusso.** Invio privato entro 60 s. Saltare chi lascia vuoto. Se manca un impostore o si scende sotto 4, azzerare e ripartire con i presenti e una coppia diversa, senza indicarne il motivo. Dopo due tentativi incompleti tornare in lobby. Mostrare per 8 s le risposte firmate, poi la domanda comune. Discussione di 120 s e voto. Il giocatore deve sapere prima dell’invio che sarà visibile il nome.

**Esito.** Con due impostori eseguire due accuse distinte senza rivelare la prima carta. Il primo indicato resta elettore, escluso solo dai bersagli. Vince il gruppo solo se individua tutti gli impostori, altrimenti vincono questi ultimi. Confessione esplicita accettata dal tavolo annulla la manche. Distruggere le risposte alla chiusura del risultato.

[Torna al catalogo](#catalogo)

<a id="g08"></a>

### G08 · Notte di scambi

**3–10 persone · ideale 6 · 8–12 min · TT**  
I ruoli cambiano di mano mentre dormite.

**Alias “Lupus lampo”.** Tre carte coperte al centro oltre alle carte personali. In 3 usare due Lupi, Veggente, Ladro, Piantagrane e Contadino. Aggiungere cumulativamente per i posti dal 4° al 10° Contadino, Insonne, Contadino, Servo, Contadino, Lupo, Contadino. Memorizzare separatamente identità iniziali e carte correnti.

**Una notte.** Finestre da 20 s per ogni tipo presente nel mazzo, anche se al centro. Richiami come in G02, secondo il ruolo iniziale. I lupi si vedono, un lupo solo guarda una carta centrale. Il servo vede i lupi. Il veggente vede un’altra persona o due carte centrali distinte. Il ladro può scambiare la propria carta con quella di un altro e vede l’acquisita. Il piantagrane può scambiare due carte altrui senza leggerle. L’insonne legge la propria carta finale. Azioni mancate equivalgono a passo. Nessuna nuova abilità dopo uno scambio.

**Voto e vittoria.** Risveglio, 5 minuti di discussione, unico voto. Se il massimo è inferiore a 2 non esce nessuno. Altrimenti escono tutti i pari al massimo. Contano le carte finali. Con lupi ai posti, ne basta uno eliminato per far vincere il villaggio, altrimenti vincono lupi e servo. Senza lupi ai posti vince il villaggio se non esce nessuno. Se ci sono eliminati vince solo il servo se presente ai posti e superstite, altrimenti nessun vincitore. Mostrare sequenza degli scambi soltanto alla fine.

[Torna al catalogo](#catalogo)

<a id="g09"></a>

### G09 · Sabotatori

**5–10 persone · ideale 7 · 25–40 min · TT**  
Vota la squadra e scopri se puoi fidarti.

**Preparazione.** Le spie si riconoscono. I restanti partecipanti appartengono alla resistenza. Il capo iniziale è casuale.

| Posti | Spie | Dimensioni delle cinque missioni |
|---|---:|---|
| 5 | 2 | 2, 3, 2, 3, 3 |
| 6 | 2 | 2, 3, 4, 3, 4 |
| 7 | 3 | 2, 3, 3, 4, 4 |
| 8–9 | 3 | 3, 4, 4, 5, 5 |
| 10 | 4 | 3, 4, 4, 5, 5 |

**Ciclo.** Il capo ha 60 s per proporre esattamente i nomi richiesti, potendo includere sé stesso. Tutti votano sì o no, poi si pubblicano i voti nominali. Serve maggioranza assoluta. Proposta mancante o respinta passa il comando a sinistra. Cinque rifiuti consecutivi nella stessa missione fanno vincere le spie. Una proposta approvata azzera il contatore.

**Missione.** Solo i selezionati inviano entro 20 s successo o sabotaggio. Il motore locale accetta sabotaggio esclusivamente dalle spie. Stessi due controlli per tutti, con disposizione casuale per posto e avviso privato per scelte vietate. Silenzio equivale a successo. Pubblicare solo il totale dei sabotaggi. Uno basta per fallire, salvo quarta missione da 7 in su, quando ne servono due. Passare il comando a sinistra anche dopo una missione svolta. Tre successi alla resistenza, tre fallimenti alle spie.

[Torna al catalogo](#catalogo)

<a id="g10"></a>

### G10 · Due stanze

**6–30 persone · ideale 16 · 10–20 min · TT**  
Scambia delegati per riunire o separare due figure chiave.

**Ruoli.** Dividere a metà fra rossi e blu. Un Bombarolo rosso e un Presidente blu. Con un posto dispari aggiungere uno Scommettitore neutrale che pronostica in privato la fazione vincente prima dell’ultimo scambio, altrimenti perde. Sorteggiare le due stanze fisiche in modo bilanciato, indipendentemente dai colori.

**Scambi.** Per 6–10 posti usare 3/2/1 minuti e 1/1/1 delegati per lato. Per 11–20 usare 4/3/2 minuti e 2/1/1 delegati. Per 21–30 usare 5/3/2 minuti e 3/2/1 delegati. A inizio partita ogni stanza elegge un capo in 30 s a pluralità, sorteggio fra pari o tra tutti se nessun voto. Una maggioranza assoluta locale può sostituirlo prima del blocco. Due giocatori della stessa stanza possono mostrarsi ruolo o colore su consenso reciproco dello stesso livello.

**Chiusura.** Il capo seleziona i delegati escludendo sé stesso. Bloccare le liste simultaneamente, completare i posti mancanti a sorte e concedere 30 s per spostarsi, poi conferma dei due capi. Se manca conferma, sospendere per riallineare le stanze. Dopo il terzo scambio verificare le posizioni. Le due figure nella stessa stanza fanno vincere i rossi, separate i blu. Uscita di una figura chiave annulla. Per le altre uscite ribilanciare le stanze al confine successivo se rimangono almeno 6 e abbastanza delegati, altrimenti annullare.

[Torna al catalogo](#catalogo)

<a id="g11"></a>

### G11 · Il suggeritore

**4–10 persone · ideale 7 · 7–10 min · 1T/TT**  
Qualcuno vi aiuta un po’ troppo a indovinare.

**Preparazione.** Sorteggiare un oracolo pubblico e un suggeritore nascosto. Entrambi vedono il termine, l’oracolo ignora il complice. Gli altri interrogano insieme al suggeritore.

**Flusso.** Cinque minuti di domande da sì, no o “Non so”. L’oracolo conferma la soluzione pronunciata, anche se arriva dal suggeritore. Nessuna soluzione entro il tempo fa perdere tutti. Se arriva, 120 s di discussione e voto ordinario. Vota anche l’oracolo, che non è candidabile. Individuazione corretta dà vittoria agli altri, qualsiasi altro esito al suggeritore. Riutilizzare il mazzo di G03 senza indizio. Se il termine viene cambiato ricominciare prima delle domande.

[Torna al catalogo](#catalogo)

<a id="g12"></a>

### G12 · Falso artista

**5–10 persone · ideale 7 · 8–12 min · 1T**  
Disegna un tratto senza svelare il soggetto.

**Preparazione.** Un solo falso artista conosce la categoria. Gli altri vedono anche il soggetto. Il dispositivo assegna un colore e un numero a ogni posto, visibili accanto al tratto anche se le iniziali coincidono.

**Disegno.** Due giri dal medesimo primo posto, 20 s a testa. Un solo tratto continuo, da pressione a rilascio. Se più corto dell’1% del lato minore del foglio consentire un altro tentativo nel tempo restante. Annullare un tocco interrotto dal sistema. Nessuna gomma su turni precedenti, niente lettere o numeri tracciati dai giocatori. Salvare coordinate normalizzate e autore, ridisegnare dopo rotazione.

**Finale.** 60 s per discutere, voto simultaneo a mano. Se individuato, il falso artista vince solo indovinando il soggetto entro 20 s. Se non individuato vince direttamente. Negli altri casi vincono gli artisti. Riutilizzare soggetti concreti di G03. Cancellare il foglio a fine partita.

[Torna al catalogo](#catalogo)

<a id="parole"></a>

## B. Parole, indizi e disegni

<a id="g13"></a>

### G13 · Parole vietate

**4–16 persone · ideale 8 · 15–40 min · 1T**  
Fai indovinare evitando cinque parole.

**Preparazione.** Due squadre in 4–11, tre in 12–15, quattro in 16. Ciascuna ha almeno due membri. Un suggeritore per volta e un controllore avversario. Ogni squadra riceve `2 × dimensione della squadra maggiore` turni, con rotazione interna. Variante breve con metà dei turni.

**Turno.** 60 s per carta dopo carta. Indovinata +1, parola vietata o violazione −1, massimo tre passi gratuiti per turno. Sono vietati anche gesti, suoni imitativi, rime, traduzioni e parti della soluzione. La carta aperta allo scadere vale solo se la risposta era già iniziata. Contestazione entro la carta successiva, timer sospeso, maggioranza dei presenti, in parità resta valido il punto contestato.

**Finale.** Maggior totale anche se negativo. In parità un turno per squadra in testa, poi eventuale vittoria condivisa. Mazzo obiettivo di 400 carte con cinque divieti diversi e controllo di radici duplicate. Mostrare chiaramente i passi rimasti.

[Torna al catalogo](#catalogo)

<a id="g14"></a>

### G14 · Chi sono?

**3–12 persone · ideale 5 · 10–20 min · 1T/TT**  
Interroga gli altri per scoprire la tua identità.

**TT classico.** Assegnare un personaggio diverso a ogni posto e inviarlo esclusivamente agli altri. Ognuno può aprire l’elenco altrui, così il proprio nome segreto non passa mai dal proprio dispositivo. A turno fare domande da sì/no. Con sì continuare, con no o dopo 45 s cambiare posto. Una soluzione errata conclude il turno. Chi indovina entra in classifica ed esce dalla rotazione. Dopo 10 giri un indizio, dopo 12 chiudere mostrando i restanti. Fermarsi al terzo classificato o quando tutti hanno concluso.

**1T veloce.** Telefono verso gli altri, 60 s a testa per indovinare più soggetti possibile, +1 per risposta corretta. Inclinazione facoltativa dopo calibrazione oppure due grandi pulsanti controllati da un compagno. Copertura al cambio persona. Due giri e classifica. Personaggio sconosciuto o intravisto, sostituzione gratuita. Con contenuti scritti dai presenti in TT, ognuno sceglie per il vicino di sinistra, con controllo duplicati.

[Torna al catalogo](#catalogo)

<a id="g15"></a>

### G15 · Bigliettini

**4–20 persone · ideale 8 · 25–45 min · 1T/TT**  
Gli stessi biglietti tornano con tre vincoli diversi.

**Preparazione.** Stessa divisione in squadre di G13, quattro da 16 in su. Puntare a 40 biglietti unici. Ognuno inserisce `floor(40/n)` biglietti e il mazzo di sistema completa il resto. In 1T passaggio coperto o intero mazzo automatico. Controllare i duplicati prima di accettare.

**Tre manche.** Una descrizione libera senza il termine, poi un indizio di una parola, infine solo mimo. Turni da 30 s a squadre alternate, un suggeritore a rotazione. In TT accede alla carta soltanto chi suggerisce. Ogni risposta giusta vale 1 ed esce dal mazzo fino alla manche seguente. Errore, carta in fondo. Passo ammesso solo dalla seconda manche. Allo scadere, rimettere la carta incompleta e cambiare squadra.

**Fine.** Appena si svuota il mazzo ripristinare le stesse carte mescolate e usare i secondi rimasti nello stesso turno, dopo aver mostrato il nuovo vincolo. Dopo un giro completo di squadre senza alcuna risposta valida, archiviare la carta più riproposta per quella manche senza punti. Il totale dopo il mimo decide. Variante breve, solo mimo.

[Torna al catalogo](#catalogo)

<a id="g16"></a>

### G16 · Parole in codice

**4–16 persone · ideale 8 · 15–30 min · TT**  
Collega più parole senza attivare la casella fatale.

**Mappa.** Due squadre e due capitani. Venticinque parole diverse in una griglia 5×5. Nove della squadra iniziale estratta, otto degli avversari, sette neutre e una fatale. Solo i capitani ricevono la chiave. Scegliere un portavoce a rotazione fra i compagni del capitano.

**Turno.** Il capitano ha 45 s per dare una parola e un numero da 1 al totale proprio residuo. Entro 90 s il portavoce conferma da una a numero + 1 caselle ancora coperte, una alla volta. Propria, continuare o fermarsi. Neutra o avversaria, chiudere il turno. Fatale, sconfitta. Se non viene scelta neppure una casella, il motore locale ne estrae una coperta e la risolve. Vietati termini della griglia, loro parti e traduzioni. In caso di violazione confermata dai due capitani il turno salta e gli avversari scoprono una loro casella a sorte. Disaccordo deciso dalla maggioranza dei non capitani.

**Fine.** Controllare dopo ogni scoperta anche l’ultima parola avversaria. Vince chi completa il proprio insieme. Dopo 20 turni vince la squadra con meno caselle proprie residue. Variante separata da 3 persone, capitano e due compagni, nove bersagli in cinque turni, fatale sempre attiva, altre caselle chiudono il turno. La variante non modifica il minimo della modalità standard.

[Torna al catalogo](#catalogo)

<a id="g17"></a>

### G17 · Una parola sola

**3–8 persone · ideale 6 · 15–25 min · TT**  
Aiuta chi indovina, evitando gli indizi degli altri.

**Cooperativo.** Preparare 13 termini diversi. Un indovino a rotazione, tutti gli altri ricevono il termine e hanno 35 s per un indizio di una parola. In tre, due indizi distinti per suggeritore. Eliminare tutte le occorrenze di ogni duplicato, anche quando si ripetono tre volte. Scartare anche soluzione e derivati.

**Controllo.** Uniformare maiuscole, spazi e punteggiatura. Per plurali, genere e refusi mostrare i casi dubbi soltanto ai suggeritori per 15 s. Cancellare il gruppo dubbio se la maggioranza assoluta concorda. Nomi degli autori nascosti. L’indovino ha 25 s e una sola risposta, anche se non resta alcun indizio.

**Punti.** Corretta +1. Passo o scadenza 0. Errore 0 e scarto del prossimo termine se esiste. Cambiare indovino dopo ogni tentativo, senza bruciare il turno di chi segue per una carta scartata. A mazzo esaurito, 0–6 “Da riprovare”, 7–10 “Buona intesa”, 11–13 “Intesa perfetta”.

[Torna al catalogo](#catalogo)

<a id="g18"></a>

### G18 · Sintonia

**4–16 persone · ideale 8 · 15–30 min · 1T/TT**  
Un indizio deve indicare un punto tra due estremi.

**Preparazione.** Due squadre. Alternare il sensitivo nella squadra attiva. Un asse con due estremi testuali e un bersaglio intero uniforme 0–100 mostrato solo al sensitivo. Esempio “Improvvisato / Pianificato” con indizio “Matrimonio”.

**Turno.** 30 s per l’indizio, niente numeri, percentuali o parole degli estremi. La squadra ha 60 s per bloccare il cursore. L’altra ha 15 s per scegliere sinistra o destra. In 1T coprire il valore prima di passare il dispositivo. Una fase attiva senza risposta o un indizio invalido chiude a 0 per tutti. La mancata scommessa lascia validi i punti della squadra attiva.

**Esito.** Distanza assoluta 0–3 vale 4, 4–8 vale 3, 9–13 vale 2, oltre vale 0. Avversari +1 se indovinano il lato e la squadra attiva non ha ottenuto 4. Controllare i 10 punti dopo lo stesso numero di turni per squadra, massimo 8 turni ciascuna. In parità un turno extra a testa. Variante cooperativa di 7 turni senza scommesse, massimo 28. Obiettivo editoriale di 120 scale.

[Torna al catalogo](#catalogo)

<a id="g19"></a>

### G19 · Telefono disegnato

**4–12 persone · ideale 7 · 10–25 min · TT**  
Alterna frasi e disegni fino alla rivelazione.

**Passaggi.** Fissare i posti da 0 a n−1. Creare n catene. Per `t = 0…min(n,8)−1` il posto `i` lavora sulla catena `(i+t) mod n`. Il primo testo è già un passaggio. Turni pari di testo da 45 s, dispari di disegno da 75 s. Ricevere solo l’ultimo contributo utile del tipo da interpretare. Salvare bozze temporanee, inviare alla scadenza.

**Assenze.** Un contributo vuoto resta segnato come saltato. Cercare a ritroso lo stesso tipo mancante. Se manca qualunque testo, usare uno spunto neutro comune al mazzo. Se manca qualunque disegno, saltare la descrizione e mantenere il testo precedente per il prossimo disegno. Congelare gli indici se qualcuno esce e trattare i suoi posti come vuoti, senza riassegnarli. Sotto tre attivi, chiudere mostrando le catene parziali.

**Galleria.** Il referente apre una catena alla volta, un passaggio per tocco. Chiunque può oscurare localmente un contenuto e segnalarlo al referente per nasconderlo al tavolo. Nessun vincitore. Voto facoltativo per disegno e catena preferiti, esclusi i propri contributi per il disegno e la propria catena iniziale. Il materiale viene eliminato alla chiusura.

[Torna al catalogo](#catalogo)

<a id="g20"></a>

### G20 · Dizionario bugiardo

**4–10 persone · ideale 6 · 15–25 min · TT**  
Fai passare per vera la tua definizione.

**Sei manche.** Una parola rara e una definizione originale verificata. Per 90 s ciascuno inventa una definizione o usa “La so” inviando comunque una spiegazione segreta. Questo evita punti gratuiti premendo il pulsante. Le risposte equivalenti alla soluzione ricevono +2 e vengono escluse prima del voto. Per una verifica umana usare un arbitro esterno. Senza arbitro, accettare subito solo corrispondenze con alias verificati e decidere i casi dubbi dopo il voto, senza rivelare in anticipo la soluzione.

**Voto.** Mescolare la soluzione e le invenzioni anonime. Uniformare maiuscole e punto finale. Chi ha dichiarato “La so” o è già stato premiato salta il voto. Vietato votare la propria. Se non ci sono alternative, saltare il voto e assegnare solo i punti di conoscenza. Un’eventuale equivalenza riconosciuta dopo il voto dalla maggioranza escluso l’autore vale come soluzione anche per chi l’ha votata.

**Punti.** +2 a chi trova il vero o lo conosce, massimo una volta per manche. +1 per voto ottenuto da una definizione falsa valida. Una dichiarazione di conoscenza errata resta fuori dalle alternative e vale 0. Dopo sei parole prevale il totale. Preparare 150 parole con fonti redazionali.

[Torna al catalogo](#catalogo)

<a id="g21"></a>

### G21 · Nomi, cose, città

**3–20 persone · ideale 6 · 15–25 min · TT**  
Riempi sei categorie prima dello stop.

**Cinque manche.** Sei categorie, una lettera diversa a ogni giro da `ABCDEFGILMNOPRSTUV`. 120 s. Validare il primo carattere dopo aver tolto gli articoli italiani isolati e le forme con apostrofo. “La Spezia” vale S. Primo foglio completo con sei campi validi abilita Stop. Nuova scadenza pari al minimo fra quella esistente e ora + 10 s. Stop successivi non prolungano.

**Revisione.** Entro 45 s segnalare voci dubbie. Oltre 10 persone mostrare raggruppamenti espandibili. Risolvere le contestazioni in parallelo in 30 s. La maggioranza assoluta escluso l’autore può invalidare la risposta, altrimenti resta valida. Accorpare alias confermati prima di contare le frequenze.

**Punti per categoria.** Zero se vuota o non valida. Unico rispondente valido 15. Con più rispondenti, termine unico 10, duplicato 5 a ciascuno. Esempio con “Milano, Milano, Modena, vuoto” assegna 5, 5, 10, 0. Sommare le cinque manche. Fra le categorie opzionali includere scuse per un ritardo e oggetti in auto.

[Torna al catalogo](#catalogo)

<a id="g22"></a>

### G22 · La bomba

**3–15 persone · ideale 8 · 5–12 min · 1T**  
Rispondi e passa il telefono prima dello scadere.

**1T locale.** Prima della partita provare il segnale di fine, sempre accompagnato da una schermata “Stop” e, quando disponibile, vibrazione. Niente conto alla rovescia visibile. Il dispositivo sceglie una categoria e una durata intera casuale inclusiva fra 15 e 60 s, minimo 20 oltre 8 partecipanti. Variante con sillaba obbligatoria. Il tempo è relativo a una scadenza, mai al numero di aggiornamenti della UI.

**Passaggio.** Dire una risposta nuova ammessa e passare il telefono in mano. Una ripetizione o un errore lo lascia a chi risponde. Se scade durante il passaggio, perde chi lo sta cedendo finché l’altro non lo ha preso. Il referente registra una sola perdita per esplosione. Se la pagina si nasconde o si blocca il telefono, annullare la bomba senza penalità e cambiare categoria. In caso di contestazione irrisolta ripetere.

**Fine.** Predefinita breve, 10 bombe senza eliminazioni, vince chi ha meno penalità. Variante lunga, tre vite a testa e ultimo superstite, durata superiore a quella del catalogo. Riparte chi ha appena perso o il successivo vivo. Vietato lanciare il telefono. Prova con 9 persone, durata minima di 20 s e doppio tocco su “Persa” che registra una sola penalità.

[Torna al catalogo](#catalogo)

<a id="compagnia"></a>

## C. Per conoscersi e ridere

<a id="g23"></a>

### G23 · Non ho mai

**3–99 persone · ideale 8 · 10–20 min · 1T/TT**  
Scopri quante esperienze avete in comune.

**20 frasi, variante breve 10.** In 1T lettura collettiva, dieci dita o cinque nella breve. Chi ha vissuto l’esperienza abbassa un dito fino a zero. Si può continuare a partecipare senza punti. Dopo l’ultima frase vince chi conserva più dita. Storie volontarie. In TT si può usare la stessa regola aperta oppure il conteggio riservato da 5 presenti in su, senza punteggio personale.

**Modalità aggregata.** Finestra fissa di 20 s con “Sì”, “No”, “Passo” e “Salta per tutti”. L’ultimo comando annulla la carta allo scadere, senza indicarne l’autore. Non mostrare progressi, identità, punti individuali o totale dei passi. Con meno di 5 risposte sì/no mostrare solo “Dati insufficienti”. Con meno di due risposte per una delle opzioni mostrare “Risultato riservato”, identico per entrambi gli estremi. Negli altri casi indicare il numero di sì fra le risposte valide. Non promettere anonimato assoluto, perché il gruppo può fare deduzioni.

**Controlli.** Eliminare i collegamenti alle risposte dopo l’aggregazione. Con tre carte consecutive saltate mostrare “Cambia categoria” oppure chiudere. In 1T il passo è libero ma non può essere tecnicamente anonimo. Esempi di test, 4 sì e 1 no restano riservati, 3 sì e 2 no producono “3 su 5”.

[Torna al catalogo](#catalogo)

<a id="g24"></a>

### G24 · Chi è più probabile che

**4–99 persone · ideale 8 · 10–20 min · 1T/TT**  
Eleggete il protagonista di scenari improbabili.

**Quindici frasi.** In 1T il referente legge e tutti indicano simultaneamente. In TT consentire anche l’autovoto, ricerca del nome oltre 15 posti, cinque candidature estratte oltre 30. Usare un sacchetto di nomi mescolati, esaurirlo prima di ricominciare e impedire doppioni nella stessa rosa. Dal quarto successo consecutivo potenziale sospendere per una frase chi ha già vinto le ultime tre, incluse le parità. Se non restano candidati, azzerare le serie.

**Esito.** 30 s per votare. Con voti validi, podio per conteggio con pari merito, nessun ballottaggio. Fino a 15 s complessivi di replica facoltativa. Nessun voto, nessun premio. A 15 carte terminare. Il più nominato è chi ha ottenuto più voti complessivi. “Mai nominato” si assegna solo a chi è comparso almeno una volta fra i candidati senza ricevere voti.

**Opzione TT.** +1 a chi ha scelto uno dei primi classificati della frase, calcolato prima di scartare i collegamenti individuali. Il miglior totale dà il titolo “Il veggente”. In 1T senza elenco nominativo restano solo conteggio a vista e replica. Escludere frasi su finanze, corpi, salute o famiglia. Consentire il salto di una frase sgradita e la rinuncia alle candidature.

[Torna al catalogo](#catalogo)

<a id="g25"></a>

### G25 · Obbligo o verità

**3–12 persone · ideale 6 · 10–35 min · 1T**  
Scegli una domanda o una prova, con diritto di passare.

**Due giri completi.** Prima scegliere ambiente e livello. Estrarre senza ripetizioni finché hanno giocato tutti. La persona sceglie obbligo o verità, legge la carta, ha 60 s per completarla e può passare senza motivare. La seconda verità consecutiva può cambiare il suggerimento iniziale, senza obbligare a una prova. Le carte con un secondo volontario richiedono due consensi e un’alternativa individuale.

**Esito.** Il gruppo registra completata o passata. Verità +1, obbligo +2, passo 0. Mostrare il totale solo se si è scelto di gareggiare. Filtri obbligatori per casa, esterno e locale. Nessuna pubblicazione, telefono altrui, contatto fisico, estraneo coinvolto o attività rischiosa. Obiettivo per ogni pacchetto abilitato di 150 domande e 150 prove. Esempio “Presenta una forchetta come se fosse un’invenzione rivoluzionaria”.

[Torna al catalogo](#catalogo)

<a id="g26"></a>

### G26 · Due verità e una bugia

**3–10 persone · ideale 6 · 10–25 min · 1T/TT**  
Interroga chi racconta tre storie e individua la falsa.

**Preparazione.** Tre frasi per persona, una sicuramente falsa indicata in privato. In TT 3 minuti in parallelo. In 1T preparazione mentale collettiva, poi l’autore di turno legge in privato un ordine casuale di esposizione delle tre frasi e segna l’indice falso. In entrambe le modalità conservare l’associazione fra ordine mostrato e verità. Passare l’intero turno è consentito.

**Giro.** L’autore racconta, gli altri fanno fino a tre domande totali entro 60 s. Poi tutti tranne l’autore votano la frase falsa. In 1T alzare da uno a tre dita contemporaneamente e registrare i nomi di chi ha risposto correttamente e di chi ha sbagliato. +1 a ciascun voto giusto, +1 all’autore per ogni voto sbagliato. Nessun punto per le astensioni. Chi conosce la storia non la anticipa. Finire dopo un giro di autori e distruggere i testi.

[Torna al catalogo](#catalogo)

<a id="g27"></a>

### G27 · Preferiresti

**3–99 persone · ideale 12 · 8–15 min · 1T/TT**  
Convincete il fronte opposto a cambiare idea.

**Dieci dilemmi.** Scelta A/B in 15 s, con spostamento tra due lati, mano alzata o voto sul telefono. Una persona per campo ha 20 s per persuadere. Se sono tutti d’accordo, scegliere un volontario che interpreti l’altro campo. Poi 10 s per la scelta definitiva. La rinuncia è un’astensione e non una terza opzione.

**Esito.** In TT +1 al campo che acquisisce un voto da chi aveva espresso la scelta opposta. Contare i passaggi in entrambe le direzioni, non solo il saldo. In 1T contare a vista chi cambia lato. Totali dopo dieci dilemmi, oppure modalità libera senza punti. Il sito tiene soltanto gli aggregati dopo ogni carta. Obiettivo 200 dilemmi, rivedere quelli sistematicamente sbilanciati. Per la prova si possono riusare i binomi di G33.

[Torna al catalogo](#catalogo)

<a id="g28"></a>

### G28 · Il gregge

**4–99 persone · ideale 10 · 10–25 min · TT**  
Prevedi la risposta più comune e schiva la pecora nera.

**Flusso.** 30 s per scrivere una risposta breve. Raggruppare dopo normalizzazione. Il referente ha 25 s per accettare o respingere fusioni proposte senza vedere i nomi. A scadenza restano solo i gruppi confermati. Nessun voto sulle risposte. Oltre 20 persone mostrare le cinque risposte più comuni e la collocazione privata della propria.

**Punti.** Il gruppo più numeroso, se unico, riceve +1 per membro. Con due gruppi al primo posto nessun punto. Se esiste esattamente un gruppo di una sola persona e almeno un gruppo plurimo, trasferire a quella persona la pecora nera. Altrimenti lasciarla dov’è. Le risposte vuote sono assenze. Con meno di tre risposte valide annullare la manche e passare alla prossima.

**Fine.** Vince chi è primo da solo fra gli idonei con almeno 8 punti e senza pecora. Al limite di 15 domande prevalgono gli idonei in testa, anche a pari merito. Variante “Lupo solitario”, +1 solo alle risposte uniche e nessuna pecora. Esempio con gruppi 3/2/1, tre punti distribuiti e una pecora trasferita.

[Torna al catalogo](#catalogo)

<a id="g29"></a>

### G29 · Lo psichiatra

**6–20 persone · ideale 10 · 10–15 min · 1T**  
Ricostruisci la regola seguita da chi risponde.

**Preparazione.** Titolo alternativo “La regola nascosta”. Un investigatore fino a 12 posti, due oltre 12. Sceglierli fra i volontari e farli allontanare. Gli altri ricevono una regola comune e un esempio. Scegliere difficoltà e posti fissi. Esempi “Inizia ogni risposta con un giorno della settimana”, “Rispondi come il vicino alla sinistra attuale”, “Rispondi alla domanda precedente”. Nell’ultimo caso la prima risposta è libera.

**Indagine.** 10 minuti e tre ipotesi complessive. Domande facoltative e personali solo con consenso. A una violazione riconosciuta si scambiano i posti, o i numeri del posto da seduti. Ricalcolare il vicino. Dopo 5 minuti sbloccare un indizio. Il gruppo convalida una formulazione equivalente. Vince chi indaga se scopre la regola entro i limiti, altrimenti vince il gruppo. Mostrare nel mazzo anche il criterio per accettare l’ipotesi.

[Torna al catalogo](#catalogo)

<a id="bluff"></a>

## D. Bluff e intuito

<a id="g30"></a>

### G30 · Dadi bugiardi

**3–6 persone · ideale 5 · 15–30 min · TT**  
Rilancia o contesta una stima sui dadi nascosti.

**Mano.** Cinque dadi a sei facce per posto, tre nella variante breve. Rilanciare tutti i dadi rimasti all’inizio di ogni mano. Ogni telefono vede i propri e il totale in gioco. Gli 1 sono jolly. Una dichiarazione `(q,f)` richiede `1 ≤ q ≤ dadiTotali` e `2 ≤ f ≤ 6`. Vale se almeno q dadi mostrano la faccia 1 oppure la faccia f.

**Turni.** Si può aumentare la quantità con qualsiasi faccia lecita oppure, a quantità invariata, alzare la faccia. “Dubito” disponibile dalla seconda azione. Alla dichiarazione massima resta solo il dubbio. Alla scadenza iniziale dichiarare un 2, alle successive dubitare. Mostrare i dadi, contare e togliere un dado a chi ha dubitato se l’offerta era vera, al dichiarante se falsa.

**Fine.** Inizia la nuova mano chi perde il dado o il successivo vivo. A zero si osserva. Vince l’ultimo rimasto. Esempio con 1, 1, 4, 6, 2 la dichiarazione “tre 4” è vera. Il motore locale rifiuta “quattro 1”.

[Torna al catalogo](#catalogo)

<a id="g31"></a>

### G31 · Telepatia

**3–6 persone · ideale 4 · 10–20 min · TT**  
Giocate i numeri in ordine senza comunicare.

**Cooperativo.** Distribuire senza reinserimento numeri da 1 a 100, tanti per persona quanto il livello. In 3, 4, 5, 6 usare rispettivamente 3/4/4/4 vite e 10/8/6/5 livelli. Al livello successivo creare un mazzo completo nuovo. Tutti confermano prima di partire. Vietati parole, gesti e segnali concordati.

**Ordine.** Un tocco impegna il numero minimo della propria mano alla ricezione. Al primo tocco aprire una finestra di 300 ms sul dispositivo host. Accettare al massimo un tocco per giocatore nella finestra semiaperta e ordinare per valore le carte così impegnate. Per ogni carta giocata eliminare dalle altre mani tutti i numeri inferiori ancora non impegnati. Se se ne scarta almeno uno, perdere una sola vita per quella giocata. Nessuna tolleranza retroattiva. Esempio, 41 a 0 ms e 38 a 220 ms escono 38, 41. Se il 38 arriva a 310 ms è già stato scartato e il suo comando riferito al 38 viene respinto.

**Aiuto e fine.** Un aiuto iniziale più uno ogni tre livelli superati. Fuori da una finestra, sospendere le giocate durante una richiesta unanime di 10 s. Se tutti accettano, scoprire e scartare il minimo di ogni mano non vuota, spendendo un aiuto. Altrimenti riprendere senza consumo. Disconnessione, sospensione immediata e conservazione della finestra con tempo residuo. Se manca ancora qualcuno dopo 60 s annullare il livello e tornare in lobby. Zero vite prevale sul completamento. Mani vuote con vite residue fanno avanzare o vincere.

[Torna al catalogo](#catalogo)

<a id="g32"></a>

### G32 · A occhio

**3–99 persone · ideale 8 · 10–18 min · TT**  
Stima una quantità e punta sulla proposta più vicina.

**Otto stime.** Mostrare domanda, unità, intervallo ammesso e precisione. Accettare virgola o punto decimale, convertire in interi scalati. In 30 s raccogliere un numero per giocatore. Escludere campi vuoti e valori non finiti. Nessuna ricerca esterna. Ordinare i valori distinti senza autori.

**Scommessa.** Fino a 10 posti, 20 s per scegliere un valore anche proprio. Da 11 a 30 distribuire in ordine i valori distinti in massimo cinque fasce di dimensioni simili, senza spezzare duplicati. Mostrare estremi inclusi. Sopra 30 saltare la scommessa. Nessun valore valido annulla la domanda e la sostituisce fino a due volte, poi termina senza punti per quel turno.

**Esito.** +2 a tutti gli autori alla minima distanza assoluta e +1 a chi ha puntato su uno dei valori migliori o una fascia che lo contiene. Mostrare valore esatto, fonte, ambito e data. Esempio, valore 50 e stime 48, 48, 52 premiano tutti e tre. Richiedere 200 domande verificate prima del lancio del mazzo completo. Dati del gruppo solo su base volontaria, con aggregazione locale se possibile.

[Torna al catalogo](#catalogo)

<a id="gruppi"></a>

## E. Grandi gruppi e giochi da sperimentare

<a id="g33"></a>

### G33 · Minoranza

**5–99 persone · ideale 20 · 5–10 min · TT**  
Sopravvive il gruppo più piccolo.

**Ciclo.** 45 s per discutere un dilemma e 10 s di voto A/B segreto dei soli superstiti. Nessuna modifica dopo la conferma. Risolvere nell’ordine seguente, senza pubblicare i nomi di chi ha votato A o B.

1. Nessun voto, annullare la votazione e contare uno stallo. Altrimenti togliere chi non ha risposto. Se restano uno o due giocatori validi, vincono subito.
2. Due gruppi non vuoti di dimensioni diverse, conservare solo il minore. Azzerare gli stalli. Parità o unanimità, mantenere tutti i votanti e contare uno stallo. Mai considerare minoranza un insieme vuoto.
3. Gli esclusi scelgono in 10 s il prossimo dilemma fra tre proposte. A parità o senza esclusi sorteggiare fra i massimi o fra tutte se non ci sono voti. Cambiare sempre domanda. Gli esclusi non rientrano.
4. Al terzo stallo consecutivo accoppiare a sorte i superstiti per un turno di sasso-carta-forbice simultaneo da 10 s. Un dispari avanza, chi tace perde contro chi gioca. Parità o doppia assenza, una ripetizione poi sorteggio fra i due. I vincitori tornano ai dilemmi con stalli azzerati, salvo che siano già uno o due.

**Prova.** In 99 la sequenza massima dei superstiti dopo soli voti decisivi è 99 → 49 → 24 → 11 → 5 → 2. Sono cinque voti decisivi, non cinque turni garantiti. In 5 con 2 A, 2 B e un assente restano quattro persone. Non usare il ballottaggio delle accuse.

[Torna al catalogo](#catalogo)

<a id="g34"></a>

### G34 · Torneo con tifo

**8–99 persone · ideale 30 · 5–12 min · 1T**  
Ogni sconfitto diventa tifoso del vincitore.

**Conduzione.** Anche senza telefono. Iscrivere i nomi o indicare il numero di persone. Creare un tabellone casuale a eliminazione. Ogni coppia gioca sasso-carta-forbice a una vittoria sullo stesso conto alla rovescia. Lo sconfitto e tutta la sua tifoseria seguono il vincitore. In numero dispari sorteggiare chi passa direttamente, evitando due passaggi gratuiti consecutivi quando possibile.

**Finale.** Due vittorie per il titolo. Ripetere i pareggi, dopo cinque pari consecutivi risolvere a sorte. Un gesto in ritardo obbliga a ripetere, al secondo richiamo nella sfida si perde. In 1T il referente avanza per turni e registra il campione, può anche limitarsi a dare il via. Variante silenziosa con tifo gestuale. Per 99 posti evitare l’inserimento manuale di 98 risultati usando la modalità solo conduzione.

[Torna al catalogo](#catalogo)

<a id="g35"></a>

### G35 · Catena di assassini

**5–99 persone · ideale 20 · 1 h–7 gg · TT**  
Completa una missione ed eredita un nuovo bersaglio.

**Preparazione.** Durata di riferimento da 1 ora a 7 giorni. Nel frontend statico in tempo reale è supportata solo la sessione con host aperto e rete disponibile. Il formato di più giorni resta una variante manuale da condurre fuori dall’app. Mescolare i posti una volta e collegare ciascuno al successivo, ultimo al primo. Salvare per ogni vivo bersaglio e incarico. Evitare ricerche di posizione, contatti, pedinamenti, inseguimenti, armi o imitazioni. Zone escluse, servizi, camere, lavoro, lezione, spostamenti alla guida. Esempio “Fatti consigliare un film dal tuo bersaglio”.

**Risoluzione.** Il cacciatore registra una richiesta legata alla versione della propria assegnazione. La vittima conferma o contesta entro 5 minuti, altrimenti richiesta scaduta. Se contestata decide un arbitro estraneo alla coppia entro altri 5 minuti. Nel dubbio annullare. In un solo aggiornamento indivisibile dello stato riconfermare che entrambi siano vivi e collegati, aggiungere un punto, eliminare la vittima e collegare il cacciatore al successore con incarico nuovo. Annullare le richieste divenute incoerenti. Negli ultimi due vince la prima conferma valida, senza creare un auto-bersaglio.

**Eccezioni.** Un cambio gratuito per incarico. Prima della prima eliminazione inserire un ritardatario su un arco a sorte. Chi si ritira viene saltato e non partecipa alla classifica. Se non avvengono eliminazioni l’host può semplificare le prove per tutti. A tempo scaduto annullare le richieste aperte. Vince l’ultimo vivo, altrimenti il maggior numero di eliminazioni fra i partecipanti non ritirati, con precedenza ai vivi in parità.

[Torna al catalogo](#catalogo)

<a id="g36"></a>

### G36 · Missioni segrete

**4–99 persone · ideale 10 · 1–4 h · TT**  
Svolgi tre incarichi sotto gli occhi degli altri.

**Tre incarichi a testa.** L’host deve restare attivo. Gli altri possono tenere il telefono in tasca e ricollegarsi alle verifiche. La perdita di rete da sola non equivale a un ritiro in G35–36. Uno facile da 1 punto, medio da 2 e difficile da 3. Esempi “Ottieni un consiglio per una gita”, “Fai proporre un nome al gruppo da due persone”, “Fai partire un applauso spontaneo”. Assegnare senza ripetere nella stessa difficoltà fino a esaurimento. Durata 1–4 ore. Nuovi arrivati ammessi con lo stesso termine finale.

**Registro.** “Fatta” congela ora e testimone diverso dall’autore. Entro la fine o al massimo 60 s dalla dichiarazione chi sospetta indica persona e comportamento. Accuse anche durante l’esecuzione, massimo tre a testa. Il bersaglio conferma la corrispondenza o contesta, con arbitro disinteressato al termine. Vale la prima accusa corretta per incarico. Successive equivalenti annullate senza costo. Nessuna lista pubblica durante il gioco.

**Finale.** Il testimone conferma appena la prova è dichiarata, o al più tardi alla fine, e da quel momento non può accusare quella prova. Le conferme e le decisioni arbitrali finali non hanno scadenza: si vede chi manca e l’host può chiudere, contando o no le prove senza risposta. Prova confermata e non scoperta, assegnare il valore. Prova scoperta, annullarla e +1 al primo accusatore. Accusa falsa −1. Testimone assente o contrario, nessun punto per la prova. Contestazione irrisolta, nessun punto né penalità per l’episodio. Vince il totale più alto. Mostrare gli incarichi a fine serata senza dati dei testimoni.

[Torna al catalogo](#catalogo)

<a id="g37"></a>

### G37 · Anime gemelle

**8–99 persone · ideale 24 · 5–12 min · TT**  
Trova chi completa la tua coppia o il tuo trio.

**Gruppi.** Con n pari preparare n/2 coppie. Con n dispari preparare `(n−3)/2` coppie e un trio. Esempi “Ago / Filo” e “Colazione / Pranzo / Cena”. Controllare le ambiguità tra gruppi prima di assegnare. Privatamente ognuno vede il proprio elemento, la dimensione attesa e un codice personale temporaneo. Nei primi 30 s un cambio sostituisce tutto il gruppo interessato, finché nessun membro ha chiuso.

**Ricerca.** Parlare senza pronunciare nessuno degli elementi attesi. Un giocatore inserisce il codice dell’altro, che conferma. Per i trii servono tutti e tre i membri e le rispettive conferme. Errore, blocco di 30 s per chi propone, senza rivelare la soluzione. Tempo utile 8 minuti. Prima formazione completa vincente, le altre continuano fino a due gruppi ancora da completare o scadenza. Se non si forma alcun gruppo, nessun vincitore.

**Uscite.** Congelare i gruppi già completati. Ricostruire solo i gruppi incompleti coinvolti, unendo il singolo residuo a una coppia con un nuovo trio. Se non è possibile, il singolo diventa aiutante e si rivela il suo insieme. Codici invalidati a ogni ricomposizione. Con 9 persone devono risultare tre coppie e un trio.

[Torna al catalogo](#catalogo)

<a id="g38"></a>

### G38 · Contagio

**10–99 persone · ideale 25 · 20–28 min · TT**  
Ogni incontro può cambiare la tua squadra.

**Esperimento da bilanciare.** Quattro turni. Fissare `n0` agli iscritti iniziali, infetti iniziali `max(1,floor(n0/10+0.5))`, controlli e posti in quarantena per turno `q = ceil(n0/10)`. Gli infetti iniziali non si conoscono. Un giocatore convertito cambia squadra. Chi entra in quarantena conserva la squadra attuale per il risultato.

1. **Incontri, 180 s.** Un codice temporaneo a tre cifre per attivo e turno, univoco nel tavolo. Conferma reciproca, una sola coppia per persona, mai ripetuta. Nessun contatto richiesto. Con numero dispari si può restare senza incontro. Mostrare solo l’elenco di chi non ha concluso un incontro, senza penalità.
2. **Conversioni simultanee.** Congelare lo stato prima degli incontri. Ogni coppia mista trasforma il sano e gli indica in privato l’origine. Due infetti ne vengono informati. Nessun contagio a catena nello stesso turno. Verificare subito la maggioranza.
3. **Controlli, 25 s.** Sorteggiare fino a q attivi diversi. Ciascuno può verificare un altro attivo e riceve l’esito post-conversione. Nessuna pubblicazione automatica.
4. **Assemblea, 120 s.** Sopra 40 attivi utilizzare gli ultimi 20 s per una segnalazione privata per persona. I dieci più indicati vanno al voto, con sorteggio al confine e completamento casuale se servono altri nomi. Altrimenti tutti candidati.
5. **Voto, 30 s.** Una preferenza per altro attivo. Prendere fino a `min(q,attivi−1)` nomi con almeno un voto, spareggio casuale al confine. Rivelare lo stato degli esclusi e rimuoverli da incontri, controlli e voti. Verificare di nuovo l’esito.

**Fine.** Zero infetti attivi, vittoria immediata dei sani. Almeno metà infetti fra gli attivi, vittoria immediata degli infetti. Dopo l’ultimo voto, negli altri casi vincono i sani. Con 10 e incontri sempre misti la crescita teorica è 1 → 2 → 4 → 8 prima delle esclusioni. Misurare quante partite finiscono prima della quarta assemblea e confrontare una variante a tre turni.

[Torna al catalogo](#catalogo)

<a id="g39"></a>

### G39 · Il tribunale

**4–99 persone · ideale 10 · 5–7 min a causa · 1T/TT**  
Difendi una causa assurda nascondendo tre parole.

**Causa.** Sorteggiare imputato, accusa e difesa fra i volontari con meno incarichi, poi giuria con tutti gli altri. Almeno tre volontari e un giurato. L’imputazione è inventata, per esempio “Ha sostituito la coppa del torneo con uno scolapasta”. Assegnare separatamente ad accusa e difesa tre parole diverse da includere, senza sovrapposizioni. In 1T passaggio coperto.

**Udienza.** 60 s all’accusa, 60 alla difesa, 30 all’imputato. Due domande della giuria da 30 s comprensive di risposta. Oltre 20 persone sorteggiare i due giurati. In 4 il solo giurato fa entrambe le domande. La giuria ha 30 s per indicare fino a tre parole per avvocato tramite un portavoce, prima della rivelazione, poi vota in 30 s. Condanna solo con maggioranza assoluta della giuria.

**Esito.** +3 all’avvocato vincitore, +1 all’imputato se assolto. Per ogni avvocato +1 a parola usata, confermata dalla giuria e non indovinata. In 1T il portavoce registra i conteggi finali. Serie predefinita di tre cause. Per la classifica usare punti per incarico fra chi ha svolto almeno un ruolo, mostrando anche i totali.

[Torna al catalogo](#catalogo)

<a id="g40"></a>

### G40 · La talpa

**5–10 persone · ideale 7 · 10–16 min · TT**  
Risolvi cinque quiz e identifica chi vi depista.

**Preparazione.** Una talpa in 5–8, due in 9–10 che si riconoscono. Cinque domande verificate con quattro opzioni, una corretta, ordine uguale per tutti. Solo le talpe vedono privatamente la soluzione prima del voto. Sorteggiare il primo portavoce e ruotare a ogni domanda, includendo le talpe.

**Turno.** Discussione di 60 s, voto di 15 s. Vince la pluralità. In parità il portavoce sceglie fra i massimi in 10 s, altrimenti sorteggio fra questi. Zero voti equivale a errore. Mostrare soluzione e conteggio per opzione senza nomi. Dopo cinque domande, discussione di 60 s e voto ordinario per un solo sospetto. Trovare una delle due talpe è sufficiente. Nessuna scelta equivale a mancata scoperta.

| Risultato quiz | Talpa trovata | Talpa nascosta |
|---|---|---|
| 3–5 corrette | Gruppo | Pareggio |
| 0–2 corrette | Pareggio | Talpe |

**Prova.** Con due talpe, tre risposte corrette e una sola talpa individuata, vince il gruppo. Monitorare la difficoltà delle domande in partite senza sabotatore prima di attribuire uno squilibrio alle talpe.

[Torna al catalogo](#catalogo)

<a id="nuove"></a>

## F. Sedici nuove proposte da provare dal vivo

<a id="g41"></a>

### G41 · La regia al buio

**3–8 persone · ideale 5 · 6–10 min · TT**  
Ogni telefono conosce solo un pezzo della sequenza.

**Cooperativo, tre spettacoli.** Sei luci nominate con simboli e parole, per esempio Luna, Sole, Onda, Foglia, Stella, Fiore. Il motore locale estrae una sequenza e genera indizi privati come “Onda viene subito dopo Sole” o “Fiore è a un’estremità”. Nessuno può mostrare lo schermo. Ogni telefono possiede almeno un indizio. La regia passa a un posto diverso a ogni spettacolo.

**90 secondi.** Si può parlare, ma solo il regista sposta le luci nella fila pubblica. Prima conferma corretta +2. Se sbaglia, il motore locale comunica soltanto quante posizioni sono giuste e consente un secondo invio nel tempo rimasto, che vale +1. Nessuna soluzione, zero. Obiettivo comune di 4 punti su 6.

**Generatore.** Verificare tutte le 720 permutazioni con i vincoli distribuiti. Accettare soltanto un’unica soluzione e almeno due sequenze possibili per ogni singola mano. Ripiego deterministico, i cinque legami “subito prima” della sequenza completa ripartiti in giro, più indizi di posizione veri per gli eventuali posti 6–8. Prova con la sequenza di esempio, “Sole subito prima di Onda” è vero, l’inverso è falso.

[Torna al catalogo](#catalogo)

<a id="g42"></a>

### G42 · Secondo me

**3–99 persone · ideale 9 · 4–7 min · TT**  
Ferma un cronometro invisibile con la massima precisione.

**Cinque prove di precisione.** Il sistema mostra per 4 s una durata obiettivo intera casuale fra 7 e 22 s, diversa a ogni giro. Al via compare solo “Ferma”. Ognuno tocca quando ritiene trascorso il tempo. Niente conteggi ad alta voce, orologi visibili o ritmo battuto.

**Punteggio.** Misurare localmente con orologio monotono dal fotogramma del via al tocco. Chiudere dopo obiettivo + 8 s. Errore assoluto fino a 250 ms, 3 punti. Fino a 750 ms, 2. Fino a 1.500 ms, 1. Oltre o senza tocco, 0. Mostrare scarto con segno e mediana del gruppo. Vince il totale più alto. Se l’app passa in background la singola prova di quel posto vale zero. Misura dichiarata dal client, adatta a una partita informale. Esempio, 12,62 s su 12 valgono 2.

[Torna al catalogo](#catalogo)

<a id="g43"></a>

### G43 · Cambio di posto

**4–12 persone · ideale 7 · 5–12 min · 1T**  
Riconosci lo scambio avvenuto in tua assenza.

**Memoria visiva, un giro di osservatori.** Numerare i posti del cerchio. Un osservatore ha 15 s per memorizzarli e poi distoglie lo sguardo. Il dispositivo mostra agli altri due posti distinti da scambiare, escluso quello dell’osservatore. Registrare la disposizione aggiornata. Variante seduta, scambiare due cartellini con simboli davanti ai posti.

**Rientro.** L’osservatore indica due posti entro 20 s. +1 per ciascun posto riconosciuto, ordine irrilevante. Dopo la risposta, mostrare prima e dopo e usare la nuova disposizione come base. Un osservatore diverso per persona, scelto da una coda di ID indipendente dalle sedie. Vince la somma. Se l’osservatore vede lo scambio, rifare con una nuova estrazione e zero penalità.

[Torna al catalogo](#catalogo)

<a id="g44"></a>

### G44 · Radio a pezzi

**3–9 persone · ideale 6 · 6–12 min · 1T/TT**  
Salva cinque dettagli attraverso una catena di racconti.

**Tre messaggi.** Un primo lettore riceve una piccola notizia con cinque dettagli marcati. Esempio “Alle sette, una sarta ha trovato tre chiavi viola sul tram”. Dettagli validi, ora, professione, quantità, colore e mezzo. Gli altri aspettano fuori portata di voce, entrando uno alla volta.

**Staffetta.** 15 s per leggere, 15 s per ogni passaggio orale, senza ripetizioni, schermi o appunti. L’ultimo ricostruisce il messaggio. In 1T il primo lettore spunta i cinque dettagli dopo il racconto, in TT l’ultimo invia un testo prima del confronto. Il gruppo accetta i sinonimi che mantengono il significato. +1 per dettaglio. Obiettivo 10 su 15. Ruotare primo e ultimo. Se qualcuno sente in anticipo, estrarre un nuovo messaggio.

[Torna al catalogo](#catalogo)

<a id="g45"></a>

### G45 · Due registi

**5–16 persone · ideale 8 · 8–15 min · TT**  
Due attori obbediscono a indicazioni segrete incompatibili.

**Improvvisazione.** Due interpreti ricevono la stessa scena e ciascuno una direttiva segreta diversa. Esempio “Restituire una valigia” con “Concludi tutto in fretta” e “Rallenta ogni decisione”. Gli altri sono spettatori. Scegliere i due volontari con meno presenze sul palco.

**Quattro scene.** 15 s privati per prepararsi, 60 s per recitare senza leggere le istruzioni. Il pubblico riceve quattro direttive in ordine casuale, due vere più due diversivi. Ogni spettatore ha 20 s per associare una direttiva diversa a ogni interprete. Un punto personale per associazione corretta. Ciascun interprete prende 2 se almeno metà degli spettatori lo riconosce. Vince il totale. Se mancano due volontari, chiudere dopo l’ultima scena completata. Vietato il contatto fra interpreti.

[Torna al catalogo](#catalogo)

<a id="g46"></a>

### G46 · All’asta le parole

**4–16 persone · ideale 8 · 10–18 min · 1T/TT**  
Aggiudicati il turno promettendo meno indizi dei rivali.

**Asta discendente.** Due squadre bilanciate, un suggeritore per parte diverso a ogni giro. I due leggono lo stesso termine segreto. In 1T lo guardano insieme lontano dai compagni. In TT le mani private mostrano il termine solo ai due offerenti.

**Sei aste.** A partire da cinque, in 20 s promettere a voce un numero di parole-indizio strettamente inferiore all’offerta attuale, minimo una. Alternare chi apre. Se passa il primo, l’altro ottiene cinque. A uno o al passo la gara si chiude. Entro 25 s l’aggiudicatario dà gli indizi uno alla volta, un tentativo della squadra per indizio. Vietate parti, traduzioni e rime della soluzione. Una risposta corretta vale 2, errore finale, infrazione o tempo scaduto danno 1 ai rivali. Vince il totale. Esempio “Binario, attesa” per “Stazione”.

[Torna al catalogo](#catalogo)

<a id="g47"></a>

### G47 · Il tavolo in ordine

**4–20 persone · ideale 8 · 6–10 min · TT**  
Ricostruite la fila quando ognuno conosce un solo vicino.

**Ricostruzione collettiva.** Il motore locale mescola i posti in una fila. Ogni giocatore legge esclusivamente chi deve trovarsi subito alla propria destra. L’ultimo legge “Sei all’estremità destra”. Definire un verso comune indicando una parete di riferimento. Vietato mostrare lo schermo.

**Tre prove.** Prima prova 90 s di parola libera, seconda 75 s limitandosi a risposte sì/no, terza 60 s comunicando a gesti. Ognuno inserisce il numero di posizione che crede di occupare. Se ne manca uno o due coincidono, avvertire senza indicare la soluzione. Consentire correzioni fino alla scadenza. La prima fila interamente corretta chiude la prova e vale 2. Alla scadenza almeno metà dei posti giusti vale 1, con duplicati conteggiati come errati per tutti i coinvolti. Obiettivo 4 su 6. Variante da seduti, ricostruire usando i numeri virtuali. A ogni nuova prova rimescolare.

[Torna al catalogo](#catalogo)

<a id="g48"></a>

### G48 · Edizione straordinaria

**4–16 persone · ideale 8 · 8–15 min · TT**  
Trasforma due dettagli improbabili in un titolo convincente.

**Redazione.** Per ciascuna di quattro edizioni il motore locale assegna a tutti lo stesso luogo e a ciascuno due termini privati. Esempio “Stazione”, “trombone” e “marmellata”. Creare in 45 s un titolo di massimo 100 grafemi contenente entrambi i termini come parole intere. Scadenza senza titolo valido, esclusione dal solo elenco candidati.

**Voto.** Leggere i titoli anonimi mescolati per 30 s, poi voto singolo in 20 s escluso il proprio. Ogni voto ricevuto vale 1 e il massimo positivo ha un bonus di 2, anche in parità. Con un solo titolo valido +1 all’autore senza voto. Nessun titolo, zero a tutti. Rivelare gli autori solo dopo lo scrutinio. Vince il totale. Usare nomi inventati ed evitare fatti reali su persone presenti. Rimuovere i testi dopo la galleria.

[Torna al catalogo](#catalogo)

<a id="g49"></a>

### G49 · Posta in transito

**8–99 persone · ideale 24 · 6–12 min · TT**  
Fai arrivare un messaggio al destinatario passando da un corriere.

**Gioco di movimento, tre consegne.** Mescolare tutti in un unico ordine ciclico. Per ogni posizione i, il mittente è i, il corriere è i+1, il destinatario i+3, con indici modulo n. Tutti svolgono i tre compiti per lettere diverse. Il mittente vede solo corriere e messaggio simbolico, il corriere scopre il destinatario dopo il ritiro. Nessun testo personale da trasportare.

**Due minuti per giro.** Le persone si trovano parlando. Ritiro e consegna richiedono un codice breve mostrato dal ricevente e una conferma reciproca. Il corriere ha sempre un solo messaggio in transito. Codici legati al passaggio, scadenza con il giro. Un errore non trasferisce nulla. Riassegnare soltanto a inizio giro. Se una persona esce, escludere dal denominatore le lettere ancora aperte in cui era necessaria.

**Esito.** Obiettivo collettivo di almeno l’80% delle lettere valide consegnate sul totale dei tre giri, arrotondato per eccesso. Se resta zero al denominatore la prova è nulla. Mostrare il progresso complessivo e gli incarichi personali ancora aperti. In 8 ogni lettera interessa tre persone diverse.

[Torna al catalogo](#catalogo)

<a id="g50"></a>

### G50 · Il ponte

**3–99 persone · ideale 12 · 6–10 min · TT**  
Finanziate un obiettivo comune con risorse limitate.

**Cooperativo con incentivo individuale.** Ogni persona riceve sei gettoni virtuali. Costruire tre tratti del ponte. In ciascuna delle tre manche il tavolo deve raccogliere almeno `ceil(1.5 × attivi)` gettoni. Tutti conoscono la soglia e il proprio saldo. Le risorse non tornano dopo l’uso.

**Decisione.** Discutere 45 s, poi inviare segretamente da zero a tre gettoni, entro il saldo, in 15 s. Chi tace contribuisce zero. Pubblicare solo totale, soglia ed esito del tratto. L’eccedenza si perde. La partita si ferma se la somma dei contributi individuali massimi non basta a finanziare il tratto attuale. Se qualcuno esce prima del blocco annullare la raccolta del tratto e ricalcolare la soglia.

**Esito.** Con tre tratti riusciti vincono tutti, e chi conserva più risorse riceve una menzione facoltativa. Un tratto fallito fa perdere tutti. In 5 occorrono 8 gettoni a tratto, 24 dei 30 disponibili nell’intera partita. Variante senza menzione per gruppi nuovi.

[Torna al catalogo](#catalogo)

<a id="g51"></a>

### G51 · Contiamoci

**3–30 persone · ideale 8 · 3–8 min · 1T**  
Arrivate insieme all’ultimo numero senza sovrapporvi.

**Cooperativo a voce.** Il gruppo deve pronunciare i numeri da 1 a n senza concordare l’ordine. Ogni persona può dire un solo numero per tentativo. Il telefono centrale mostra soltanto numero-obiettivo, tentativi e tempo. Nessun microfono.

**Tre tentativi da 60 s.** Se due voci si sovrappongono, un numero salta o una persona parla due volte, registrare l’ultimo numero valido e ripartire da 1 al tentativo seguente. In caso di dubbio decide il gruppo, senza assegnare colpe. Se si raggiunge n, vittoria immediata. Altrimenti mostrare il record su n. Variante difficile, vietati anche accordi con le mani. Con tre persone usare tre giri consecutivi e cambiare l’apertura ogni volta.

[Torna al catalogo](#catalogo)

<a id="g52"></a>

### G52 · Passaparola a staffetta

**4–20 persone · ideale 8 · 6–12 min · 1T**  
Ogni risposta impone la lettera alla squadra dopo.

**Due squadre.** Una categoria comune e una lettera iniziale estratte. La prima persona ha 8 s per dire una risposta valida. L’ultima lettera alfabetica diventa l’iniziale obbligatoria per il giocatore successivo dell’altra squadra. Ruotare le persone dopo ogni risposta. Un controllore tocca la lettera finale o “Errore”. Nessun riconoscimento vocale.

**Sei manche.** Ripetizione, risposta non valida o tempo esaurito assegnano un punto agli avversari e chiudono la manche. Se la lettera è fra J, K, W, X, Y o non è alfabetica estrarne una ammessa. Dopo 90 s senza errori entrambe le squadre prendono 1. Alternare la squadra iniziale e cambiare categoria. In dubbio, maggioranza del tavolo, a parità continuare con la lettera successiva. Esempio “Frutta”, mela → albicocca → ananas. Vince la somma.

[Torna al catalogo](#catalogo)

<a id="g53"></a>

### G53 · Alibi incrociati

**4–12 persone · ideale 7 · 8–15 min · TT**  
Due complici devono concordare una storia prima dell’interrogatorio.

**Quattro casi di fantasia.** Due volontari sono testimoni di una scena inventata. Gli altri interrogano. I due hanno 45 s da soli per concordare una storia partendo da un titolo, ad esempio “Il picnic sul tetto”. Poi si separano e non possono comunicare. Scegliere i volontari con meno turni svolti.

**Interrogatorio.** Estrarre cinque domande con quattro opzioni precise su luogo, orario, oggetto, imprevisto e conclusione. Presentarle solo dopo la preparazione. I due rispondono in privato entro 45 s complessivi. Gli altri prevedono in 15 s quante risposte coincideranno, da 0 a 5. Due campi vuoti non fanno una corrispondenza.

**Punti.** Con almeno quattro coincidenze, +2 a ciascun testimone. Pronostico esatto +2, distanza di uno +1 per gli altri. Sommare dopo quattro casi. Esempio con tre risposte uguali e due differenti, un pronostico di 3 vale 2 e i testimoni prendono zero. Se manca un volontario annullare il caso.

[Torna al catalogo](#catalogo)

<a id="g54"></a>

### G54 · Cosa manca?

**3–12 persone · ideale 6 · 5–10 min · 1T/TT**  
Memorizza una vetrina e riconosci gli oggetti spariti.

**Vetrina.** Sei prove. Estrarre dodici oggetti comuni distinti disposti in una griglia 3×4. Mostrare per 12 s, coprire per 3 s, rimuovere due oggetti e rimescolare i dieci rimasti. In modalità accessibile leggere in privato i nomi o aumentare il tempo di esposizione per tutti. Il mazzo usa parole, senza bisogno di immagini.

**Risposte.** In TT offrire un elenco di 16 opzioni comprendente i dodici originali e quattro intrusi. Selezionare esattamente due oggetti entro 20 s. +1 per oggetto mancante riconosciuto, scadenza senza conferma vale 0. Vince il totale su 12. In 1T il tavolo concorda due nomi prima di scoprire la soluzione, obiettivo comune di 9 su 12. Mai ripetere una coppia rimossa nella stessa partita. Verificare che un termine rimosso non sia ancora leggibile nell’albero di accessibilità della griglia ridotta.

[Torna al catalogo](#catalogo)

<a id="g55"></a>

### G55 · Mercato dei simboli

**4–24 persone · ideale 8 · 8–15 min · TT**  
Scambiate tessere finché tutti completano il proprio set.

**Mercato cooperativo.** n simboli distinti con etichette, uno per partecipante. Ogni persona deve ottenere tre tessere del proprio simbolo. Creare esattamente tre copie di ciascun simbolo, mescolare e dare tre tessere a testa. Evitare configurazioni già risolte. Ogni scambio trasferisce una tessera in ciascun senso.

**Tre minuti di mercato.** Negoziare a voce, selezionare un compagno e una propria tessera. Il ricevente indica la contropartita. Entrambi vedono e confermano l’esatta coppia entro 15 s. Bloccare le due tessere solo durante la conferma, poi validare i possessori e spostarle insieme o nessuna. Una trattativa per persona. Scadenza o rifiuto liberano i blocchi. Una persona con il set completo esce dal mercato. Se qualcuno lascia, annullare e ricostruire il mazzo.

**Finale.** Tre mercati con nuova distribuzione, +1 collettivo se tutti completano il set nel tempo. Servono due successi. Invariante dopo ogni scambio, tre tessere per giocatore e tre copie di ogni simbolo. Evidenziare le etichette anche senza colore.

[Torna al catalogo](#catalogo)

<a id="g56"></a>

### G56 · Il segnale

**6–99 persone · ideale 18 · 5–10 min · TT**  
Fai attraversare la sala a un impulso senza parlare.

**Percorso fisico.** Ordinare i giocatori secondo il cerchio reale, anche da seduti. Da 6 a 15 persone una catena, da 16 in su `ceil(n/15)` catene consecutive bilanciate, ciascuna con primo e ultimo posto pubblici. Lo scopo è portare un impulso dal primo all’ultimo senza parlare. In grandi sale partono contemporaneamente più catene.

**Tre prove da 75 s.** All’avvio solo i primi leggono “Parti”. Ogni persona fa al vicino successivo il gesto concordato, per esempio alzare due dita. Chi riceve tocca “Ricevuto” e trasmette. L’ultimo tocca soltanto. Il motore locale accetta il tocco solo se il precedente ha già attivato il passaggio. Un tentativo prematuro vale un errore, con 2 s prima di riprovare. Niente segnali automatici ai destinatari intermedi. Nella seconda prova invertire il verso, nella terza ruotare l’inizio.

**Esito.** Una prova riesce quando tutte le catene terminano con al massimo un errore ciascuna. Vittoria con due prove riuscite. In caso di scollegamento ripetere la prova una volta dopo aver riallineato i posti. Per 99 persone risultano sette catene, una da 15 e sei da 14. Alternativa al gesto visivo, parola breve rivolta al vicino in modalità parlata.

[Torna al catalogo](#catalogo)

<a id="richiami"></a>

## Risvegli di Lupus e vibrazioni private

**Requisito della prima versione, G02 in TT.** Al cambio di fase il telefono di chi deve svegliarsi vibra, se il dispositivo lo consente e il giocatore ha attivato il richiamo. Il ruolo non appare nella notifica. Il testo a schermo rimane utilizzabile anche in silenzio. L’host che partecipa usa la medesima funzione sul proprio dispositivo senza inviare dati in rete a sé stesso. La stessa funzione si riusa in G08. In G01 resta spenta.

### Esperienza in stanza

1. Prima della distribuzione tutti vedono “Tieni il telefono in mano. Mantieni aperta questa schermata.” Un tocco su **Prova vibrazione** attiva la prova locale. Seguono “L’ho sentita” e “Usa solo lo schermo”. Se manca l’API proporre direttamente la seconda. Il consenso viene da ciascun dispositivo. L’host vede solo quanti hanno terminato la preparazione.
2. **Richiamo privato**, predefinito per i dispositivi abilitati. Tutti abbassano lo sguardo. All’inizio della propria finestra si sente un impulso breve identico per ogni ruolo. Tenendo premuto si scopre l’azione, al rilascio si copre. Il pulsante di conferma resta all’interno del pannello. Dopo la conferma il telefono torna alla schermata neutra. Nessun segnale quando si preme “Conferma”.
3. **Modalità discreta**, scelta in lobby per tavoli silenziosi o con telefoni appoggiati. Ogni telefono dei vivi riceve lo stesso impulso a ogni finestra. Tutti aprono un pannello simile. Solo quello di chi deve agire contiene un’azione reale. In questa modalità si tiene lo sguardo sul proprio schermo durante tutta la notte. Nessuna vibrazione selettiva aggiuntiva. Una vibrazione udibile o il movimento di una mano possono svelare un ruolo anche nel profilo privato.
4. **Tavolo misto.** Anche un solo partecipante in modalità visiva rende necessario spiegare “Di notte guardate solo il vostro telefono, senza chiudere gli occhi”. Mostrare una piccola indicazione testuale nello stesso riquadro a ogni fase, con colori e luminosità simili. Nessun lampeggio né cambio di sfondo riservato ai ruoli attivi. A inizio giorno testo grande “È giorno. Alzate lo sguardo”. Un eventuale narratore comune annuncia soltanto passaggi pubblici.

| Evento | Destinatari in modalità privata | Segnale proposto in millisecondi |
|---|---|---|
| Ingresso nella notte, compresa la notte zero | Tutti i vivi del tavolo | `[150]` |
| Riconoscimento iniziale | Lupi e massoni vivi | `[80]` |
| Azione, controllo o responso da leggere | Solo titolari vivi con un’azione o informazione disponibile. Ogni lupo riceve il suo segnale nella stessa finestra | `[80]` |
| Colpo del cacciatore | Soltanto il cacciatore appena eliminato con bersagli validi | `[80]` |
| Risveglio collettivo | Tutti i superstiti e chi è appena morto di notte, così scopre l’esito | `[80,100,80]` |
| Risultato finale in luogo dell’alba | Stessi destinatari del risveglio, una volta sola | `[80,100,80]` |
| Eliminati dei turni precedenti, pubblico, altro tavolo, 1T | Nessuno | Nessun segnale |

In modalità discreta la finestra del colpo riguarda tutti i vivi prima della risoluzione, compreso il cacciatore se colpito. La durata fisica degli impulsi varia per dispositivo. Separare le finestre mediante scadenze comuni. Non inviare un secondo richiamo perché qualcuno tarda. Non attendere mai una conferma del motore di vibrazione.

### Vincoli reali

- **Chrome su Android** supporta la Vibration API. Serve una precedente interazione con la pagina. La presenza dell’API o un valore di ritorno positivo non dimostrano che l’impulso sia stato percepito. Verificare su dispositivo fisico, anche con risparmio energetico e modalità silenziosa. [Compatibilità](https://caniuse.com/vibration) · [API](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate).
- **Safari su iPhone** non supporta `navigator.vibrate()` nella tabella consultata. Il sito, anche se aggiunto alla schermata Home, deve poter funzionare con il solo richiamo visivo. Se il richiamo tattile su iPhone è vincolante al lancio, includere un client iOS con accesso nativo al feedback aptico e testarlo in primo piano. Riutilizzare lo stesso protocollo. [API nativa Apple](https://developer.apple.com/documentation/uikit/uiimpactfeedbackgenerator). Non contare su espedienti di interfaccia o push per pilotare la notte.
- **Schermo bloccato o pagina nascosta.** Nessuna garanzia di richiamo. Su HTTPS chiedere il mantenimento dello schermo attivo dopo il consenso, rilevare il rilascio, riprovare al ritorno in primo piano e liberare la richiesta a fine partita. Alla perdita di visibilità coprire i segreti e interrompere il pattern. Al rientro sincronizzare prima la fase e il tempo residuo. [Visibilità](https://www.w3.org/TR/vibration/) · [Screen Wake Lock](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API).

### Consegna del segnale

Inviare a ciascun posto una vista personale della fase via canale WebRTC abbinato al posto. Il motore locale determina la presenza di `cue`. Mai trasmettere una lista di destinatari ai client o chiamare un canale pubblico con il nome del ruolo. Il segnale indica solo il tipo di impulso. Il pannello privato contiene separatamente le opzioni lecite. La schermata esterna, la frequenza dei messaggi pubblici e l’ordine degli aggiornamenti restano uniformi.

```json
{"matchId":"m7","tableId":"t2","phaseId":"p12","rev":82,"hostTime":120000,"deadline":145000,"public":{"label":"Notte","slot":2,"slots":5},"me":{"pending":true,"cue":{"id":"m7.t2.p12.1","kind":"TURN","expiresAt":123000}}}
```

Tempi dell’esempio su orologio di prova, in produzione millisecondi Unix. `expiresAt = min(deadline, opensAt + 3000)`. Nuova carta o notte successiva generano un nuovo `phaseId`. Su riconnessione il motore locale ripropone al massimo il segnale corrente e non ancora scaduto, mai quello di un’azione già confermata. Una pausa annulla la validità dei richiami pendenti. Alla ripresa mostrare la fase senza duplicare la vibrazione. Le transizioni pubbliche non richiedono un’azione pendente.

```js
// Una sola istanza per scheda attiva. Chiamare dopo aver applicato la vista autorizzata.
function creaRichiamo(vibra, memoria) {
  const pattern = { NIGHT: [150], TURN: [80], DAWN: [80,100,80] };
  return function segnala(vista, stato) {
    const cue = vista.me?.cue;
    if (!cue || !Object.hasOwn(pattern, cue.kind) ||
        !stato.enabled || !stato.visible || !stato.primary || stato.paused ||
        vista.matchId !== stato.matchId || vista.tableId !== stato.tableId ||
        vista.phaseId !== stato.phaseId || vista.rev < stato.rev ||
        stato.now >= Math.min(cue.expiresAt, vista.deadline) ||
        memoria.has(cue.id) || typeof vibra !== "function") return false;
    memoria.add(cue.id);
    try { return vibra(pattern[cue.kind]) === true; }
    catch { return false; }
  };
}
```

Usare `navigator.vibrate?.bind(navigator)` come adattatore web e un insieme di ID per la partita. Rispecchiare i soli ID effimeri in `sessionStorage` se disponibile per evitare doppioni al refresh, cancellarli a fine partita. Il tempo `stato.now` è allineato a quello del dispositivo host. L’indicazione visiva viene resa sempre, anche se il valore restituito è `true`. Un evento duplicato, il cambio di referente, un aggiornamento del timer o una seconda scheda passiva non generano risvegli.

<a id="architettura"></a>

## Architettura solo frontend

**Un sito statico, due modi di giocare.** Stesso motore TypeScript sia sul dispositivo condiviso sia nel browser dell’host TT. React rende la vista corrente. Vite compila la cartella `dist/`. L’hosting consegna HTML, JavaScript, CSS, font e mazzi. Tutti gli aggiornamenti di partita avvengono in memoria sui dispositivi. Nessun ambiente Node in produzione, WebSocket centrale, archivio cloud, server di segnalazione, account o chiave API. La prima visita richiede la possibilità di scaricare il sito.

| Aspetto | 1T | TT locale |
|---|---|---|
| Dove vive lo stato completo | Browser condiviso | Browser dell’host |
| Comunicazione | Chiamata a funzione | Un canale WebRTC diretto per ospite |
| Segreti | Copertura contro sguardi accidentali | Una vista distinta per ogni canale. L’host tecnico va considerato fidato |
| Caduta della rete dopo il caricamento | Le risorse precaricate restano utilizzabili | Si gioca finché sopravvivono i collegamenti locali |
| Uscita dell’host | Chiusura della sessione locale | Partita interrotta se si perde lo stato. Nessun trasferimento automatico delle carte |
| Capacità | Fino ai massimi delle schede, per gruppi grandi conduzione a voce | Primo obiettivo da provare 3–12 dispositivi. Misurare separatamente 13, 24, 50 e 99 |

### Quanto costa entrare davvero

Un browser che riceve solo “LUNA” non sa a quale altro browser rivolgersi. In questa architettura il QR di benvenuto è riutilizzabile e apre il sito. Il QR di abbinamento invece è diverso per ogni ospite e ha bisogno di una risposta. WebRTC richiede uno scambio iniziale di descrizioni della sessione, qui realizzato a vista. [Scambio WebRTC](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Connectivity).

| Persone con host giocante | Collegamenti diretti dell’host | Scambi QR nei due versi, esclusa l’apertura del sito |
|---:|---:|---:|
| 3 | 2 | 4 scansioni |
| 6 | 5 | 10 scansioni |
| 12 | 11 | 22 scansioni |
| 24 | 23 | 46 scansioni |
| 99 | 98 | 196 scansioni |

L’abbinamento dura per l’intera serata. **Cambiare gioco, rigiocare o cambiare i ruoli non richiede altri QR** se gli stessi telefoni restano collegati. Con un organizzatore esterno aggiungere il relativo collegamento al conteggio quando occupa un dispositivo aggiuntivo. A una festa numerosa privilegiare i tavoli indipendenti o la modalità collettiva di G23, G24, G27, G34 e G39. Separare G33 in tavoli genera più vincitori locali e modifica il formato. Non presentarlo come una singola finale da 99. G35 su più giorni e la sincronizzazione automatica fra tavoli non sono garantite da questo progetto.

<a id="collegamento"></a>

### Collegamento fra due telefoni

1. **Rete.** Entrambi aprono il sito su HTTPS e restano sulla stessa rete locale con comunicazione fra dispositivi abilitata. Usare `iceServers: []`. Il sito non contatta servizi STUN o TURN esterni. Una rete ospiti che isola i client, restrizioni del browser o reti mobili separate possono impedire il collegamento. Mostrare sempre “Gioca con un telefono” per i giochi compatibili. [Configurazione ICE](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/RTCPeerConnection).
2. **Host.** “Aggiungi persona” crea una connessione dedicata e un canale dati affidabile ordinato. Generare l’offerta, applicarla localmente e attendere `iceGatheringState === "complete"` prima di mostrare il QR. Usare la descrizione locale aggiornata, completa dei candidati. Un solo invito in attesa per volta nella prima versione. Scadenza dell’invito dopo 90 s.
3. **Ospite.** “Entra” apre lo scanner nella pagina. Legge il QR, verifica versione e tipo, applica l’offerta, prepara la risposta completa con la stessa attesa ICE. Mostra il QR di risposta. Non richiedere audio. I fotogrammi della camera si elaborano in locale e si interrompono tutte le tracce alla chiusura dello scanner. Usare un lettore QR incluso nel pacchetto del sito.
4. **Ritorno.** L’host legge la risposta verificando identificatore dell’invito ancora aperto. Applica la risposta sullo stesso oggetto di connessione. Solo all’apertura del canale si scambiano versione, nome richiesto e conferma del posto. L’host approva il nome visualizzato e genera un token casuale di rientro per quel posto. Mai inviare carte prima di questo punto. Distruggere invito e descrizioni appena possibile. Ripetere per l’ospite successivo.
5. **Trasporto QR.** Serializzare `{v,roomId,inviteId,kind,description}` in UTF-8, comprimere con un formato condiviso e codificare in base64url. Prefisso di applicazione `GC1`, tipo `offer` oppure `answer`. Se il testo risulta troppo denso, suddividerlo in fotogrammi numerati di massimo 650 caratteri utili con lo stesso ID, massimo 32 parti e limite di decompressione di 64 KiB. Mostrare i fotogrammi in ciclo a 500 ms e contatore “ricevuti 2 di 3”. Ricomporre solo serie complete ordinate, ignorare duplicati identici, respingere parti discordanti. In alternativa copiare e incollare l’intero invito e la risposta tramite uno scambio diretto scelto dalle persone. Non usare parametri URL, analytics o immagini generate da servizi remoti per trasportare i dati di sessione.
6. **Guasti.** Raccolta ICE oltre 10 s, canale non aperto entro 15 s dalla lettura della risposta, invito scaduto, rete cambiata o QR incompatibile producono un errore distinto. Chiudere solo la connessione incompleta, indicare il rimedio e offrire un nuovo invito. Se il nuovo tentativo fallisce, conservare i giocatori già collegati e mostrare le alternative disponibili. Una rete diversa richiede anche il riabbinamento dei partecipanti che hanno perso la connessione.

**Base JavaScript per la prova di trasporto.** `collega` installa subito gli ascoltatori di `open`, `message`, `error` e `close` e conserva il canale. Chiamare `invita` sul dispositivo host, `accetta` sull’ospite, infine `completa` sull’host con la risposta verificata. Queste funzioni coprono negoziazione e raccolta ICE. Scanner, autorizzazione del posto, scadenza dell’invito e ripresa appartengono allo strato applicativo.

```js
function descrizioneCompleta(pc, limite = 10000) {
  return new Promise((resolve, reject) => {
    const fine = (err) => {
      clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange", verifica);
      if (err) reject(err);
      else resolve(pc.localDescription.toJSON());
    };
    const verifica = () => {
      if (pc.iceGatheringState === "complete") fine();
    };
    const timer = setTimeout(() => fine(new Error("ICE_TIMEOUT")), limite);
    pc.addEventListener("icegatheringstatechange", verifica);
    verifica();
  });
}

async function invita(collega) {
  const pc = new RTCPeerConnection({ iceServers: [] });
  try {
    const ch = pc.createDataChannel("tavolo-v1", { ordered: true });
    collega(ch);
    await pc.setLocalDescription(await pc.createOffer());
    const offerta = await descrizioneCompleta(pc);
    return { pc, offerta, completa: risposta => pc.setRemoteDescription(risposta) };
  } catch (e) { pc.close(); throw e; }
}

async function accetta(offerta, collega) {
  const pc = new RTCPeerConnection({ iceServers: [] });
  try {
    pc.ondatachannel = ({channel}) => {
      if (channel.label === "tavolo-v1") collega(channel);
      else channel.close();
    };
    await pc.setRemoteDescription(offerta);
    await pc.setLocalDescription(await pc.createAnswer());
    const risposta = await descrizioneCompleta(pc);
    return { pc, risposta };
  } catch (e) { pc.close(); throw e; }
}
```

### Struttura minima del progetto

| Percorso relativo al progetto | Responsabilità |
|---|---|
| `src/main.tsx`, `src/ui/` | Home, filtri, lobby, tavolo, schermata privata, registro, risultati |
| `src/core/engine.ts` | Stato, coda dei comandi, tempo, risoluzione e proiezioni |
| `src/core/{roles,vote,teams,decks,tables}.ts` | Operazioni riutilizzabili, indipendenti da React |
| `src/games/g03/` e cartelle equivalenti | Definizione del gioco, impostazioni, transizioni, filtri della vista, test |
| `src/transport/{local,rtc,pairing}.ts` | Stessa interfaccia di invio, sia per 1T sia per TT |
| `src/device/{visibility,haptics,clock}.ts` | Richiami, schermo attivo, scadenze e sospensioni |
| `src/content/it/` | Mazzi statici revisionati e indicizzati per versione |
| `tests/` | Partite simulate, test di proiezione, importatore dei contenuti, test browser |

### Build e pubblicazione statica

```bash
npm create vite@latest compagnia -- --template react-ts
cd compagnia
npm install
npm install qrcode jsqr fflate
npm install --save-dev @types/qrcode vitest
npm run dev
npm run build
npm run preview
```

Conservare il lockfile e ripetere la build pulita con `npm ci` e `npm run build`. Per la prova su telefoni usare un’origine HTTPS. Nel progetto Vercel selezionare **Vite**, comando di build `npm run build` e cartella di output `dist`. Lo stesso output si può servire con qualunque hosting statico HTTPS adeguato. Usare percorsi interni con hash come `/#/entra` e `/#/tavolo`, senza dati privati nel link. Non creare route API o funzioni. L’ambiente di sviluppo locale serve solo i file durante il lavoro.

- Sul piano Hobby verificare idoneità all’uso personale e non commerciale e quote del piano prima del rilascio. Il progetto non richiede servizi applicativi a pagamento. L’eventuale passaggio commerciale richiede di rivalutare le condizioni di hosting. [Vite su Vercel](https://vercel.com/docs/frameworks/frontend/vite) · [Hobby](https://vercel.com/docs/plans/hobby) · [Condizioni](https://vercel.com/legal/terms).
- Precaricare asset e mazzo della partita prima del via. Evitare aggiornamenti automatici durante una partita. Se si introduce una cache offline, salvare solo file statici versionati e svuotare le vecchie versioni fra sessioni. Nessun ruolo, indizio digitato, foto o risposta privata in cache. Escludere del tutto i pacchetti non pubblicati dalla build.
- Collaudo della distribuzione, aprire la home e la pagina di ingresso direttamente, ricaricarle, controllare che le richieste HTTP di gioco carichino solo asset statici della stessa origine. In 1T provare una partita completa dopo aver disattivato la rete. In TT mantenere attiva la LAN. Non installare script di analisi o servizi terzi nella stanza.


<a id="protocollo"></a>

## Stato, messaggi e permessi

**Autorità unica.** In TT solo il motore nel browser host aggiorna lo stato completo. Una coda serializza i comandi e le scadenze. In 1T lo stesso motore riceve azioni locali per il posto corrente. I componenti React non decidono vincitori, non fanno sorteggi durante il rendering e non ricevono lo stato privato completo. Il conduttore che partecipa usa la propria vista come gli altri.

```ts
type Seat = {
  id: string, name: string, order: number,
  state: "playing" | "out" | "watching", online: boolean
}
type Packet = {
  v: 1, matchId: string, tableId: string, phaseId: string,
  cmdId: string, type: string, payload: unknown
}
type Match<S> = {
  gameId: string, rulesVersion: number, deckVersion: string,
  matchId: string, tableId: string, rev: number, phaseId: string,
  phase: string, opensAt: number, deadline: number | null,
  seats: Seat[], options: Record<string, unknown>, data: S
}
type View = {
  matchId: string, tableId: string, phaseId: string, rev: number,
  hostTime: number, deadline: number | null,
  public: Record<string, unknown>, me: Record<string, unknown>
}
type Context = {
  now: number, actor: string, randomInt: (exclusiveMax: number) => number
}
interface Game<S> {
  setup(seats: Seat[], options: Record<string, unknown>, ctx: Context): S
  apply(s: Match<S>, c: Packet, ctx: Context): Match<S>
  expire(s: Match<S>, now: number): Match<S>
  view(s: Match<S>, seatId: string): View
}
```

Le scelte casuali da usare nelle scadenze, ad esempio un ordine di spareggio, si preparano all’ingresso nella fase e restano nello stato privato. In alternativa passare esplicitamente la stessa dipendenza casuale anche a `expire`. Nei test iniettare tempi e sequenze fisse. In produzione, casualità di sistema. Identificatori opachi e univoci per partita, fase, posto, comando e invito. Le sigle di quattro lettere non entrano nella verifica di identità.

### Comandi essenziali

| Messaggio | Mittente ammesso | Controllo ed effetto |
|---|---|---|
| `HELLO / RESUME` | Canale in attesa | Verificare versione del protocollo, compatibilità del gioco e nome o token. Creare o riassociare il posto dopo approvazione |
| `SET_OPTIONS / START` | Host in lobby | Verificare numero, modalità, configurazione dei ruoli, pacchetto, livello e prontezza |
| `READY / CARD_ACK` | Posto proprio | Una conferma per fase. Il gestore abilita l’avanzamento solo al raggiungimento del quorum richiesto |
| `CLUE_SUBMIT` | Oratore G03 | Validare `turnId` e testo con registro attivo. Pubblicare l’indizio firmato e avanzare |
| `TURN_DONE` | Referente o posto attivo | Concludere la fase a voce, senza campo testo in G03 a registro spento |
| `CAST_VOTE` | Elettore idoneo | Identificatore di candidatura ammessa o astensione. Accettare una volta, nessun invio intermedio dei risultati |
| `NIGHT_ACTION` | Ruolo ammesso in G02/G08 | Convalidare potere, bersagli, disponibilità e fase. Nessun aggiornamento pubblico anticipato |
| `ANSWER / GUESS / SKIP_CARD` | Posti previsti | Limiti specifici della scheda e nessun autore visibile per il salto riservato |
| `PAUSE / RESUME_PLAY / ABORT` | Referente abilitato | Rispettare i vincoli del gioco e separare ripresa di partita da riconnessione |
| `ACK / ERROR / VIEW` | Motore host | Risposta privata al comando e nuova vista ammessa. Errori con codice e testo locale, senza dati di altri |
| `SYNC / PING / PONG` | Entrambi | Ricalibrare l’orologio e ottenere la vista corrente, mai l’intero stato interno |

Esempio completo di comando G03. L’autore si ricava dal collegamento approvato. In 1T il motore fornisce il posto cui è intestato il turno.

```json
{"v":1,"matchId":"m7","tableId":"t2","phaseId":"p12","cmdId":"c91","type":"CLUE_SUBMIT","payload":{"turnId":"g2-s3","text":"Crosta"}}
```

Conferma dal motore e porzione pubblica dell’aggiornamento successivo, qui limitata all’ultima voce per leggibilità.

```json
{"ack":"c91","rev":83,"accepted":true,"entry":{"turnId":"g2-s3","lap":2,"playerId":"p3","text":"Crosta"},"nextSpeaker":"p4"}
```

### Regole di consegna

1. Validare tipo, struttura, dimensione e stato del canale. Collegare l’attore al posto assegnato dall’host. Per ogni `(matchId,seatId,cmdId)` già trattato, restituire la stessa conferma sintetica se il contenuto coincide. Se cambia, rifiutare con `COMMAND_CONFLICT`. Evitare di conservare input personali in questo registro dopo la relativa fase. Per fasi ormai chiuse basta `ALREADY_APPLIED` con versione, senza testo.
2. Confermare che partita, tavolo, fase e, se presente, turno coincidano. Un comando simultaneo valido di un altro elettore non è obsoleto soltanto perché la revisione è cambiata. Verificare sempre autorizzazioni e unicità dell’azione nel gioco, anche con ID nuovi. In caso di errore usare `STALE_PHASE`, `NOT_ALLOWED`, `EXPIRED` o codici della singola scheda.
3. Intervallo valido `opensAt ≤ ricevutoDallHost < deadline`. Alla scadenza esatta vince la chiusura. Gestire la scadenza anche se il callback del timer è in ritardo. Applicare una sola transizione, aggiornare punteggi e versione, poi inviare le viste. Gli eventi temporizzati di fasi ormai superate sono innocui. Gli ospiti non sono autorizzati ad avanzare il proprio orologio di gioco.
4. Per gli ingressi simultanei sensibili, inviare solo una conferma privata. Evitare che la versione pubblica conti i voti o le azioni nascoste. Usare un numero di revisione per vista, distinto dal contatore interno del motore. Allo scadere inviare in blocco l’aggregato consentito. Anche un oggetto invisibile nell’interfaccia può essere letto se trasmesso.
5. Se manca la conferma dopo 2 s, ritentare fino a due volte con l’identico `cmdId` finché la fase è aperta. Altrimenti mostrare “Verifica in corso” e richiedere la vista personale. Un’azione già accettata prevale sulla bozza locale. Per disegni trasmettere tratti numerati a blocchi, massimo 8 KiB per blocco e 128 KiB per foglio. Per gli altri comandi massimo 8 KiB. Se il canale è congestionato accorpare le viste superate e conservare solo la più recente, senza perdere conferme.
6. All’ingresso effettuare tre misure di andata e ritorno. Usare quella più breve per stimare lo scarto fra orologi, poi ricalibrare ogni 15 s e al rientro. Il countdown si aggiorna localmente. Controllo di presenza ogni 5 s, stato incerto dopo 15 s senza risposta. Se gli ospiti non ricevono più l’host, congelano i controlli finché non arriva una vista valida. Dopo 60 s mostrare anche “Torna alla home”. Nessuna elezione di un secondo motore.
7. L’host nascosto invia pausa dove possibile. Se il sistema lo sospende prima, al ritorno rilevare l’interruzione, usare l’ultimo tempo residuo affidabile e richiedere conferma di ripresa. Per prove di precisione annullare la prova interrotta. Nelle sessioni lunghe G35–36 mantenere un termine assoluto e sospendere solo l’accettazione di nuove azioni finché non torna la rete. Se l’host ha perso la memoria, chiudere. Non assegnare sconfitte automatiche per perdita della stanza.

### Stati minimi della prima versione

| ID | Percorso principale | Eccezione essenziale |
|---|---|---|
| G01 | DISTRIBUZIONE → CERCHIO → VERDETTO → FINE | Nessun flusso di notifiche durante il cerchio |
| G02 | NOTTE_ZERO → ALBA → GIORNO → ROGO → TRAMONTO → AZIONI → EFFETTI → ALBA | Inserire reazione del cacciatore prima della vittoria dopo rogo o effetti. Esiti terminali vanno a FINE |
| G03 | CARTE → TURNO_VOCE oppure TURNO_SCRITTO → DISCUSSIONE → ACCUSA → TENTATIVO → FINE | Accusa errata chiude subito. Con due colpevoli seconda accusa prima del tentativo |
| G06 | CARTE → PREPARAZIONE → GIRO → VOTO → EVENTUALE_SCELTA → PUNTI | Tutti vedono la griglia, il bersaglio è privato |
| G22 | PROVA_SEGNALE → ATTIVA → STOP → ASSEGNA → ATTIVA | Una sola penalità per ID bomba, a 10 chiudere la breve |
| G23 | FRASE → RISPOSTE → AGGREGATO → FRASE | Nessun indicatore di completamento in modalità riservata |
| G24 | ROSA → VOTO → PODIO → REPLICA → ROSA | Autovoto consentito. Sospensione di una candidatura per una sola carta |
| G33 | DILEMMA → SCELTA → RISULTATO → SCELTA_ESCLUSI → DILEMMA | Spareggio al terzo stallo, uscita immediata con uno o due superstiti |

<a id="interfaccia"></a>

## Interfaccia mobile

- **Home.** “Un telefono”, “Crea tavolo”, “Entra”. Filtri per presenti, durata, rumore, spazio e modalità. Ogni scheda mostra una frase, intervallo di giocatori, tempo e materiale. Se non compatibile spiegare il motivo, ad esempio “Servono altri due telefoni o un gioco 1T”.
- **Lobby.** Sigla ben leggibile, nome host, elenco dei collegati e stato, impostazioni specifiche, consenso contenuti, test dispositivo, riepilogo di chi può vedere cosa. L’host può approvare, rimuovere o bloccare nuovi ingressi. Distinguere “Apri il sito” da “Abbina questo posto”.
- **Segreti.** Vista coperta di forma costante. Nessun ruolo in URL, titolo pagina, anteprima, vibrazione codificata o annuncio automatico. Coprire al rilascio, `pointercancel`, perdita del focus, `pagehide` e cambio di visibilità. La funzione accessibile esplicita apre i dettagli solo su richiesta. Nessuna garanzia contro screenshot, ispezione del dispositivo host o tastiere di terze parti.
- **Turno.** Una richiesta principale per schermata, area utile anche con tastiera aperta, testo dell’errore accanto al comando, sempre visibile chi agisce. Mostrare se si attende il dispositivo host. Per G03 registro con schede “Per giro” e “Per persona” mantenute durante il voto. In G02 nessuna notifica di sistema contenente il nome del ruolo.
- **Accessibilità.** Obiettivo WCAG 2.2 AA da verificare. Testo ridimensionabile, navigazione da tastiera, focus visibile, target di progetto di almeno 44×44 CSS px, simboli oltre ai colori, animazioni ridotte e segnale visivo equivalente a ogni vibrazione. Le durate estese si decidono prima dell’avvio. Le schermate di errore e ripresa non rivelano segreti.
- **Risultato.** Vincitore, motivo sintetico, punteggi, opzione per vedere la cronologia consentita, nuova partita e distruzione dei dati. Le persone eliminate hanno soltanto le azioni e le informazioni esplicitamente previste dalla scheda.

<a id="consegna"></a>

## Ordine di consegna

| Passo | Cosa sviluppare | Criterio di completamento |
|---|---|---|
| 0 | Build statica, scambio offerta e risposta, canale dati, perdita di visibilità | Tre telefoni reali sulla stessa LAN si collegano, inviano un indizio, si fermano e riprendono senza API remote |
| 1 | G03 in 1T e TT, registro opzionale, voto e ritorno in lobby | Due partite consecutive senza rifare i QR, compreso un ballottaggio |
| 2 | G01, G06, G22 | Distribuzione, griglia, turni fisici, timer nascosto e segnale di fine |
| 3 | G23, G24, G33 | Aggregazione riservata, rosa di candidati, eliminati, spareggi e tavoli grandi simulati |
| 4 | G02 | Partita completa con ruoli, risvegli privati e discreti, alba, morte del cacciatore e riepilogo |
| 5 | Seconda versione | G04, G05, G07, G08, G13, G15, G28, G36. Riutilizzare i moduli già collaudati |
| 6 | Altri giochi | Prima provare G41, G42 e G51 con persone reali. Introdurre disegni, scambi e giochi lunghi solo dopo le prove di connessione |

<a id="test"></a>

## Piano di verifica

Le funzioni JavaScript qui incluse per divisione dei tavoli, registrazione degli indizi e instradamento dei richiami sono state eseguite con dati di prova. Per i tavoli sono state controllate 56 configurazioni × 97 numerosità × 2 modalità, in totale 10.864 combinazioni. La vibrazione è simulata. Lo scambio WebRTC fra browser non è stato verificato, perché la pagina di prova locale non era raggiungibile. Il codice è un punto di partenza. Mancano ancora applicazione completa, prove fisiche, deploy e collaudo di carico.

| Caso da collaudare | Esito atteso |
|---|---|
| Stessa sigla per due gruppi o QR di risposta di un altro invito | Nessuna fusione, risposta respinta |
| Nuova persona con nome riservato | Nessun accesso al vecchio ruolo |
| Due voti simultanei diversi, poi reinvio dello stesso comando | Due voti totali |
| Host ricarica durante la notte | Fine controllata, nessun vincitore e nessuna ricostruzione dai soli ospiti |
| Host cambia app e ritorna | Tutti vedono pausa o attesa, nessuna sequenza arretrata di risvegli |
| G03 registro spento | Nessun testo salvato o richiesto |
| G03 registro attivo in 5 e in 6 | 15 e 12 voci rispettivamente, passi inclusi, filtro per persona e per giro |
| G03 “Forno”, poi “ FORNO ” da un altro posto | Seconda parola respinta, tempo residuo invariato |
| G03 stessa connessione dopo rivincita | Nuovo registro vuoto, opzione modificabile in lobby |
| G02 con 8 persone | Due lupi, una guardia, un veggente e quattro contadini. In modalità privata si svegliano solo i titolari della finestra |
| G02 strega salva una persona protetta | Pozione consumata, nessun morso efficace |
| G02 dispositivo senza API, segnale scaduto, doppia ricezione | Pannello ancora utilizzabile, nessun impulso tardivo o doppio |
| G02 discreto con un ruolo già morto | Durata e involucro della fase invariati, stessa cadenza per i vivi |
| G23 voto unanime e tentativo di osservare chi ha saltato | Nessun conteggio identificante o cronologia nominativa |
| G33 in 99, tre stalli | Spareggio finito e massimo 50 superstiti dopo uno spareggio a ranghi completi |
| G35 uscita e richiesta concorrente | Cerchio unico senza bersaglio duplicato |
| G55 due offerte sulla stessa tessera | Una sola accettata, conservazione di 3n tessere |

**Prove dal vivo.** Prima 3–6 persone, poi 8–12 con Android e iPhone insieme, infine 13–24 e tavoli numerosi. Rilevare tempo per entrare, scansioni fallite, turni saltati, durata, necessità di spiegare una regola e vittorie per fazione. Raccogliere solo conteggi volontari a fine test. Per Lupus ripetere una notte con telefoni in mano e una con telefoni sul tavolo, verificando se il rumore tradisce i ruoli. Non dichiarare una capienza TT verificata oltre l’ultimo gruppo provato.

<a id="pubblicazione"></a>

## Prima della pubblicazione

- I titoli sono provvisori. G02, G06, G08 e G09 conservano gli ID originali con i nomi di lavoro Lupi e contadini, Il mimetico, Notte di scambi e Sabotatori. Verificare disponibilità dei nomi e diritti su testi, immagini, suoni e mazzi. Le schede non rappresentano una verifica legale.
- Separare dati di gioco, preferenze locali e risorse pubbliche. A fine partita eliminare testi dei giocatori, registri, ruoli e disegni da tutte le viste e dalle code. Alla chiusura del tavolo invalidare i token e chiudere i canali. Non promettere cancellazione di screenshot o dati copiati da terzi. Valutare informativa, destinatari, minori e registri dell’hosting prima del rilascio.
- Verificare anche la leggibilità su schermi piccoli, in orizzontale, con zoom e tastiera aperta. Per ogni gioco pubblicare solo le modalità effettivamente collaudate. I nomi brevi, gli esempi e le durate restano modificabili dopo i test.

<a id="fonti"></a>

## Riferimenti per lo sviluppo

- [MDN · WebRTC e canali dati](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Using_data_channels) · [Raccolta dei candidati ICE](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/iceGatheringState) · [Accesso alla fotocamera](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).
- [MDN · Visibilità delle pagine e timer](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) · [W3C · WCAG 2.2](https://www.w3.org/TR/WCAG22/).
- [EUIPO · Verifica della disponibilità](https://www.euipo.europa.eu/it/trade-marks/before-applying/availability) · [Regolamento UE 2016/679, in particolare artt. 5 e 25](https://eur-lex.europa.eu/eli/reg/2016/679/oj?locale=it).

<a id="contenuti"></a>

## Specifiche editoriali

| Gioco | Incluso | Obiettivo del mazzo completo |
|---|---:|---:|
| G01, G02 | Preset e ruoli nelle schede | Nessuna carta editoriale necessaria |
| G03 | 50 parole | 300 con indizio, categoria e difficoltà |
| G06 | 10 griglie da 16 parole | 40 griglie |
| G22 | 100 categorie | 100 |
| G23 | 30 per tutti e 20 ragazzi | 200 per tutti e 200 ragazzi. Ulteriori 100 adulti solo dopo eventuale abilitazione |
| G24 | 30 frasi | 200 con livello |
| G33 | 60 dilemmi | 60 |

Ogni carta ha un identificatore stabile, gioco, livello e testo italiano. Fissare la versione del mazzo a inizio partita. Mescolare per tavolo senza reinserimento, escludere le carte già viste nella stessa serata fino a esaurimento, poi avvisare prima del riuso. Non riproporre subito l’ultima carta se esistono alternative. In G03 mantenere almeno cinque soluzioni plausibili per indizio. La difficoltà va da 1 a 3. Controllare frasi e ambiguità con revisori umani. Per i quiz archiviare anche fonte, unità, data di verifica e spiegazione. Mai mostrare l’identificativo della soluzione prima del risultato.

<a id="mazzi"></a>

## Mazzi di prova importabili

Il blocco seguente è un unico array JSON di 300 record. Estrarlo in `src/content/it/demo.json`. Filtrare per `game` e `level`, poi applicare la regola del mazzo. I numeri iniziali degli ID sono codici di gioco. Le frasi di G23 e G24 includono già il prefisso. I dati sono sufficienti per la prima prova di tutti gli otto giochi.

```json
[
  {"id":"G03-001","game":"G03","level":"tutti","word":"Ombrello","hint":"Lo dimentichi in giro","category":"Oggetti","difficulty":1},
  {"id":"G03-002","game":"G03","level":"tutti","word":"Aeroporto","hint":"Si controlla spesso l’ora","category":"Luoghi","difficulty":1},
  {"id":"G03-003","game":"G03","level":"tutti","word":"Squalo","hint":"Fa paura anche da lontano","category":"Animali","difficulty":1},
  {"id":"G03-004","game":"G03","level":"tutti","word":"Pizza","hint":"Una scelta per la compagnia","category":"Cibo","difficulty":1},
  {"id":"G03-005","game":"G03","level":"tutti","word":"Semaforo","hint":"A volte fa perdere tempo","category":"Città","difficulty":1},
  {"id":"G03-006","game":"G03","level":"tutti","word":"Ascensore","hint":"Silenzio tra sconosciuti","category":"Oggetti","difficulty":1},
  {"id":"G03-007","game":"G03","level":"tutti","word":"Specchio","hint":"Prima di uscire di casa","category":"Oggetti","difficulty":1},
  {"id":"G03-008","game":"G03","level":"tutti","word":"Biblioteca","hint":"Si abbassa la voce","category":"Luoghi","difficulty":1},
  {"id":"G03-009","game":"G03","level":"tutti","word":"Gelato","hint":"Si sceglie in fretta","category":"Cibo","difficulty":1},
  {"id":"G03-010","game":"G03","level":"tutti","word":"Treno","hint":"Può rovinarti i piani","category":"Viaggi","difficulty":1},
  {"id":"G03-011","game":"G03","level":"tutti","word":"Cuscino","hint":"Te ne accorgi se manca","category":"Casa","difficulty":1},
  {"id":"G03-012","game":"G03","level":"tutti","word":"Mercato","hint":"Tante voci insieme","category":"Luoghi","difficulty":1},
  {"id":"G03-013","game":"G03","level":"tutti","word":"Pinguino","hint":"Ha un modo di muoversi particolare","category":"Animali","difficulty":1},
  {"id":"G03-014","game":"G03","level":"tutti","word":"Piscina","hint":"Tutto pronto nella borsa","category":"Luoghi","difficulty":1},
  {"id":"G03-015","game":"G03","level":"tutti","word":"Chitarra","hint":"Una serata attorno al fuoco","category":"Musica","difficulty":1},
  {"id":"G03-016","game":"G03","level":"tutti","word":"Cioccolato","hint":"Una pausa gratificante","category":"Cibo","difficulty":1},
  {"id":"G03-017","game":"G03","level":"tutti","word":"Zaino","hint":"Si riempie troppo facilmente","category":"Oggetti","difficulty":1},
  {"id":"G03-018","game":"G03","level":"tutti","word":"Pallone","hint":"Basta poco per divertirsi","category":"Sport","difficulty":1},
  {"id":"G03-019","game":"G03","level":"tutti","word":"Gatto","hint":"Non sempre viene quando lo chiami","category":"Animali","difficulty":1},
  {"id":"G03-020","game":"G03","level":"tutti","word":"Orologio","hint":"Ci dai un’occhiata distratta","category":"Oggetti","difficulty":1},
  {"id":"G03-021","game":"G03","level":"tutti","word":"Candela","hint":"Cambia l’atmosfera","category":"Casa","difficulty":2},
  {"id":"G03-022","game":"G03","level":"tutti","word":"Finestra","hint":"Fa entrare qualcosa","category":"Casa","difficulty":2},
  {"id":"G03-023","game":"G03","level":"tutti","word":"Faro","hint":"Si nota di più la sera","category":"Viaggi","difficulty":2},
  {"id":"G03-024","game":"G03","level":"tutti","word":"Riccio","hint":"Meglio guardarlo da lontano","category":"Animali","difficulty":2},
  {"id":"G03-025","game":"G03","level":"tutti","word":"Cinema","hint":"C’è chi preferisce stare in fondo","category":"Luoghi","difficulty":2},
  {"id":"G03-026","game":"G03","level":"tutti","word":"Moneta","hint":"Può finire sotto il divano","category":"Oggetti","difficulty":2},
  {"id":"G03-027","game":"G03","level":"tutti","word":"Tenda","hint":"Se c’è vento si complica","category":"Oggetti","difficulty":2},
  {"id":"G03-028","game":"G03","level":"tutti","word":"Caffè","hint":"Divide le opinioni dopo cena","category":"Bevande","difficulty":2},
  {"id":"G03-029","game":"G03","level":"tutti","word":"Tastiera","hint":"Si usa anche senza guardare","category":"Tecnologia","difficulty":2},
  {"id":"G03-030","game":"G03","level":"tutti","word":"Ponte","hint":"Accorcia il viaggio","category":"Città","difficulty":2},
  {"id":"G03-031","game":"G03","level":"tutti","word":"Clessidra","hint":"La osservi mentre aspetti","category":"Oggetti","difficulty":2},
  {"id":"G03-032","game":"G03","level":"tutti","word":"Panchina","hint":"Un posto per due o più","category":"Città","difficulty":2},
  {"id":"G03-033","game":"G03","level":"tutti","word":"Valigia","hint":"Prepara la partenza","category":"Viaggi","difficulty":2},
  {"id":"G03-034","game":"G03","level":"tutti","word":"Vulcano","hint":"Una forza che può restare nascosta","category":"Natura","difficulty":2},
  {"id":"G03-035","game":"G03","level":"tutti","word":"Bussola","hint":"Serve quando hai un dubbio","category":"Viaggi","difficulty":2},
  {"id":"G03-036","game":"G03","level":"tutti","word":"Carnevale","hint":"Per una volta puoi esagerare","category":"Eventi","difficulty":2},
  {"id":"G03-037","game":"G03","level":"tutti","word":"Cascata","hint":"La senti prima di vederla","category":"Natura","difficulty":2},
  {"id":"G03-038","game":"G03","level":"tutti","word":"Bicicletta","hint":"All’inizio è difficile","category":"Sport","difficulty":2},
  {"id":"G03-039","game":"G03","level":"tutti","word":"Magnete","hint":"A volte si mette in mostra","category":"Oggetti","difficulty":2},
  {"id":"G03-040","game":"G03","level":"tutti","word":"Labirinto","hint":"Sembra più semplice da fuori","category":"Luoghi","difficulty":2},
  {"id":"G03-041","game":"G03","level":"tutti","word":"Eco","hint":"Ritorna quando meno te lo aspetti","category":"Fenomeni","difficulty":3},
  {"id":"G03-042","game":"G03","level":"tutti","word":"Ritardo","hint":"Un messaggio può rimediare","category":"Situazioni","difficulty":3},
  {"id":"G03-043","game":"G03","level":"tutti","word":"Equilibrio","hint":"Si può perdere in un attimo","category":"Idee","difficulty":3},
  {"id":"G03-044","game":"G03","level":"tutti","word":"Nostalgia","hint":"Può arrivare con un profumo","category":"Emozioni","difficulty":3},
  {"id":"G03-045","game":"G03","level":"tutti","word":"Coincidenza","hint":"Ti fa raccontare una storia","category":"Situazioni","difficulty":3},
  {"id":"G03-046","game":"G03","level":"tutti","word":"Promessa","hint":"È più facile a parole","category":"Idee","difficulty":3},
  {"id":"G03-047","game":"G03","level":"tutti","word":"Confine","hint":"Può essere invisibile","category":"Idee","difficulty":3},
  {"id":"G03-048","game":"G03","level":"tutti","word":"Fretta","hint":"Rende tutto più complicato","category":"Situazioni","difficulty":3},
  {"id":"G03-049","game":"G03","level":"tutti","word":"Sorpresa","hint":"Serve un po’ di preparazione","category":"Emozioni","difficulty":3},
  {"id":"G03-050","game":"G03","level":"tutti","word":"Silenzio","hint":"C’è chi non lo sopporta","category":"Situazioni","difficulty":3},
  {"id":"G06-001","game":"G06","level":"tutti","theme":"Animali","words":["Lontra","Tigre","Gatto","Volpe","Corvo","Cane","Orso","Koala","Panda","Gufo","Leone","Lupo","Delfino","Zebra","Riccio","Foca"]},
  {"id":"G06-002","game":"G06","level":"tutti","theme":"In cucina","words":["Forno","Spugna","Mestolo","Coltello","Tazza","Forchetta","Frigo","Colino","Mattarello","Padella","Tagliere","Bilancia","Pentola","Coperchio","Piatto","Grembiule"]},
  {"id":"G06-003","game":"G06","level":"tutti","theme":"Vacanze","words":["Valigia","Treno","Campeggio","Mappa","Passaporto","Albergo","Porto","Guida","Museo","Biglietto","Cartolina","Montagna","Spiaggia","Fotografia","Taxi","Tenda"]},
  {"id":"G06-004","game":"G06","level":"tutti","theme":"Strumenti musicali","words":["Pianoforte","Basso","Arpa","Violino","Tromba","Flauto","Tamburo","Chitarra","Ukulele","Oboe","Clarinetto","Batteria","Viola","Organo","Armonica","Banjo"]},
  {"id":"G06-005","game":"G06","level":"tutti","theme":"Sport","words":["Calcio","Tennis","Nuoto","Scherma","Sci","Pallavolo","Basket","Ciclismo","Atletica","Pugilato","Canottaggio","Judo","Golf","Pattinaggio","Arrampicata","Rugby"]},
  {"id":"G06-006","game":"G06","level":"tutti","theme":"Città","words":["Piazza","Viale","Parco","Stadio","Scuola","Ponte","Stazione","Teatro","Fontana","Mercato","Edicola","Palazzo","Rotonda","Bar","Parcheggio","Duomo"]},
  {"id":"G06-007","game":"G06","level":"tutti","theme":"Cielo","words":["Luna","Sole","Stella","Cometa","Aereo","Rondine","Nuvola","Arcobaleno","Aquilone","Fulmine","Nebbia","Pianeta","Elicottero","Mongolfiera","Satellite","Aurora"]},
  {"id":"G06-008","game":"G06","level":"tutti","theme":"Mestieri","words":["Giudice","Pilota","Cuoco","Architetto","Sarto","Medico","Fornaio","Autista","Attore","Pittore","Giardiniere","Musicista","Barista","Insegnante","Fotografo","Pompiere"]},
  {"id":"G06-009","game":"G06","level":"tutti","theme":"Colori","words":["Blu","Viola","Rosa","Verde","Rosso","Nero","Bianco","Grigio","Turchese","Beige","Arancione","Giallo","Marrone","Ocra","Indaco","Argento"]},
  {"id":"G06-010","game":"G06","level":"tutti","theme":"Nel bosco","words":["Pino","Cervo","Ruscello","Fungo","Radice","Sentiero","Quercia","Muschio","Radura","Pigna","Tronco","Gufo","Scoiattolo","Foglia","Ghianda","Castagna"]},
  {"id":"G22-001","game":"G22","level":"tutti","category":"Cose che si trovano in frigo"},
  {"id":"G22-002","game":"G22","level":"tutti","category":"Oggetti con una ruota"},
  {"id":"G22-003","game":"G22","level":"tutti","category":"Frutti che crescono sugli alberi"},
  {"id":"G22-004","game":"G22","level":"tutti","category":"Nomi di persona che iniziano per M"},
  {"id":"G22-005","game":"G22","level":"tutti","category":"Posti in cui si fa la fila"},
  {"id":"G22-006","game":"G22","level":"tutti","category":"Prodotti venduti a peso"},
  {"id":"G22-007","game":"G22","level":"tutti","category":"Cose che si dimenticano in albergo"},
  {"id":"G22-008","game":"G22","level":"tutti","category":"Animali con la coda"},
  {"id":"G22-009","game":"G22","level":"tutti","category":"Oggetti in una cartoleria"},
  {"id":"G22-010","game":"G22","level":"tutti","category":"Passatempi per una giornata di pioggia"},
  {"id":"G22-011","game":"G22","level":"tutti","category":"Cose che fanno rumore di notte"},
  {"id":"G22-012","game":"G22","level":"tutti","category":"Gusti di gelato"},
  {"id":"G22-013","game":"G22","level":"tutti","category":"Strumenti musicali"},
  {"id":"G22-014","game":"G22","level":"tutti","category":"Cose che si possono piegare"},
  {"id":"G22-015","game":"G22","level":"tutti","category":"Cose che si portano in spiaggia"},
  {"id":"G22-016","game":"G22","level":"tutti","category":"Città italiane"},
  {"id":"G22-017","game":"G22","level":"tutti","category":"Mestieri in uniforme"},
  {"id":"G22-018","game":"G22","level":"tutti","category":"Cose che si trovano sotto il letto"},
  {"id":"G22-019","game":"G22","level":"tutti","category":"Frasi per chiudere una telefonata"},
  {"id":"G22-020","game":"G22","level":"tutti","category":"Oggetti che hanno un tappo"},
  {"id":"G22-021","game":"G22","level":"tutti","category":"Cose che si gonfiano"},
  {"id":"G22-022","game":"G22","level":"tutti","category":"Piante da balcone"},
  {"id":"G22-023","game":"G22","level":"tutti","category":"Cibi che si possono mangiare con le mani"},
  {"id":"G22-024","game":"G22","level":"tutti","category":"Nazioni europee"},
  {"id":"G22-025","game":"G22","level":"tutti","category":"Animali che depongono uova"},
  {"id":"G22-026","game":"G22","level":"tutti","category":"Cose che scottano"},
  {"id":"G22-027","game":"G22","level":"tutti","category":"Motivi per perdere il treno"},
  {"id":"G22-028","game":"G22","level":"tutti","category":"Oggetti che stanno in una tasca"},
  {"id":"G22-029","game":"G22","level":"tutti","category":"Nomi da dare a un gatto"},
  {"id":"G22-030","game":"G22","level":"tutti","category":"Cose che si possono collezionare"},
  {"id":"G22-031","game":"G22","level":"tutti","category":"Personaggi delle fiabe tradizionali"},
  {"id":"G22-032","game":"G22","level":"tutti","category":"Cose che galleggiano"},
  {"id":"G22-033","game":"G22","level":"tutti","category":"Parti di una bicicletta"},
  {"id":"G22-034","game":"G22","level":"tutti","category":"Sport che si praticano all’aperto"},
  {"id":"G22-035","game":"G22","level":"tutti","category":"Cose che vengono vendute in coppia"},
  {"id":"G22-036","game":"G22","level":"tutti","category":"Oggetti con un manico"},
  {"id":"G22-037","game":"G22","level":"tutti","category":"Posti dove bisogna fare silenzio"},
  {"id":"G22-038","game":"G22","level":"tutti","category":"Cose appese al muro"},
  {"id":"G22-039","game":"G22","level":"tutti","category":"Scuse per rimandare le pulizie"},
  {"id":"G22-040","game":"G22","level":"tutti","category":"Animali con le ali"},
  {"id":"G22-041","game":"G22","level":"tutti","category":"Cose che compri in panetteria"},
  {"id":"G22-042","game":"G22","level":"tutti","category":"Cose che si aprono con una chiave"},
  {"id":"G22-043","game":"G22","level":"tutti","category":"Paesi che hanno una costa"},
  {"id":"G22-044","game":"G22","level":"tutti","category":"Oggetti in un astuccio"},
  {"id":"G22-045","game":"G22","level":"tutti","category":"Cose che hanno un numero"},
  {"id":"G22-046","game":"G22","level":"tutti","category":"Tipi di pasta"},
  {"id":"G22-047","game":"G22","level":"tutti","category":"Oggetti che usano pile"},
  {"id":"G22-048","game":"G22","level":"tutti","category":"Cose che si possono affittare"},
  {"id":"G22-049","game":"G22","level":"tutti","category":"Cose che portano fortuna secondo la tradizione"},
  {"id":"G22-050","game":"G22","level":"tutti","category":"Ingredienti di una torta"},
  {"id":"G22-051","game":"G22","level":"tutti","category":"Oggetti utili in campeggio"},
  {"id":"G22-052","game":"G22","level":"tutti","category":"Cose che si misurano in metri"},
  {"id":"G22-053","game":"G22","level":"tutti","category":"Luoghi in cui si compra un biglietto"},
  {"id":"G22-054","game":"G22","level":"tutti","category":"Cose che si possono perdere"},
  {"id":"G22-055","game":"G22","level":"tutti","category":"Soprannomi per un pirata"},
  {"id":"G22-056","game":"G22","level":"tutti","category":"Cose che si vedono dal finestrino"},
  {"id":"G22-057","game":"G22","level":"tutti","category":"Nomi che finiscono per A"},
  {"id":"G22-058","game":"G22","level":"tutti","category":"Cose che si trovano in una piazza"},
  {"id":"G22-059","game":"G22","level":"tutti","category":"Pietanze da picnic"},
  {"id":"G22-060","game":"G22","level":"tutti","category":"Oggetti di vetro"},
  {"id":"G22-061","game":"G22","level":"tutti","category":"Cose che rotolano"},
  {"id":"G22-062","game":"G22","level":"tutti","category":"Azioni da fare appena svegli"},
  {"id":"G22-063","game":"G22","level":"tutti","category":"Animali più piccoli di un gatto"},
  {"id":"G22-064","game":"G22","level":"tutti","category":"Cose che si possono dipingere"},
  {"id":"G22-065","game":"G22","level":"tutti","category":"Oggetti in una sala d’attesa"},
  {"id":"G22-066","game":"G22","level":"tutti","category":"Tipi di cappello"},
  {"id":"G22-067","game":"G22","level":"tutti","category":"Cose da portare in montagna"},
  {"id":"G22-068","game":"G22","level":"tutti","category":"Cose che profumano"},
  {"id":"G22-069","game":"G22","level":"tutti","category":"Oggetti che si possono accordare"},
  {"id":"G22-070","game":"G22","level":"tutti","category":"Parole che iniziano per TR"},
  {"id":"G22-071","game":"G22","level":"tutti","category":"Cose che si mettono in una scatola"},
  {"id":"G22-072","game":"G22","level":"tutti","category":"Cose che illuminano una stanza"},
  {"id":"G22-073","game":"G22","level":"tutti","category":"Giochi che si fanno in cortile"},
  {"id":"G22-074","game":"G22","level":"tutti","category":"Piccoli disastri in cucina"},
  {"id":"G22-075","game":"G22","level":"tutti","category":"Veicoli senza motore"},
  {"id":"G22-076","game":"G22","level":"tutti","category":"Luoghi dove si può leggere"},
  {"id":"G22-077","game":"G22","level":"tutti","category":"Cose che si attaccano"},
  {"id":"G22-078","game":"G22","level":"tutti","category":"Cose che cambiano colore"},
  {"id":"G22-079","game":"G22","level":"tutti","category":"Cose che si mettono sul pane"},
  {"id":"G22-080","game":"G22","level":"tutti","category":"Regali che stanno in una busta"},
  {"id":"G22-081","game":"G22","level":"tutti","category":"Cose che hanno una cerniera"},
  {"id":"G22-082","game":"G22","level":"tutti","category":"Cose visibili nel cielo"},
  {"id":"G22-083","game":"G22","level":"tutti","category":"Frasi che si sentono allo stadio"},
  {"id":"G22-084","game":"G22","level":"tutti","category":"Cose che si possono riparare"},
  {"id":"G22-085","game":"G22","level":"tutti","category":"Cose che si fanno in ascensore"},
  {"id":"G22-086","game":"G22","level":"tutti","category":"Cose che si trovano in un parco"},
  {"id":"G22-087","game":"G22","level":"tutti","category":"Animali che vivono in gruppo"},
  {"id":"G22-088","game":"G22","level":"tutti","category":"Materie scolastiche"},
  {"id":"G22-089","game":"G22","level":"tutti","category":"Cose che si possono impilare"},
  {"id":"G22-090","game":"G22","level":"tutti","category":"Oggetti che possono essere telecomandati"},
  {"id":"G22-091","game":"G22","level":"tutti","category":"Cose che si ordinano al bar"},
  {"id":"G22-092","game":"G22","level":"tutti","category":"Motivi per cambiare strada"},
  {"id":"G22-093","game":"G22","level":"tutti","category":"Oggetti che si usano con due mani"},
  {"id":"G22-094","game":"G22","level":"tutti","category":"Cose che puoi costruire con la carta"},
  {"id":"G22-095","game":"G22","level":"tutti","category":"Situazioni in cui si applaude"},
  {"id":"G22-096","game":"G22","level":"tutti","category":"Cose che si fanno in stazione"},
  {"id":"G22-097","game":"G22","level":"tutti","category":"Cose che possono contenere acqua"},
  {"id":"G22-098","game":"G22","level":"tutti","category":"Modi di salutare"},
  {"id":"G22-099","game":"G22","level":"tutti","category":"Parole che contengono una doppia"},
  {"id":"G22-100","game":"G22","level":"tutti","category":"Cose che si trovano in una soffitta"},
  {"id":"G23-001","game":"G23","level":"tutti","text":"Non ho mai finto di capire una battuta."},
  {"id":"G23-002","game":"G23","level":"tutti","text":"Non ho mai salutato qualcuno che salutava un’altra persona."},
  {"id":"G23-003","game":"G23","level":"tutti","text":"Non ho mai cercato il telefono mentre lo avevo in mano."},
  {"id":"G23-004","game":"G23","level":"tutti","text":"Non ho mai dato un nome a un oggetto."},
  {"id":"G23-005","game":"G23","level":"tutti","text":"Non ho mai sbagliato fermata perché ero distratto."},
  {"id":"G23-006","game":"G23","level":"tutti","text":"Non ho mai riso prima di riuscire a finire una storia."},
  {"id":"G23-007","game":"G23","level":"tutti","text":"Non ho mai preparato una valigia il giorno stesso della partenza."},
  {"id":"G23-008","game":"G23","level":"tutti","text":"Non ho mai mangiato la colazione a cena."},
  {"id":"G23-009","game":"G23","level":"tutti","text":"Non ho mai inventato le parole di una canzone."},
  {"id":"G23-010","game":"G23","level":"tutti","text":"Non ho mai preso la porta dalla parte sbagliata."},
  {"id":"G23-011","game":"G23","level":"tutti","text":"Non ho mai fatto una foto al parcheggio per ritrovare la macchina."},
  {"id":"G23-012","game":"G23","level":"tutti","text":"Non ho mai iniziato un libro dalla fine."},
  {"id":"G23-013","game":"G23","level":"tutti","text":"Non ho mai dimenticato cosa volevo appena entrato in una stanza."},
  {"id":"G23-014","game":"G23","level":"tutti","text":"Non ho mai parlato con un animale come se potesse rispondermi."},
  {"id":"G23-015","game":"G23","level":"tutti","text":"Non ho mai guardato due volte lo stesso film nella stessa giornata."},
  {"id":"G23-016","game":"G23","level":"tutti","text":"Non ho mai messo due calzini diversi senza accorgermene."},
  {"id":"G23-017","game":"G23","level":"tutti","text":"Non ho mai comprato un regalo per poi tenerlo."},
  {"id":"G23-018","game":"G23","level":"tutti","text":"Non ho mai ripetuto una conversazione immaginaria sotto la doccia."},
  {"id":"G23-019","game":"G23","level":"tutti","text":"Non ho mai portato un ombrello senza incontrare una goccia di pioggia."},
  {"id":"G23-020","game":"G23","level":"tutti","text":"Non ho mai lasciato raffreddare una bevanda per dimenticanza."},
  {"id":"G23-021","game":"G23","level":"tutti","text":"Non ho mai tentato di aprire la porta sbagliata."},
  {"id":"G23-022","game":"G23","level":"tutti","text":"Non ho mai scattato una foto mossa che mi piaceva lo stesso."},
  {"id":"G23-023","game":"G23","level":"tutti","text":"Non ho mai dato indicazioni e poi avuto un dubbio sulla strada."},
  {"id":"G23-024","game":"G23","level":"tutti","text":"Non ho mai usato un oggetto come microfono."},
  {"id":"G23-025","game":"G23","level":"tutti","text":"Non ho mai fatto una lista e poi dimenticato di consultarla."},
  {"id":"G23-026","game":"G23","level":"tutti","text":"Non ho mai aspettato che il tempo sul microonde arrivasse esattamente a zero."},
  {"id":"G23-027","game":"G23","level":"tutti","text":"Non ho mai fatto amicizia durante una lunga attesa."},
  {"id":"G23-028","game":"G23","level":"tutti","text":"Non ho mai scelto un piatto solo perché aveva un bel nome."},
  {"id":"G23-029","game":"G23","level":"tutti","text":"Non ho mai riso a un mio stesso messaggio."},
  {"id":"G23-030","game":"G23","level":"tutti","text":"Non ho mai riconosciuto un posto da un particolare minuscolo."},
  {"id":"G23r-001","game":"G23","level":"ragazzi","text":"Non ho mai riscritto lo stesso messaggio cinque volte."},
  {"id":"G23r-002","game":"G23","level":"ragazzi","text":"Non ho mai pensato al nome del gruppo più che al progetto."},
  {"id":"G23r-003","game":"G23","level":"ragazzi","text":"Non ho mai portato il quaderno giusto nel giorno sbagliato."},
  {"id":"G23r-004","game":"G23","level":"ragazzi","text":"Non ho mai imparato una frase in un’altra lingua da una serie."},
  {"id":"G23r-005","game":"G23","level":"ragazzi","text":"Non ho mai fatto una maratona di episodi senza accorgermene."},
  {"id":"G23r-006","game":"G23","level":"ragazzi","text":"Non ho mai cambiato sfondo del telefono tre volte in un giorno."},
  {"id":"G23r-007","game":"G23","level":"ragazzi","text":"Non ho mai organizzato un’uscita che è rimasta solo nella chat."},
  {"id":"G23r-008","game":"G23","level":"ragazzi","text":"Non ho mai usato uno sticker al posto di una risposta seria."},
  {"id":"G23r-009","game":"G23","level":"ragazzi","text":"Non ho mai preparato la presentazione meglio del discorso."},
  {"id":"G23r-010","game":"G23","level":"ragazzi","text":"Non ho mai lasciato un gioco in pausa per andare a cena."},
  {"id":"G23r-011","game":"G23","level":"ragazzi","text":"Non ho mai tenuto una foto di appunti senza mai riaprirla."},
  {"id":"G23r-012","game":"G23","level":"ragazzi","text":"Non ho mai sbagliato aula seguendo gli altri."},
  {"id":"G23r-013","game":"G23","level":"ragazzi","text":"Non ho mai iniziato un hobby dopo aver visto un video."},
  {"id":"G23r-014","game":"G23","level":"ragazzi","text":"Non ho mai creato una playlist per un viaggio non ancora deciso."},
  {"id":"G23r-015","game":"G23","level":"ragazzi","text":"Non ho mai usato un soprannome più a lungo del previsto."},
  {"id":"G23r-016","game":"G23","level":"ragazzi","text":"Non ho mai passato più tempo a scegliere un avatar che a giocare."},
  {"id":"G23r-017","game":"G23","level":"ragazzi","text":"Non ho mai scoperto un artista grazie a un amico."},
  {"id":"G23r-018","game":"G23","level":"ragazzi","text":"Non ho mai registrato un messaggio vocale per poi cancellarlo."},
  {"id":"G23r-019","game":"G23","level":"ragazzi","text":"Non ho mai riconosciuto un compagno solo dal suo zaino."},
  {"id":"G23r-020","game":"G23","level":"ragazzi","text":"Non ho mai studiato un argomento per poi spiegarlo a tutti."},
  {"id":"G24-001","game":"G24","level":"tutti","text":"Chi è più probabile che si presenti in stazione con un’ora di anticipo?"},
  {"id":"G24-002","game":"G24","level":"tutti","text":"Chi è più probabile che dia un nome a ogni pianta di casa?"},
  {"id":"G24-003","game":"G24","level":"tutti","text":"Chi è più probabile che riesca a organizzare una gita in dieci minuti?"},
  {"id":"G24-004","game":"G24","level":"tutti","text":"Chi è più probabile che diventi amico del vicino di posto in treno?"},
  {"id":"G24-005","game":"G24","level":"tutti","text":"Chi è più probabile che costruisca un mobile senza leggere le istruzioni?"},
  {"id":"G24-006","game":"G24","level":"tutti","text":"Chi è più probabile che conosca una scorciatoia più lunga della strada normale?"},
  {"id":"G24-007","game":"G24","level":"tutti","text":"Chi è più probabile che apra un chiosco sulla spiaggia?"},
  {"id":"G24-008","game":"G24","level":"tutti","text":"Chi è più probabile che vinca una gara di imitazioni?"},
  {"id":"G24-009","game":"G24","level":"tutti","text":"Chi è più probabile che tenga uno snack di riserva nello zaino?"},
  {"id":"G24-010","game":"G24","level":"tutti","text":"Chi è più probabile che riconosca una canzone dalla prima nota?"},
  {"id":"G24-011","game":"G24","level":"tutti","text":"Chi è più probabile che finisca per fare da guida turistica al gruppo?"},
  {"id":"G24-012","game":"G24","level":"tutti","text":"Chi è più probabile che porti un gioco da tavolo anche in campeggio?"},
  {"id":"G24-013","game":"G24","level":"tutti","text":"Chi è più probabile che si ricordi il compleanno di tutti?"},
  {"id":"G24-014","game":"G24","level":"tutti","text":"Chi è più probabile che impari una nuova lingua per un viaggio di tre giorni?"},
  {"id":"G24-015","game":"G24","level":"tutti","text":"Chi è più probabile che trovi un oggetto perso da mesi?"},
  {"id":"G24-016","game":"G24","level":"tutti","text":"Chi è più probabile che inventi una tradizione per la compagnia?"},
  {"id":"G24-017","game":"G24","level":"tutti","text":"Chi è più probabile che fotografi ogni piatto prima di mangiare?"},
  {"id":"G24-018","game":"G24","level":"tutti","text":"Chi è più probabile che vinca una gara di castelli di sabbia?"},
  {"id":"G24-019","game":"G24","level":"tutti","text":"Chi è più probabile che scopra un passaggio segreto in un museo?"},
  {"id":"G24-020","game":"G24","level":"tutti","text":"Chi è più probabile che convinca tutti a prendere il dolce?"},
  {"id":"G24-021","game":"G24","level":"tutti","text":"Chi è più probabile che prepari un itinerario con le pause già segnate?"},
  {"id":"G24-022","game":"G24","level":"tutti","text":"Chi è più probabile che diventi il fotografo ufficiale della serata?"},
  {"id":"G24-023","game":"G24","level":"tutti","text":"Chi è più probabile che inventi un soprannome che rimane per anni?"},
  {"id":"G24-024","game":"G24","level":"tutti","text":"Chi è più probabile che capisca subito il finale di un giallo?"},
  {"id":"G24-025","game":"G24","level":"tutti","text":"Chi è più probabile che metta in ordine la libreria per colore?"},
  {"id":"G24-026","game":"G24","level":"tutti","text":"Chi è più probabile che parta per un viaggio con un solo zaino?"},
  {"id":"G24-027","game":"G24","level":"tutti","text":"Chi è più probabile che si iscriva a un corso di ceramica per curiosità?"},
  {"id":"G24-028","game":"G24","level":"tutti","text":"Chi è più probabile che abbia sempre un caricatore da prestare?"},
  {"id":"G24-029","game":"G24","level":"tutti","text":"Chi è più probabile che faccia partire un applauso senza un motivo preciso?"},
  {"id":"G24-030","game":"G24","level":"tutti","text":"Chi è più probabile che si svegli presto per vedere l’alba in vacanza?"},
  {"id":"G33-001","game":"G33","level":"tutti","a":"Mare","b":"Montagna"},
  {"id":"G33-002","game":"G33","level":"tutti","a":"Alba","b":"Tramonto"},
  {"id":"G33-003","game":"G33","level":"tutti","a":"Dolce","b":"Salato"},
  {"id":"G33-004","game":"G33","level":"tutti","a":"Passato","b":"Futuro"},
  {"id":"G33-005","game":"G33","level":"tutti","a":"Cane","b":"Gatto"},
  {"id":"G33-006","game":"G33","level":"tutti","a":"Città","b":"Campagna"},
  {"id":"G33-007","game":"G33","level":"tutti","a":"Cinema","b":"Concerto"},
  {"id":"G33-008","game":"G33","level":"tutti","a":"Treno","b":"Aereo"},
  {"id":"G33-009","game":"G33","level":"tutti","a":"Tè","b":"Caffè"},
  {"id":"G33-010","game":"G33","level":"tutti","a":"Estate","b":"Inverno"},
  {"id":"G33-011","game":"G33","level":"tutti","a":"Pioggia","b":"Neve"},
  {"id":"G33-012","game":"G33","level":"tutti","a":"Pizza","b":"Hamburger"},
  {"id":"G33-013","game":"G33","level":"tutti","a":"Gelato","b":"Torta"},
  {"id":"G33-014","game":"G33","level":"tutti","a":"Museo","b":"Parco"},
  {"id":"G33-015","game":"G33","level":"tutti","a":"Libro","b":"Film"},
  {"id":"G33-016","game":"G33","level":"tutti","a":"Mattina","b":"Sera"},
  {"id":"G33-017","game":"G33","level":"tutti","a":"Pasta","b":"Gnocchi"},
  {"id":"G33-018","game":"G33","level":"tutti","a":"Bicicletta","b":"Monopattino"},
  {"id":"G33-019","game":"G33","level":"tutti","a":"Oro","b":"Argento"},
  {"id":"G33-020","game":"G33","level":"tutti","a":"Rosso","b":"Blu"},
  {"id":"G33-021","game":"G33","level":"tutti","a":"Volo","b":"Invisibilità"},
  {"id":"G33-022","game":"G33","level":"tutti","a":"Ordine","b":"Caos"},
  {"id":"G33-023","game":"G33","level":"tutti","a":"Messaggio","b":"Telefonata"},
  {"id":"G33-024","game":"G33","level":"tutti","a":"Festa in casa","b":"Picnic"},
  {"id":"G33-025","game":"G33","level":"tutti","a":"Scoperta","b":"Invenzione"},
  {"id":"G33-026","game":"G33","level":"tutti","a":"Foresta","b":"Deserto"},
  {"id":"G33-027","game":"G33","level":"tutti","a":"Passeggiata","b":"Nuotata"},
  {"id":"G33-028","game":"G33","level":"tutti","a":"Antipasto","b":"Dessert"},
  {"id":"G33-029","game":"G33","level":"tutti","a":"Appunti a mano","b":"Appunti digitali"},
  {"id":"G33-030","game":"G33","level":"tutti","a":"Gioco di carte","b":"Gioco di parole"},
  {"id":"G33-031","game":"G33","level":"tutti","a":"Avventura","b":"Commedia"},
  {"id":"G33-032","game":"G33","level":"tutti","a":"Piano dettagliato","b":"Improvvisazione"},
  {"id":"G33-033","game":"G33","level":"tutti","a":"Cucina","b":"Giardinaggio"},
  {"id":"G33-034","game":"G33","level":"tutti","a":"Cioccolato fondente","b":"Cioccolato al latte"},
  {"id":"G33-035","game":"G33","level":"tutti","a":"Viaggio breve spesso","b":"Viaggio lungo una volta"},
  {"id":"G33-036","game":"G33","level":"tutti","a":"Cielo stellato","b":"Città illuminata"},
  {"id":"G33-037","game":"G33","level":"tutti","a":"Finestrino","b":"Corridoio"},
  {"id":"G33-038","game":"G33","level":"tutti","a":"Fuoco di camino","b":"Brezza marina"},
  {"id":"G33-039","game":"G33","level":"tutti","a":"Pranzo lungo","b":"Cena lunga"},
  {"id":"G33-040","game":"G33","level":"tutti","a":"Foto","b":"Video"},
  {"id":"G33-041","game":"G33","level":"tutti","a":"Poter volare piano","b":"Poter correre velocissimo"},
  {"id":"G33-042","game":"G33","level":"tutti","a":"Barca a vela","b":"Camper"},
  {"id":"G33-043","game":"G33","level":"tutti","a":"Cuffie","b":"Altoparlanti"},
  {"id":"G33-044","game":"G33","level":"tutti","a":"Pianoforte","b":"Chitarra"},
  {"id":"G33-045","game":"G33","level":"tutti","a":"Una settimana senza serie","b":"Una settimana senza giochi"},
  {"id":"G33-046","game":"G33","level":"tutti","a":"Strada panoramica","b":"Strada veloce"},
  {"id":"G33-047","game":"G33","level":"tutti","a":"Tuffo","b":"Entrata graduale"},
  {"id":"G33-048","game":"G33","level":"tutti","a":"Regalo a sorpresa","b":"Regalo scelto"},
  {"id":"G33-049","game":"G33","level":"tutti","a":"Dire la prima parola","b":"Dire l’ultima parola"},
  {"id":"G33-050","game":"G33","level":"tutti","a":"Fare domande","b":"Dare risposte"},
  {"id":"G33-051","game":"G33","level":"tutti","a":"Popcorn","b":"Patatine"},
  {"id":"G33-052","game":"G33","level":"tutti","a":"Castello","b":"Casa sull’albero"},
  {"id":"G33-053","game":"G33","level":"tutti","a":"Sapere tutte le lingue","b":"Suonare ogni strumento"},
  {"id":"G33-054","game":"G33","level":"tutti","a":"Mappa cartacea","b":"Indicazioni a voce"},
  {"id":"G33-055","game":"G33","level":"tutti","a":"Torneo a squadre","b":"Sfida individuale"},
  {"id":"G33-056","game":"G33","level":"tutti","a":"Colazione a letto","b":"Cena in terrazza"},
  {"id":"G33-057","game":"G33","level":"tutti","a":"Vivere vicino a un lago","b":"Vivere vicino a un bosco"},
  {"id":"G33-058","game":"G33","level":"tutti","a":"Più tempo libero","b":"Più energia"},
  {"id":"G33-059","game":"G33","level":"tutti","a":"Un giorno lunghissimo","b":"Due giorni corti"},
  {"id":"G33-060","game":"G33","level":"tutti","a":"Essere il capitano","b":"Essere la sorpresa"}
]
```
