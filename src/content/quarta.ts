/** Testi dei giochi di scrittura e disegno. Le righe nuove vanno aggiunte solo in fondo a ogni elenco. */
const deck = <T extends object>(game: string, s: string, f: (r: string) => T) => s.trim().split("\n").map((r, i) => ({ id: `${game}-${String(i + 1).padStart(3, "0")}`, game, level: "tutti", ...f(r.trim()) }));

/** Telefono disegnato: idee per chi non sa cosa scrivere. */
const G19 = `
Un piccione che chiede il pizzo ai turisti
La nonna che vince una rissa al supermercato
Un vampiro dal dentista
Babbo Natale arrestato per violazione di domicilio
Un funerale con il karaoke
Il medico che googla i sintomi davanti al paziente
Uno squalo in piscina durante l'acquagym
La Morte in fila alle poste
Un clown che piange in macchina
Un gatto che testimonia in tribunale
Il prete che scivola sulla buccia di banana
Un fantasma che infesta un monolocale troppo piccolo
Un dinosauro che non riesce ad allacciarsi le scarpe
Il matrimonio di due bidoni della spazzatura
Un piranha nel bidet
Uno scheletro a dieta
Il diavolo che chiede di abbassare il riscaldamento
Una mucca che scopre cos'è un hamburger
Un chirurgo che ha perso il telefono dentro il paziente
La Gioconda con il raffreddore
Un astronauta che ha dimenticato le chiavi di casa
Una medusa dal parrucchiere
Un cannibale vegetariano al ristorante
Uno zombie che cerca parcheggio
La bara con il wifi
Un unicorno in fila per la separazione
Un bambino che licenzia i genitori
Un pesce rosso che scappa dall'acquario con un sottomarino
Due lumache in un inseguimento della polizia
Un lupo mannaro dall'estetista
Un cactus che cerca un abbraccio
Un pinguino bagnino
Un mago che fa sparire la suocera e non sa più farla tornare
Un becchino che lavora da casa
Una pizza che scappa dal forno
Il mostro sotto il letto che ha paura del buio
Un toro nel negozio di cristalli che paga i danni
Un ninja con le scarpe che fischiano
La statua che si è stancata e si siede
Un kebab gigante che insegue un cuoco
Un boia al primo giorno di lavoro
Un pappagallo che racconta i segreti di famiglia a Natale
Un elefante nascosto dietro una lampada
Una strega fermata per eccesso di velocità
Un maiale che legge la ricetta della carbonara
Un orso che va in campeggio e trova gli umani
La mummia che ha finito la carta igienica
Un cavallo che scommette sugli umani
Un robot innamorato di un tostapane
Il testamento letto da un comico
`;

/** Battuta pronta: spunti leggeri. */
const G61A = `
La cosa peggiore da dire al primo appuntamento
Il nome di un ristorante in cui non entreresti mai
Cosa pensa davvero il tuo gatto di te
Un superpotere completamente inutile
La vera ragione per cui sono scomparsi i dinosauri
Una scusa pessima per arrivare in ritardo al proprio matrimonio
Il titolo di un film d'azione ambientato alle poste
Un gusto di gelato che dovrebbe essere illegale
Cosa c'è scritto davvero nei termini e condizioni
La prima legge che faresti da dittatore
Il messaggio vocale che nessuno vuole ricevere alle tre di notte
Un cartone animato che non trasmetterebbero mai
Cosa urla un istruttore di yoga quando perde la pazienza
Il nome peggiore per una barca
Una cosa che non vuoi sentire dal pilota dell'aereo
Lo slogan sincero di una palestra
Cosa fa la nonna quando dice che va a riposare
Il regalo di nozze che fa finire il matrimonio
Un consiglio terribile per il colloquio di lavoro
Il nuovo sport olimpico in cui l'Italia vincerebbe sempre
La frase perfetta per farsi cacciare da una cena
Una cosa che non dovresti mai mettere nella carbonara, ma lo hai fatto
Il nome d'arte di un neomelodico alle prime armi
Cosa ha trovato l'idraulico nel tubo
Una nuova festa nazionale e come si celebra
La recensione da una stella del paradiso
Il segreto che il tuo telefono racconterebbe a tutti
Un cattivo di James Bond con un piano davvero modesto
Cosa dice un piccione quando ti guarda fisso
La peggior canzone per fare l'amore
Il motivo per cui l'autobus non passa
Un motto per la tua famiglia
Una cosa normalissima che diventa inquietante se la sussurri
Cosa si dicono due mucche quando passi in macchina
Il titolo della tua autobiografia
Il profumo che nessuno comprerebbe
L'ultima cosa cercata su internet da tuo padre
Una frase da non scrivere mai nel gruppo dei condomini
Il nome del tuo gruppo metal di pensionati
Una app inutile che scaricherebbero tutti
`;
/** Battuta pronta: spunti di umorismo nero. */
const G61B = `
Le ultime parole famose di un elettricista
Cosa scriveresti sulla tomba del tuo ex
Il modo più stupido di morire in casa
Una cosa da non dire mai a un funerale
Il servizio extra offerto da un'agenzia funebre troppo intraprendente
Cosa dice il chirurgo quando pensa che tu stia dormendo
La Morte bussa alla porta. Come la mandi via?
Il lato positivo dell'apocalisse
Un gioco da tavolo per fantasmi annoiati
Cosa c'è davvero dopo la morte
L'oggetto più imbarazzante da lasciare in eredità
Il messaggio automatico del numero di emergenza
Come annunceresti a un bambino che il criceto è morto
Il nome di una crociera che affonderà di sicuro
La canzone da mettere quando la bara si blocca
Un hobby che fa pensare subito al serial killer
Lo slogan di un paracadute usato
Il biscotto della fortuna più deprimente
Cosa scrive un cannibale nella recensione del ristorante
La cosa peggiore da sentire mentre ti svegli dall'anestesia
Il nuovo girone dell'inferno, e chi ci va
Un pessimo nome per una casa di riposo
Cosa fa il fantasma del nonno tutto il giorno
Il piano di riserva di un kamikaze sopravvissuto
Il discorso più breve per un funerale
L'ultimo desiderio che il boia si è rifiutato di esaudire
Come nasconderesti un cadavere in un monolocale
Il gadget in omaggio con la bara di lusso
Una causa di morte che farebbe ridere anche i parenti
Il gruppo di sostegno a cui nessuno vuole iscriversi
La frase con cui il dottore ti fa capire che è grave
Un motivo assurdo per finire all'inferno
Cosa pensa davvero il becchino durante la cerimonia
Il parco a tema più triste del mondo
La seduta spiritica va male: cosa risponde lo spirito?
Il primo messaggio dopo che ti sei finto morto per anni
La specialità della mensa del carcere
Una pessima idea per un film di Natale
Cosa trova la polizia nella tua cronologia
Il testamento di uno che odiava tutti
Come rovinare un minuto di silenzio
La vera eredità lasciata dallo zio ricco
Il motivo per cui l'ultimo coinquilino è sparito
Un cartello da appendere fuori dal cimitero
Il consiglio di un vampiro per una pelle perfetta
La peggior sorpresa dentro l'uovo di Pasqua
Cosa dice l'angelo custode quando si licenzia
Il corso serale più inquietante del quartiere
Una cosa che è divertente solo se succede agli altri
Il lavoro perfetto per chi non ha più niente da perdere
`;

/** Carte cattive: frasi da completare. Una sola casella per carta. */
const G62N = `
Il nonno non è morto di vecchiaia. È morto per ____.
Ai miei funerali voglio solo due cose: silenzio e ____.
Dottore, mi dica la verità. È ____?
La vera causa del divorzio dei miei: ____.
Quest'anno sotto l'albero ho trovato ____.
In paradiso è vietato ____. Per questo ci vanno in pochi.
La polizia ha trovato nella mia cantina ____.
Il prete si è fermato a metà della messa per ____.
Cosa mi tiene sveglio la notte? ____.
Il nuovo farmaco funziona, ma tra gli effetti collaterali c'è ____.
Sulla mia lapide scrivete: «Tutta colpa di ____».
Il segreto di un matrimonio felice è ____.
La maestra ha chiamato i miei genitori per ____.
Prima di morire voglio provare almeno una volta ____.
L'ultima cena, ma con ____.
Mia nonna ha superato la guerra grazie a ____.
La setta mi ha accolto con un sorriso e ____.
Il mio psicologo ha pianto quando gli ho raccontato di ____.
Il comandante informa i passeggeri che a bordo c'è ____.
Il colloquio andava benissimo, poi hanno scoperto ____.
Il nuovo reality: dieci sconosciuti, un'isola e ____.
Che cosa ha ucciso davvero il romanticismo? ____.
L'eredità dello zio: debiti, un cane cieco e ____.
Per colpa di ____ non posso più entrare all'Ikea.
Il mio angolo di pace: una candela, una tisana e ____.
Gli alieni sono arrivati, hanno visto ____ e sono ripartiti.
Che odore ha l'ospizio? ____.
La Morte è venuta a prendermi, ma l'ho distratta con ____.
Le sette meraviglie del mondo sono otto, contando ____.
Il chirurgo ha dimenticato dentro di me ____.
Il compleanno di mio figlio è stato rovinato da ____.
Nel medioevo curavano la febbre con ____.
Cosa nasconde la nonna nella scatola dei biscotti? ____.
Il mio ex mi ha lasciato per ____.
Sono finito all'inferno per ____ e lo rifarei.
Al cenone il momento peggiore è stato ____.
La specialità dello chef: ____ su letto di rucola.
Non è vero amore finché non c'è di mezzo ____.
La seduta spiritica è stata interrotta da ____.
Il testamento era chiaro: niente soldi, solo ____.
Il parroco organizza una lotteria. Primo premio: ____.
Che cosa faccio quando resto da solo in ufficio? ____.
Il nuovo profumo per uomo sa di ____.
Il WWF ha lanciato una raccolta fondi per salvare ____.
L'ultima foto nel telefono della vittima mostrava ____.
Abbiamo dovuto sopprimere il cane per colpa di ____.
La mia famiglia ha una tradizione: a Capodanno ____.
Nella bara, accanto al defunto, hanno messo ____.
Che cosa porta i bambini, in realtà? ____.
Il dittatore è caduto per colpa di ____.
I cavalieri dell'apocalisse sono quattro. Il quinto si chiama ____.
Mi hanno bandito dalla piscina comunale per ____.
La chiamavano la Vedova Nera per via di ____.
La fine del mondo comincia con ____.
`;
/** Carte cattive: risposte. */
const G62B = `
un funerale a tema Hawaii
la dentiera di uno sconosciuto
il silenzio imbarazzante dopo un «ti amo»
un rene di seconda mano
la nonna in perizoma
un clown con la partita IVA
le ceneri dello zio nel posacenere
un'eutanasia in offerta tre per due
il cadavere sbagliato
una colonscopia in diretta
piangere nella doccia aziendale
il testimone di Geova che non se ne va
uno scambio di coppie alla bocciofila
la crisi dei quarant'anni a ventisei
un piccione morto, ma con dignità
il mutuo a tasso variabile
una bara Ikea con una vite in meno
fingersi morti per non andare a cena dai suoceri
la chat di famiglia
uno stagista usato come fermacarte
i capelli nello scarico
la vendetta di un vegano
mio padre che scopre TikTok
un esorcismo finito in rissa
le mutande della comunione
un cane che ha visto troppo
una messa nera, ma con il buffet
il becchino che fischietta
la libidine del ragioniere
un minuto di silenzio interrotto da un peto
l'ultimo neurone rimasto
un attacco di panico al fast food
la suocera sotto formalina
il dito nella minestra
un defibrillatore scarico
l'abbraccio troppo lungo del capo
una setta con ottime recensioni
le analisi delle urine scambiate
un parto in autogrill
il cugino appena uscito di galera
un criceto con troppi segreti
una torta con dentro una lima
la foto del passaporto
il vicino che seppellisce qualcosa alle tre di notte
un'erezione al funerale
la disperazione di domenica sera
il fegato di un alpino
un nano da giardino posseduto
il tatuaggio con il nome della ex
una vasectomia fai da te
l'autopsia di un orsacchiotto
i soldi del battesimo spesi alle slot
la carta igienica finita sul più bello
un prete con lo sguardo di chi sa
una gita scolastica a Chernobyl
una vecchia che non muore mai
la solitudine, ma con il wifi
le scarpe del morto
un massaggio dal macellaio
la dignità, venduta su Vinted
il quinto divorzio di papà
una rissa tra chierichetti
l'odore della casa dei nonni
un neonato che chiede l'affitto
vomitare nella borsetta altrui
un bambino che fissa il vuoto e sorride
il coma etilico del testimone di nozze
una scoreggia in ascensore
la prostata dello zio Franco
un santone con il POS
una lobotomia per rilassarsi
la statuina del presepe che nessuno riconosce
il rimorso, dopo il terzo kebab
gli occhi di vetro in un barattolo
un cimitero con vista mare
un orologio che si ferma alla tua morte
una lettera di addio piena di errori
un gatto che eredita tutto
la zia che legge le carte e piange
il corso prematrimoniale con lo psichiatra
un geriatra troppo entusiasta
cinque anni di terapia buttati
una bambola gonfiabile con la residenza
una mummia nel ripostiglio
le ultime parole: «tranquillo, l'ho già fatto»
un cannibale a dieta
la marmellata del 1987
il fallimento, con fiocco regalo
un karaoke in terapia intensiva
la colpa cattolica
una sega circolare in regalo
un pesce rosso sepolto vivo
il topo nella friggitrice
un ultimo saluto con il dito medio
una seduta spiritica su Zoom
una bugia di quarant'anni
il cadavere nella piscina gonfiabile
una dieta a base di rancore
la polizza sulla vita del marito
un'invasione di suore
l'urlo della maestra in pensione
una vita intera di scelte sbagliate
un tiramisù corretto al sonnifero
la perizia psichiatrica del sindaco
un ascensore pieno di ex
la barba di Gesù su un toast
una pallottola con il mio nome, scritto male
il bidet dell'ospizio
una mano mozzata che fa ancora ciao
le ossa del pollo, forse
il bacio della buonanotte del serial killer
un'intossicazione al matrimonio
piangere durante il sesso
un vibratore alla dogana
la tredicesima bruciata in un'ora
un parente che non è davvero un parente
le confessioni di un pagliaccio
una sbronza prima delle nove del mattino
un trapianto di personalità
il sorriso dell'impresario funebre
una scala mobile che si ferma per sempre
una nonna campionessa di pugilato clandestino
un gemello cattivo più simpatico di me
la fossa comune del condominio
un safari nella periferia di Rovigo
la disinfestazione, ma dei parenti
un unicorno tagliato a fette
una barzelletta raccontata al processo
un drone che spia il convento
il sudore del commercialista
le cose che fa il cane quando non ci siamo
un'amputazione rimborsata dalla mutua
la pasta scotta, e nessun rimorso
un testamento scritto su un tovagliolo
una notte in obitorio per risparmiare sull'albergo
il pentimento a pagamento
un ex che si è fatto prete
una bestemmia al rallentatore
il mio nome gridato da una tomba
un sacco nero che si muove
la vecchia fiamma, letteralmente in fiamme
un'overdose di camomilla
una torre di pannoloni
`;

/** Magliette orribili: scritte di riserva se qualcuno non ne scrive abbastanza. */
const G63 = `
Ha iniziato lui
Mia madre sa tutto
Vietato ai minori di novant'anni
Era meglio il libro
Chiedimi del cadavere
Nato stanco, morirò riposato
Non è come sembra, è peggio
Io e altri otto disturbi
Vendo cane, non chiedete perché
Il dottore ha detto di sì
Troppo sexy per la pensione
Sono qui per il buffet
Campione regionale di niente
Ancora vivo, purtroppo per voi
Lui sa cosa hai fatto
In prova fino a domenica
Prodotto in Italia, si vede
Il mio ex aveva ragione
Astenersi perditempo
Benedetto due volte per sicurezza
Il karma ha perso il mio indirizzo
Non toccare, è ancora caldo
Unico sopravvissuto
Mangia, prega, scappa
Vietato dare da mangiare allo zio
Ultimo avviso
Ci vediamo all'inferno, porto le birre
La colpa è del Comune
Solo per uso esterno
Figlio unico, per scelta di mio fratello
`;

/** Il colloquio: domande qualsiasi, per raccogliere parole. */
const G64A = `
Descrivi la tua vacanza peggiore.
Cosa faresti con un milione di euro entro stasera?
Racconta l'ultima volta che hai litigato con qualcuno.
Come si cucina il tuo piatto preferito?
Descrivi il tuo vicino di casa più strano.
Che cosa facevi a dodici anni nei pomeriggi d'estate?
Racconta una figuraccia, tua o di un amico.
Qual è la tua paura più stupida e perché?
Descrivi la tua domenica ideale.
Che cosa c'è di sbagliato nel mondo di oggi?
Racconta un sogno che ti ricordi ancora.
Come vorresti il tuo funerale?
Descrivi il tuo primo bacio, vero o inventato.
Quale animale terresti in casa se fosse legale?
Che cosa dicono i tuoi parenti di te a Natale?
Descrivi il bagno di un autogrill.
Che cosa faresti se fossi invisibile per un'ora?
Racconta la trama di un film senza dire quale.
Che consiglio daresti a te stesso da piccolo?
Descrivi una persona seduta a questo tavolo.
Qual è la cosa più inutile che hai comprato?
Com'è fatto il tuo inferno personale?
Racconta la peggior serata della tua vita.
Che cosa succede in ospedale di notte?
`;
/** Il colloquio: domande del selezionatore. */
const G64B = `
Perché ha lasciato il suo ultimo lavoro?
Qual è il suo più grande difetto?
Dove si vede tra cinque anni?
Perché dovremmo assumere proprio lei?
Come gestisce lo stress?
Che cosa direbbe di lei il suo ex capo?
Come mai c'è un buco di tre anni nel suo curriculum?
Ci descriva la sua ultima giornata da becchino.
Quanto vuole guadagnare?
Qual è il risultato di cui va più fiero?
Come reagisce quando un collega muore in riunione?
Ha mai rubato in ufficio?
Che cosa fa per rilassarsi dopo il lavoro?
Perché è venuto al colloquio senza pantaloni?
Come convincerebbe un cliente a comprare una bara?
Ha qualche allergia o problema con la legge?
Come si comporta con i colleghi che non sopporta?
Che cosa c'è in quella borsa?
Ci racconti una sfida che ha superato.
Ha domande sull'azienda?
Quali lingue parla, e con chi?
Che cosa pensa del lavoro di squadra?
Come mai sul curriculum c'è del sangue?
Qual è il suo metodo per arrivare puntuale?
Come licenzierebbe sua madre?
Che cosa la motiva ad alzarsi la mattina?
Che cosa farebbe se trovasse un cadavere nella stampante?
Ci dica tre parole che la descrivono.
Che ruolo aveva nella setta?
Come spiegherebbe internet a suo nonno defunto?
`;

const text = (text: string) => ({ text });
export const quarta: { id: string; game: string; level: string; text: string }[] = [
  ...deck("G19", G19, text), ...deck("G61-1", G61A, text), ...deck("G61-2", G61B, text), ...deck("G62-N", G62N, text), ...deck("G62-B", G62B, text),
  ...deck("G63", G63, text), ...deck("G64-1", G64A, text), ...deck("G64-2", G64B, text),
];
