/** Ogni gioco in tre mosse, per chi vuole cominciare subito, e in quanti rende davvero. Il resto sta in guide.ts. */
export type Brief = {
  do: [string, string, string];
  win: string;
  /** Da quante a quante persone rende al meglio. */
  top: [number, number];
  /** Che cosa cambia se siete di meno o di più. */
  few?: string;
  many?: string;
};
const b = (top: [number, number], d: [string, string, string], win: string, few?: string, many?: string): Brief => ({ do: d, win, top, few, many });

export const BRIEF: Record<string, Brief> = {
  G01: b([8, 14], ["Guarda la tua carta e siediti in cerchio.", "Il killer elimina con l'occhiolino.", "Il detective accusa quando è sicuro."], "Il detective accusa il killer, o il killer elimina tutti prima.", "In pochi si capisce subito chi è.", "In tanti non vi vedete tutti in faccia."),
  G02: b([8, 16], ["Di notte i lupi scelgono una vittima.", "Di giorno discutete e accusate.", "Votate chi mandare fuori."], "Il villaggio elimina i lupi, o i lupi restano in parità.", "Sotto gli 8 ci sono pochi ruoli e finisce presto.", "La partita diventa lunga e chi esce aspetta."),
  G03: b([5, 8], ["Tutti vedono la parola, l'impostore solo un indizio.", "Dite a turno una parola che c'entra.", "Votate chi secondo voi non la sa."], "Trovate l'impostore. Lui vince se la scampa o indovina la parola.", "In 3 o 4 gli indizi sono pochi e si va a caso.", "I giri diventano lunghi."),
  G04: b([6, 9], ["Ognuno ha una parola. Qualcuno ne ha una simile.", "Descrivila senza dirla.", "Votate chi sembra diverso."], "La maggioranza elimina chi ha l'altra parola.", "In 4 o 5 manca l'uomo in bianco e dura poco.", "I giri diventano lunghi."),
  G05: b([5, 7], ["Tutti sanno dove siete, tranne la spia.", "Fatevi domande a vicenda.", "Accusate, o la spia dice il luogo."], "Smascherate la spia prima che capisca dove siete.", "In 4 la spia si trova quasi subito."),
  G06: b([5, 7], ["Sedici parole in vista, una è quella segreta.", "Dite una parola a testa, veloci.", "Votate chi non la sapeva."], "Trovate il mimetico, che può ancora indovinare la parola.", "In 3 o 4 il mimetico ha poco dietro cui nascondersi."),
  G07: b([5, 8], ["Tutti rispondono a una domanda. Uno ne ha un'altra.", "Si leggono le risposte e ognuno si giustifica.", "Votate chi aveva la domanda sbagliata."], "Trovate chi rispondeva ad altro.", "In 4 la risposta strana salta subito all'occhio.", "Le risposte da commentare diventano tante."),
  G08: b([5, 8], ["Guarda il tuo ruolo.", "Di notte qualcuno scambia le carte.", "Al mattino discutete e votate una volta sola."], "Il villaggio colpisce almeno un lupo.", "In 3 o 4 ci sono pochi scambi da ricostruire.", "Si parla uno sopra l'altro."),
  G09: b([7, 10], ["Chi comanda propone una squadra.", "Votate se mandarla in missione.", "In missione le spie possono sabotare."], "Tre missioni riuscite alla resistenza, tre fallite alle spie.", "In 5 o 6 le spie sono due e hanno poco spazio per mentire."),
  G10: b([12, 24], ["Dividetevi in due stanze con una carta segreta.", "Parlate, mentite, fate vedere la carta.", "Tre volte vi scambiate degli ostaggi."], "I rossi se il Bombarolo finisce col Presidente, i blu se no.", "Sotto i 12 le stanze sono mezze vuote e si capisce tutto.", "Servono due stanze davvero grandi."),
  G12: b([5, 8], ["Tutti sanno cosa disegnare, tranne uno.", "Un tratto a testa sullo stesso foglio, due giri.", "Votate chi faceva finta."], "Trovate il falso artista, che può ancora indovinare il soggetto."),
  G13: b([6, 10], ["Due squadre. Uno fa indovinare una parola.", "Non può usare le cinque vietate.", "Gli avversari controllano e fermano."], "Vince la squadra che ne indovina di più.", "In 4 o 5 indovina una persona sola.", "In tanti si aspetta molto il proprio turno."),
  G15: b([6, 12], ["Ognuno scrive dei bigliettini.", "Prima manche a parole, poi una parola sola, poi mimo.", "I biglietti sono sempre gli stessi."], "Vince la squadra che ne indovina di più in tre manche.", "In 4 o 5 le squadre sono minuscole.", "Si aspetta parecchio fra un turno e l'altro."),
  G16: b([6, 10], ["Due squadre, 25 parole. Il capitano sa quali sono vostre.", "Dà una parola e un numero.", "I compagni toccano le parole che ci stanno."], "Trovate tutte le vostre parole prima degli altri. La nera fa perdere.", "In 4 o 5 non c'è nessuno con cui discutere.", "In squadre grandi decidono sempre i soliti."),
  G17: b([5, 7], ["Uno indovina, gli altri vedono la parola.", "Scrivete un indizio a testa.", "Gli indizi uguali si cancellano."], "Insieme: indovinate più parole possibile.", "In 3 o 4 gli indizi sono pochi e si cancellano di rado."),
  G18: b([6, 10], ["Uno vede dov'è il bersaglio fra due estremi.", "Dà un indizio che sta proprio in quel punto.", "La squadra sposta la lancetta."], "Più siete vicini, più punti. Si vince a dieci.", "In 3 si gioca tutti insieme, senza avversari.", "In squadre grandi si discute all'infinito."),
  G19: b([5, 8], ["Ognuno scrive una frase.", "Il vicino la disegna, quello dopo descrive il disegno.", "Alla fine guardate com'è cambiata."], "Nessuno vince: si vota l'album più bello.", "In 3 o 4 le frasi cambiano poco.", "Gli album diventano lunghi da guardare."),
  G20: b([4, 8], ["Esce una parola rarissima.", "Ognuno inventa una definizione.", "Votate quella vera."], "Punti se la trovi e se gli altri credono alla tua.", "In 3 ci sono troppo poche definizioni fra cui scegliere.", "Troppe definizioni da leggere."),
  G22: b([5, 10], ["Esce una categoria e parte la miccia.", "Dì una cosa giusta e passa il telefono.", "La bomba scoppia quando vuole lei."], "Vince chi si fa scoppiare in mano meno bombe.", "In pochi il telefono torna subito a te.", "In tanti aspetti molto il tuo turno."),
  G23: b([5, 12], ["Esce una frase: «Non ho mai…».", "Chi l'ha fatto abbassa un dito.", "Fatevi raccontare com'è andata."], "Vince chi alla fine ha più dita alzate.", "In 3 o 4 si capisce subito chi è stato."),
  G24: b([6, 15], ["Esce una domanda: «Chi è più probabile che…».", "Votate una persona.", "Chi prende più voti si difende."], "Vince chi vota più spesso come la maggioranza.", "In 3 o 4 i voti cadono sempre sugli stessi."),
  G26: b([4, 8], ["Scrivi due cose vere e una falsa su di te.", "Gli altri ti fanno tre domande.", "Votano quale era la bugia."], "Punti se scopri le bugie e se gli altri bevono la tua.", "In 3 votano solo in due.", "In 9 o 10 il giro è lungo."),
  G28: b([6, 20], ["Esce una domanda per tutti.", "Scrivi quello che scriveranno gli altri.", "Punti a chi sta nel gruppo più grande."], "Otto punti, senza la pecora nera.", "In 4 o 5 finite quasi sempre in parità."),
  G30: b([4, 5], ["Ognuno tira i suoi dadi di nascosto.", "Dichiara quanti ce ne sono in tutto, sempre di più.", "Non ci credi? Dubita."], "Chi sbaglia perde un dado. Vince chi resta.", "In pochi ci sono pochi dadi su cui bluffare.", "La partita si allunga e chi esce aspetta."),
  G32: b([5, 15], ["Esce una domanda con un numero per risposta.", "Scrivi la tua stima, a occhio.", "Punta sulla stima che ti convince di più."], "Punti a chi si avvicina e a chi punta bene.", "In 3 o 4 ci sono poche stime su cui puntare.", "In tanti si commenta meno. Sopra i 30 non si punta."),
  G33: b([12, 99], ["Due opzioni. Promettete e mentite.", "Votate in segreto.", "Resta in gioco solo chi ha scelto la meno votata."], "Vincono gli ultimi rimasti: uno, o due.", "Sotto i 12 finisce in due o tre voti."),
  G36: b([6, 20], ["Ricevi tre incarichi segreti.", "Li fai durante la serata, senza farti notare.", "Se sospetti qualcuno, accusalo."], "Vince chi porta a termine più incarichi senza farsi scoprire.", "In 4 o 5 vi tenete d'occhio troppo facilmente."),
  G38: b([16, 50], ["Qualcuno è infetto. Trova una persona e scambiatevi il numero.", "Chi incontra un infetto passa con lui.", "Votate chi mettere in quarantena."], "I sani se resistono quattro giri, gli infetti se arrivano a metà.", "Sotto i 16 basta un incontro sbagliato e finisce subito.", "Serve molto spazio per girare."),
  G39: b([6, 12], ["Uno è accusato di una cosa ridicola.", "Due avvocati improvvisano e nascondono tre parole.", "La giuria vota e cerca le parole."], "Punti a chi convince e a chi non si fa scoprire.", "In 4 o 5 la giuria è di una o due persone.", "In tanti si fa solo la giuria."),
  G40: b([6, 8], ["Cinque quiz da discutere insieme.", "La talpa sa le risposte e vi porta fuori strada.", "Alla fine votate chi è."], "Almeno tre risposte giuste e la talpa scoperta.", "In 5 la talpa si nota di più.", "In 9 o 10 le talpe sono due: più difficile."),
  G53: b([5, 9], ["Due sospettati hanno un minuto per inventare un alibi.", "Rispondono separati a cinque domande.", "Gli altri scommettono su quante risposte coincidono."], "I complici con quattro risposte uguali, gli altri se indovinano quante.", "In 4 scommettono solo in due.", "In 10 o più non tutti fanno il sospettato."),
  G57: b([4, 8], ["Pesca una carta alla volta e somma.", "Se esce un numero che hai già, perdi tutto.", "Fermati quando vuoi e tieni i punti."], "Quando qualcuno arriva a 200, vince chi ha più punti.", "In 3 ci sono poche carte cattive da regalare.", "Si aspetta di più il proprio turno."),
  G58: b([3, 5], ["Inventate un suono per ogni parola.", "Le parole nuove si fanno con quelle che avete già.", "Gli altri indovinano solo dai suoni."], "Insieme: costruite una lingua che capite solo voi.", undefined, "In di più ognuno insegna meno spesso."),
  G59: b([4, 6], ["Scegli un personaggio con un potere assurdo.", "Il telefono tira il dado e vi muove.", "I poteri si pestano i piedi a vicenda."], "Vince chi ha più punti dopo quattro gare.", "In 3 c'è meno caos in pista."),
  G60: b([4, 10], ["Rispondi a una domanda: chi, con chi, dove…", "Passa il foglio senza vedere gli altri.", "Leggete le storie ad alta voce."], "Nessuno vince: si vota la frase migliore.", "In 3 si riconosce chi ha scritto cosa."),
  G61: b([4, 8], ["Esce una frase da completare.", "Scrivi la battuta migliore che hai.", "Le battute si sfidano a due a due e gli altri votano."], "Vince chi prende più voti.", "In 3 vota una persona sola per sfida."),
  G62: b([4, 8], ["Esce una frase con un buco.", "Riempilo con la carta peggiore che hai.", "Il giudice sceglie la sua preferita."], "Vince chi arriva per primo ai punti scelti.", "In 3 il giudice sceglie solo fra due.", "Troppe carte da leggere ogni volta."),
  G63: b([4, 8], ["Disegna qualcosa di brutto.", "Scrivi degli slogan a caso.", "Abbina disegno e slogan degli altri in una maglietta."], "Vince la maglietta più votata.", "In 3 ci sono pochi disegni da mischiare."),
  G64: b([4, 8], ["Rispondi a due domande normali.", "Poi il colloquio: puoi usare solo parole rubate agli altri.", "Gli altri votano la risposta migliore."], "Vince chi prende più voti.", "In 3 le parole da rubare sono poche."),
  G65: b([4, 8], ["Hai un numero segreto da 1 a 100.", "Fallo capire con un esempio a tema.", "Giocate le carte in ordine, dalla più bassa."], "Insieme: superate tre livelli prima di finire le vite.", "In 3 è facile: poche carte da ordinare."),
};

export type Fit = "top" | "ok" | "no";
/** Quanto un gioco è adatto a `n` persone, e perché. `min` e `max` sono quelli del motore. */
export function fit(id: string, n: number, min: number, max: number): { how: Fit; why?: string } {
  const { top, few, many } = BRIEF[id];
  if (n < min) return { how: "no", why: `Servono almeno ${min} persone.` };
  if (n > max) return { how: "no", why: `Un tavolo arriva a ${max}: dividetevi.` };
  if (n < top[0] && few) return { how: "ok", why: few };
  if (n > top[1] && many) return { how: "ok", why: many };
  return { how: "top" };
}

/** Un consiglio schietto sul gruppo intero. */
export function advice(n: number): string {
  if (n <= 3) return "In 3 siete pochi per quasi tutto. Con una o due persone in più cambia la serata.";
  if (n === 4) return "In 4 vanno forte parole, disegni e bluff. Per i ruoli segreti meglio essere almeno in 5.";
  if (n <= 8) return "Siete il numero giusto: qui funziona quasi tutto.";
  if (n <= 12) return "Perfetti per ruoli segreti e squadre. I giochi in cui si scrive diventano lunghi.";
  if (n <= 20) return "Puntate sui giochi di gruppo, oppure dividetevi in due tavoli.";
  return "Siete una folla: pochi giochi reggono tutti insieme, per gli altri fate più tavoli.";
}
