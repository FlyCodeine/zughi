/** Testi di Parole in codice, Una parola sola, A occhio, La talpa e Alibi incrociati. Le righe nuove vanno aggiunte solo in fondo. */
const rows = (s: string) => s.trim().split("\n").map((r) => r.trim());
const deck = <T extends object>(game: string, l: string[], f: (r: string[]) => T) => l.map((r, i) => ({ id: `${game}-${String(i + 1).padStart(3, "0")}`, game, level: "tutti", ...f(r.split("|")) }));

/** Parole concrete e con più di un significato, dove si può. */
const WORDS = `
Ancora Banco Calcio Campo Capo Carta Cassa Collo Corona Corsa Credenza Dado Diretta Espresso Fiera Filo Fuoco Gomma Granchio Lama
Lira Lancia Letto Luna Mandarino Marca Merlo Mora Nota Orecchio Pala Pesca Pianta Piano Pila Pizza Porta Radio Raggio Rete
Riso Rosa Sale Scala Sede Spina Squadra Stella Tasso Tempo Testa Tiro Torre Vela Verme Vite Volante Zecca Acuto Ago
Albero Alieno Ambulanza Angelo Anello Aquila Arco Armadio Asino Astronauta Atomo Autostrada Avvocato Balena Bambola Banana Bandiera Barba Barile Bocca
Borsa Bosco Bottiglia Braccio Buco Bussola Caffè Caldaia Cammello Campana Candela Cannone Cappello Carnevale Carota Castello Catena Cavallo Cervello Chiave
Chiesa Chiodo Chitarra Cimitero Cintura Circo Coccodrillo Colla Coltello Conchiglia Coniglio Coperta Corda Cravatta Cristallo Cucchiaio Cuore Dentista Deserto Diamante
Dinosauro Dottore Drago Elefante Elica Elmo Fantasma Farfalla Faro Fata Festa Fiamma Fiume Foglia Fontana Forbici Formaggio Formica Freccia Fulmine
Fungo Gallo Gatto Gelato Ghiaccio Gigante Giraffa Giudice Guanto Guerra Idraulico Imbuto Isola Labirinto Ladro Lampada Latte Leone Libro Limone
Lumaca Lupo Macchina Maglia Mago Mano Maschera Matrimonio Medusa Microfono Miele Mina Molo Montagna Mostro Motore Mulino Mummia Museo Nano
Nave Neve Nido Ninja Occhio Olio Ombra Ombrello Orologio Orso Ospedale Osso Pagliaccio Palla Pane Papa Paracadute Parrucca Patata Pecora
Pelliccia Penna Pepe Pesce Pianeta Pinguino Pipistrello Piramide Pirata Piscina Pistola Polizia Pollo Ponte Principessa Prigione Ragno Rana Razzo Regina
Regalo Robot Ruota Sabbia Sangue Sapone Sasso Satellite Scarpa Scheletro Schermo Scimmia Scuola Secchio Sedia Serpente Sigaro Sirena Soldato Sole
Spada Specchio Spia Spiaggia Squalo Statua Strega Tamburo Tappeto Tavolo Teatro Telescopio Tenda Terremoto Tigre Topo Toro Treno Tromba Trono
Tubo Tunnel Uovo Uragano Vampiro Vaso Veleno Vento Vescovo Vetro Vino Violino Vulcano Zaino Zanzara Zebra Zio Zombie Zucca Zucchero`.trim().split(/\s+/);

/** Domanda, unità, risposta, spiegazione. Solo fatti che non cambiano da un anno all'altro. */
const G32 = rows(`
Quante ossa ha una persona adulta?|ossa|206|Un neonato ne ha di più: molte si saldano crescendo.
Quanti denti ha un adulto, contando quelli del giudizio?|denti|32|
In che anno l'uomo mise piede sulla Luna?|anno|1969|Il 20 luglio, con l'Apollo 11.
Quanto è alto l'Everest, in metri?|metri|8849|Misura ufficiale del 2020.
Quanto è lungo il Po, in chilometri?|chilometri|652|
Quanti tasti ha un pianoforte?|tasti|88|52 bianchi e 36 neri.
Quanti Paesi fanno parte dell'ONU?|Paesi|193|
Quanto è alta la Torre Eiffel, antenne comprese?|metri|330|
Quanti anni durò la guerra dei cent'anni?|anni|116|Dal 1337 al 1453.
Quanto dista in media la Luna dalla Terra, in chilometri?|chilometri|384400|
Quanti secondi ci sono in un giorno?|secondi|86400|
Quanti canti ha la Divina Commedia?|canti|100|
Quante carte servono per giocare a Scala 40?|carte|108|Due mazzi da 52 più quattro jolly.
Quante caselle ha una scacchiera?|caselle|64|
Quanto fa la somma di tutti i numeri della roulette?|come totale|666|Da 0 a 36. Il diavolo ringrazia.
Quanti cromosomi ha una cellula umana?|cromosomi|46|
A quanti chilometri al secondo viaggia la luce?|chilometri al secondo|299792|
Quanti punti al massimo si fanno con una sola freccetta?|punti|60|Il triplo venti.
In che anno affondò il Titanic?|anno|1912|
In che anno cadde il Muro di Berlino?|anno|1989|
Quanto è lunga una maratona, in metri?|metri|42195|
Quanti minuti ci sono in una settimana?|minuti|10080|
Quanti gradi ci sono circa sulla superficie del Sole, in Celsius?|gradi|5500|
Quante ore ci sono in un anno non bisestile?|ore|8760|
In che anno nacque Leonardo da Vinci?|anno|1452|
In che anno si tenne il primo Festival di Sanremo?|anno|1951|
In che anno uscì il primo iPhone?|anno|2007|
Quante tessere ha un domino classico?|tessere|28|
Quante palle ci sono sul tavolo all'inizio di una partita di snooker?|palle|22|Quindici rosse, sei colorate e la bianca.
Quante zampe hanno in tutto tre ragni e quattro formiche?|zampe|48|Otto per ragno, sei per formica.
In che anno uscì il primo libro di Harry Potter?|anno|1997|Nel Regno Unito.
Quanti elementi ha la tavola periodica?|elementi|118|
A quanti anni morì Mozart?|anni|35|
Quanti giorni impiega Mercurio a girare intorno al Sole?|giorni|88|
Quanti giorni impiega Marte a girare intorno al Sole?|giorni|687|
Ogni quanti anni circa torna la cometa di Halley?|anni|76|L'ultima volta è passata nel 1986.
Quanto è alta una porta da calcio, in centimetri?|centimetri|244|
Quanto è larga una porta da calcio, in centimetri?|centimetri|732|
A che altezza sta il canestro, in centimetri?|centimetri|305|
Quanti litri di petrolio ci sono in un barile?|litri|159|
In che anno si giocò il primo Mondiale di calcio?|anno|1930|In Uruguay, e lo vinse l'Uruguay.
Quante lettere ha «precipitevolissimevolmente»?|lettere|26|
In che anno cominciò la Rivoluzione francese?|anno|1789|
Quanti articoli ha la Costituzione italiana, senza le disposizioni finali?|articoli|139|
A quanti gradi Fahrenheit bolle l'acqua?|gradi Fahrenheit|212|
Quante corde hanno in tutto un violino e una chitarra classica?|corde|10|
Quanti figli ebbe Johann Sebastian Bach?|figli|20|Da due mogli.
Quante mogli ebbe Enrico VIII?|mogli|6|Due le fece decapitare.
Quanto è alta la Statua della Libertà, piedistallo compreso?|metri|93|
Quanto è lungo il Golden Gate di San Francisco, in metri?|metri|2737|
Quanto misura l'equatore, in chilometri?|chilometri|40075|
Quanto è alto il Vesuvio, in metri?|metri|1281|
Quante carte ha un mazzo di tarocchi?|carte|78|
Quanti anni visse la persona più longeva mai documentata?|anni|122|Jeanne Calment, francese.
In che anno nacque la Nutella?|anno|1964|
In che anno nacque la Vespa?|anno|1946|
Quanto è lunga l'autostrada A1 da Milano a Napoli, circa?|chilometri|760|
Qual è il numero atomico dell'oro?|come numero|79|
Quanti mesi dura circa la gravidanza di un'elefantessa?|mesi|22|
Quante vertebre ha il collo di una giraffa?|vertebre|7|Come il tuo.
Quante buche ha un campo da golf completo?|buche|18|
Quanti punti ci sono in tutto sulle facce di un dado?|punti|21|
`);

/** Domanda, risposta giusta, tre sbagliate ma credibili. */
const G40 = rows(`
Qual è la capitale dell'Australia?|Canberra|Sydney|Melbourne|Perth
Qual è la capitale del Canada?|Ottawa|Toronto|Montréal|Vancouver
Qual è la capitale della Turchia?|Ankara|Istanbul|Smirne|Antalya
Qual è la capitale del Brasile?|Brasilia|Rio de Janeiro|San Paolo|Salvador
Qual è la capitale della Nuova Zelanda?|Wellington|Auckland|Christchurch|Queenstown
Qual è la capitale del Marocco?|Rabat|Casablanca|Marrakech|Fès
Qual è la capitale del Kazakistan?|Astana|Almaty|Tashkent|Bishkek
Qual è il pianeta più caldo del sistema solare?|Venere|Mercurio|Marte|Giove
Quanti cuori ha un polpo?|Tre|Uno|Due|Otto
Chi ha dipinto «L'urlo»?|Edvard Munch|Vincent van Gogh|Gustav Klimt|Egon Schiele
Chi ha scritto «Frankenstein»?|Mary Shelley|Bram Stoker|Edgar Allan Poe|Jane Austen
Chi ha scritto «Il barone rampante»?|Italo Calvino|Dino Buzzati|Cesare Pavese|Alberto Moravia
Chi ha diretto «Arancia meccanica»?|Stanley Kubrick|Martin Scorsese|Roman Polanski|David Lynch
Qual è il lago più grande d'Italia?|Garda|Maggiore|Como|Trasimeno
Qual è la regione italiana più estesa?|Sicilia|Piemonte|Sardegna|Lombardia
Quale fiume attraversa Verona?|Adige|Po|Brenta|Piave
Qual è l'oceano più piccolo?|Artico|Indiano|Antartico|Atlantico
Quale di questi mammiferi depone le uova?|Ornitorinco|Koala|Vombato|Bradipo
Quale gruppo sanguigno può donare a tutti?|0 negativo|AB positivo|A positivo|B negativo
Quale organo produce l'insulina?|Pancreas|Fegato|Milza|Reni
Dove si trova l'osso più piccolo del corpo?|Nell'orecchio|Nel naso|Nel piede|Nella mano
Qual è l'osso più lungo del corpo?|Femore|Tibia|Omero|Perone
In che anno gli italiani scelsero la Repubblica?|1946|1948|1945|1943
Chi fu il primo imperatore romano?|Augusto|Giulio Cesare|Nerone|Tiberio
Chi fu l'ultimo zar di Russia?|Nicola II|Alessandro III|Pietro il Grande|Ivan il Terribile
Che moneta si usa in Polonia?|Zloty|Corona|Fiorino|Leu
Che moneta si usa in Ungheria?|Fiorino|Zloty|Dinaro|Euro
In quale Paese si trova Machu Picchu?|Perù|Bolivia|Ecuador|Messico
In quale Paese si trovano i templi di Angkor?|Cambogia|Thailandia|Vietnam|Laos
In quale Paese si trova l'antica città di Petra?|Giordania|Egitto|Turchia|Siria
Quanti giocatori ha in campo una squadra di pallavolo?|6|5|7|8
Quante corde ha un violino?|4|5|6|3
Con che cosa si fa l'hummus?|Ceci|Fagioli bianchi|Lenticchie|Melanzane
Da quale regione vengono le olive ascolane?|Marche|Umbria|Abruzzo|Puglia
Da quale regione viene la 'nduja?|Calabria|Puglia|Sicilia|Campania
Da quale regione vengono gli arrosticini?|Abruzzo|Molise|Marche|Lazio
Qual è il simbolo chimico dell'argento?|Ag|Ar|Au|Al
Qual è il simbolo chimico del potassio?|K|P|Po|Pt
Qual è il gas più abbondante nell'aria?|Azoto|Ossigeno|Anidride carbonica|Argon
Quale vitamina si forma stando al sole?|D|C|A|B12
Di che colore è la striscia centrale della bandiera tedesca?|Rosso|Nero|Oro|Bianco
Quale Paese ha una bandiera quasi identica a quella della Romania?|Ciad|Mali|Belgio|Colombia
Quale Paese ha una bandiera quasi identica a quella dell'Indonesia?|Monaco|Austria|Svizzera|Perù
Chi inventò la pila?|Alessandro Volta|Luigi Galvani|Guglielmo Marconi|Antonio Meucci
Chi inventò la dinamite?|Alfred Nobel|Pierre Curie|Louis Pasteur|Thomas Edison
Chi scoprì la penicillina?|Alexander Fleming|Louis Pasteur|Robert Koch|Edward Jenner
Chi fu il secondo re di Roma?|Numa Pompilio|Tullo Ostilio|Anco Marzio|Tarquinio Prisco
In quale città si trova il museo del Prado?|Madrid|Barcellona|Siviglia|Lisbona
In quale città si trova l'Ermitage?|San Pietroburgo|Mosca|Parigi|Vienna
In quale città si trova la statua della Sirenetta?|Copenaghen|Stoccolma|Oslo|Amsterdam
Chi compose «Le quattro stagioni»?|Antonio Vivaldi|Gioachino Rossini|Giuseppe Verdi|Arcangelo Corelli
Quale animale ha le impronte digitali simili alle nostre?|Koala|Panda|Canguro|Procione
Che cosa misura la scala Mohs?|La durezza dei minerali|La forza dei terremoti|La forza del vento|Il piccante
Che cosa misura la scala Scoville?|Il piccante|La forza del vento|Il rumore|La durezza dei minerali
Dove nacque Cristoforo Colombo, secondo la maggior parte degli storici?|Genova|Lisbona|Barcellona|Venezia
`);

const G53A = rows(`
Il picnic sul tetto del municipio
La notte in cui è sparito il pavone
Il funerale con il DJ
La gita in pedalò finita in Croazia
Il matrimonio dove nessuno conosceva gli sposi
Il furto della lasagna della nonna
La settimana bianca senza neve
La rapina alla gelateria
Il battesimo con i fuochi d'artificio
La statua del santo trovata in piscina
Il capodanno in autogrill
La cena in cui è svenuto il cuoco
L'asta di beneficenza andata malissimo
La grigliata nel parcheggio del tribunale
Il trasloco del pianoforte alle tre di notte
La seduta spiritica con lo zio
Il viaggio in treno con la capra
La recita scolastica interrotta dai pompieri
Il compleanno a sorpresa della persona sbagliata
La crociera sul lago di un'ora
Il colpo al museo del formaggio
La serata karaoke in convento
La caccia al tesoro nel cimitero
L'incidente con il carro di carnevale
`);
/** {A} e {B} diventano i nomi dei due sospettati: «io» vorrebbe dire due persone diverse. */
const G53B = rows(`
Come siete arrivati?|A piedi|Con un trattore|In taxi, senza pagare|In bici, in due
Che ora era quando è cominciato tutto?|Le sette di sera|Mezzanotte passata|L'alba|Dopo pranzo
Chi ha avuto l'idea?|{A}|{B}|Uno sconosciuto|Una zia
Che tempo faceva?|Pioveva|Un caldo infernale|Nebbia|Vento forte
Che cosa avete mangiato?|Un panino|Niente, eravate a digiuno|Pesce crudo|Una torta intera
Chi vi ha visti?|Il parroco|Una vicina alla finestra|Un cane|Nessuno
Che cosa avete perso?|Le chiavi|Una scarpa|Il telefono|La dignità
Chi ha pianto?|{A}|{B}|Tutti e due|Un bambino
Che musica c'era?|Una banda|Musica da discoteca|Un coro|Silenzio totale
Che cosa si è rotto?|Un vaso|Una finestra|Un'amicizia|Una sedia
Quanto è costato?|Niente|Venti euro|Duecento euro|Avete ancora un debito
Chi ha chiamato i carabinieri?|Il vicino|Voi due|Un passante|Sono arrivati per caso
Come eravate vestiti?|Eleganti|In pigiama|In costume da bagno|Da animali
Che animale c'era?|Un cane|Una gallina|Un gatto|Una capra
Chi è caduto?|{A}|{B}|Il festeggiato|Nessuno
Che odore c'era?|Di bruciato|Di pesce|Di incenso|Di fogna
Che cosa avete detto prima di scappare?|Scusate|Non siamo stati noi|Niente|Una parolaccia
Dove vi siete nascosti?|In un bagno|Sotto un tavolo|In macchina|Dietro una siepe
Che cosa avevate in mano?|Un coltello|Una bottiglia|Un ombrello|Una candela
Chi guidava?|{A}|{B}|Un minorenne|Non c'erano macchine
Quante persone c'erano?|Solo voi due|Una decina|Un centinaio|Troppe per contarle
Che cosa vi siete portati a casa?|Un ricordo|Un oggetto rubato|Una malattia|Gli avanzi
Chi ha pagato il conto?|{A}|{B}|Nessuno|Metà per uno
Che scusa avete dato al lavoro?|Influenza|Un lutto in famiglia|Nessuna|Il treno in ritardo
Chi vi ha aiutati?|Un prete|Un tassista|Una signora anziana|Nessuno
Di che colore era la porta?|Rossa|Verde|Bianca|Non c'era una porta
Com'è finita?|All'ospedale|A letto presto|In questura|A ballare
Che cosa non rifareste?|Bere così tanto|Fidarvi di uno sconosciuto|Correre|Rifareste tutto
Chi ha fatto la foto?|{A}|{B}|Un passante|Nessuno, per fortuna
Che cosa c'era nel bagagliaio?|Una valigia|Niente|Una pala|Del vino
Quanto è durato?|Dieci minuti|Tutta la notte|Un'ora|Tre giorni
Chi ha mentito per primo?|{A}|{B}|Tutti e due insieme|Nessuno, è tutto vero
`);

export const sesta: { id: string; game: string; level: string; text: string; [k: string]: string }[] = [
  ...["G16", "G17"].flatMap((g) => deck(g, WORDS, ([text]) => ({ text }))),
  ...deck("G32", G32, ([text, unit, val, note]) => ({ text, unit, val, note })),
  ...deck("G40", G40, ([text, a, b, c, d]) => ({ text, a, b, c, d })),
  ...deck("G53-1", G53A, ([text]) => ({ text })), ...deck("G53-2", G53B, ([text, a, b, c, d]) => ({ text, a, b, c, d })),
];
