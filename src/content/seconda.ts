/** Mazzi della seconda ondata, scritti a mano: una carta per riga. Aggiungere solo in fondo, per non cambiare gli identificativi. */

const rows = (s: string) => s.trim().split("\n").map((r) => r.trim()).filter(Boolean);
const cards = <T extends object>(game: string, list: string[], f: (r: string) => T) =>
  list.map((r, i) => ({ id: `${game}-${String(i + 1).padStart(3, "0")}`, game, level: "tutti", ...f(r) }));
const split = (r: string, by: string) => r.split(by).map((x) => x.trim());

/** Coppie simili. Dopo «=» gli altri nomi accettati. */
const G04 = `
Traghetto / Crociera
Pizza / Focaccia
Chitarra / Violino
Lupo / Volpe
Mare / Lago
Treno / Metropolitana = Metro
Gelato / Granita
Occhiali / Lenti a contatto = Lenti
Divano / Poltrona
Cappuccino / Caffellatte
Pioggia / Neve
Calcio / Pallavolo
Matita / Penna
Bicicletta = Bici / Monopattino
Biblioteca / Libreria
Cane / Gatto
Zucchero / Miele
Medico = Dottore / Infermiere
Candela / Lampadina
Montagna / Collina
Forchetta / Cucchiaio
Cinema / Teatro
Albergo = Hotel / Campeggio
Limone / Arancia
Sciarpa / Cappello
Doccia / Vasca da bagno = Vasca
Ape / Vespa
Aereo / Elicottero
Matrimonio / Battesimo
Zaino / Valigia
Orologio / Sveglia
Burro / Margarina
Patatine / Popcorn
Tennis / Ping pong
Coccodrillo / Lucertola
Castello / Palazzo
Shampoo / Bagnoschiuma
Lasagne / Cannelloni
Coperta / Lenzuolo
Maestro / Professore
Fantasma / Vampiro
Spiaggia / Piscina
Cornetto / Brioche
Tappeto / Moquette
Ombrello / Impermeabile
Nonna / Zia
Birra / Vino
Farfalla / Falena
Balcone / Terrazza
Squalo / Delfino
Marmellata / Crema di nocciole = Nutella
Sci / Snowboard
Scale / Ascensore
Lettera / Cartolina
Giraffa / Zebra
Dentista / Parrucchiere
Tè / Camomilla
Carnevale / Halloween
Pilota / Autista
Anello / Bracciale
`;

const G05 = `
Aeroporto: pilota, assistente di volo, addetto ai bagagli, passeggero in ritardo, agente di sicurezza, barista, addetto al check-in, turista
Ospedale: chirurgo, infermiera, paziente, addetto alle pulizie, visitatore, anestesista, volontario, farmacista
Scuola: insegnante, studente, bidello, preside, supplente, genitore, cuoco della mensa, segretario
Spiaggia: bagnino, venditore di cocco, turista, surfista, bambino con il secchiello, gelataio, noleggiatore di pedalò, archeologo in vacanza
Ristorante: cuoco, cameriere, lavapiatti, critico gastronomico, cliente abituale, sommelier, musicista, proprietario
Supermercato: cassiere, magazziniere, cliente con il carrello pieno, macellaio, addetto alla sicurezza, fornaio, direttore, promoter
Treno notturno: macchinista, controllore, pendolare, viaggiatore senza biglietto, cuccettista, venditore di panini, suora, studente fuori sede
Circo: clown, acrobata, domatore, giocoliere, venditore di zucchero filato, spettatore, mago, tecnico delle luci
Museo: guida, custode, turista, restauratore, ladro, direttore, studente d'arte, bigliettaio
Stadio: calciatore, arbitro, tifoso, allenatore, telecronista, venditore di bibite, massaggiatore, raccattapalle
Cinema: proiezionista, spettatore, addetto ai popcorn, maschera, critico, regista in incognito, innamorato, bambino annoiato
Nave da crociera: capitano, animatore, passeggero, cuoco, cantante, meccanico, cameriera, medico di bordo
Sottomarino: comandante, addetto al sonar, cuoco, meccanico, medico, marinaio, addetto ai siluri, scienziato
Stazione sciistica: maestro di sci, turista, soccorritore, addetto alla seggiovia, noleggiatore, snowboarder, barista del rifugio, gattista
Castello medievale: re, cavaliere, giullare, cuoca, prigioniero, guardia, menestrello, fabbro
Teatro: attrice, regista, suggeritore, spettatore, costumista, tecnico del suono, direttore d'orchestra, critico
Zoo: guardiano, veterinario, visitatore, fotografo, bigliettaio, addetto al cibo, bambino, biologa
Banca: cassiere, direttore, cliente, guardia giurata, rapinatore, consulente, addetto alle pulizie, tecnico del bancomat
Matrimonio: sposa, testimone, fotografo, suocera, cameriere, parroco, invitato imbucato, musicista
Campeggio: campeggiatore, guardia forestale, animatore, proprietario, capo scout, cuoco, ciclista, turista straniero
Stazione spaziale: comandante, ingegnere, biologa, turista spaziale, medico, addetto alle comunicazioni, astronomo, pilota
Nave pirata: capitano, mozzo, cannoniere, prigioniero, cuoco, vedetta, cartografo, timoniere
Discoteca: DJ, buttafuori, barista, ballerina, guardarobiere, cliente, fotografo, addetto alle luci
Biblioteca: bibliotecario, studente, scrittore, pensionato con il giornale, ricercatore, volontario, bambino, addetto alla sicurezza
Terme: massaggiatore, cliente, receptionist, bagnino, estetista, giardiniere, coppia in vacanza, idraulico
Fattoria: contadino, veterinario, trattorista, casaro, turista, apicoltore, bracciante, cane da pastore
Commissariato: ispettore, sospettato, avvocato, testimone, agente, giornalista, centralinista, addetto alle impronte
Set cinematografico: regista, attrice, controfigura, truccatore, cameraman, sceneggiatore, comparsa, tecnico del suono
Luna park: giostraio, bambino, venditore di zucchero filato, cassiere, attore della casa stregata, meccanico, genitore, adolescente
Mercato del pesce: pescatore, pescivendolo, cliente, ristoratore, ispettore sanitario, facchino, gabbiano, banditore
`;

/** Stessa unità e formato, altrimenti la risposta tradisce subito l'impostore. */
const G07 = `
Quanti minuti impieghi a prepararti per uscire? / Quanti minuti dura la tua pausa pranzo?
Quante ore dormi di solito? / Quante ore al giorno passi al telefono?
A che ora ti svegli nel fine settimana? / A che ora fai colazione durante la settimana?
Quanti caffè bevi al giorno? / Quanti bicchieri d'acqua bevi al giorno?
Quante paia di scarpe hai? / Quanti libri hai in camera?
Quanto spenderesti per una cena speciale, in euro? / Quanto spenderesti per un paio di scarpe, in euro?
Un cibo che mangeresti ogni giorno? / Un cibo che porteresti a un picnic?
Un animale che vorresti avere in casa? / Un animale che ti fa paura?
Una città dove vorresti vivere? / Una città che ti ha deluso o che eviteresti?
Un film che hai visto più di due volte? / Un film che non hai mai finito?
Un oggetto che porti sempre con te? / Un oggetto che perdi di continuo?
Una cosa che fai appena sveglio? / Una cosa che fai prima di dormire?
Un profumo che ti piace? / Un odore che ti ricorda l'infanzia?
Uno sport che ti piacerebbe provare? / Uno sport che guarderesti in televisione?
Una materia che ti piaceva a scuola? / Una materia che insegneresti?
Quante volte al mese ordini cibo a casa? / Quante volte al mese vai a mangiare fuori?
Quanti messaggi non letti hai adesso? / Quante foto hai fatto questa settimana?
Un colore per le pareti di camera tua? / Un colore che indossi spesso?
Un personaggio famoso con cui cenare? / Un personaggio famoso che ti sta antipatico?
Una canzone da cantare in macchina? / Una canzone da ballare a un matrimonio?
Quanti anni avevi al tuo primo viaggio senza genitori? / Quanti anni avevi quando hai avuto il primo telefono?
Un regalo che ti piacerebbe ricevere? / Un regalo che hai riciclato o ricicleresti?
Una cosa che compreresti con mille euro? / Una cosa che venderesti di casa tua?
Un gusto di gelato che prendi sempre? / Un gusto di gelato che non prenderesti mai?
Un mestiere che sognavi da piccolo? / Un mestiere che non faresti mai?
Quanti chilometri cammineresti senza lamentarti? / Quanti chilometri fai di solito in un giorno?
Un'emoji che usi spesso? / Un'emoji che non sopporti?
Una scusa per arrivare tardi? / Una scusa per andare via presto da una festa?
Un superpotere che vorresti? / Un superpotere che sarebbe inutile?
Un posto dove ti rilassi? / Un posto dove ti annoi?
Una parola per descrivere il tuo lunedì? / Una parola per descrivere il tuo sabato sera?
Un piatto che sai cucinare bene? / Un piatto che ordini al ristorante?
Una cosa che ti fa ridere? / Una cosa che ti mette in imbarazzo?
Quante persone inviteresti alla tua festa ideale? / Quante persone hai sentito al telefono questa settimana?
Un voto da 1 a 10 alla tua puntualità? / Un voto da 1 a 10 al tuo ordine in casa?
Un voto da 1 a 10 alla tua cucina? / Un voto da 1 a 10 a come guidi o guideresti?
Un cartone animato che guardavi da piccolo? / Un cartone animato che faresti vedere a tuo figlio?
Una cosa che trovi sempre nel tuo frigo? / Una cosa che trovi sempre nella tua borsa o nello zaino?
Un'abitudine che vorresti togliere? / Un'abitudine degli altri che ti dà fastidio?
Un mese in cui andresti in vacanza? / Un mese che elimineresti dal calendario?
`;

/** Parola: cinque vietate. */
const G13 = `
Ombrello: pioggia, bagnato, aprire, manico, temporale
Pizza: mozzarella, pomodoro, forno, Napoli, margherita
Vampiro: sangue, canini, Dracula, notte, aglio
Semaforo: rosso, verde, giallo, strada, incrocio
Pinguino: ghiaccio, Polo, uccello, bianco, frac
Astronauta: spazio, luna, razzo, tuta, stella
Dentista: bocca, carie, trapano, studio, poltrona
Sveglia: mattina, suono, orologio, dormire, alzarsi
Chitarra: corde, suonare, musica, strumento, plettro
Elefante: proboscide, zanne, grande, memoria, Africa
Gelato: freddo, cono, estate, leccare, gusto
Ascensore: salire, piano, pulsante, scale, palazzo
Pirata: nave, benda, tesoro, uncino, mare
Neve: bianca, freddo, inverno, fiocco, pupazzo
Barbiere: capelli, forbici, taglio, barba, rasoio
Vulcano: lava, eruzione, Etna, montagna, fuoco
Passaporto: viaggio, documento, frontiera, estero, foto
Zanzara: pungere, insetto, estate, prurito, sangue
Biblioteca: libri, leggere, silenzio, prestito, scaffale
Calcio: pallone, squadra, gol, campo, porta
Specchio: riflesso, guardarsi, vetro, bagno, immagine
Matrimonio: sposa, anello, chiesa, torta, invitati
Cioccolato: cacao, dolce, fondente, latte, tavoletta
Telefono: chiamare, cellulare, numero, schermo, squillare
Giraffa: collo, lungo, alta, macchie, savana
Aereo: volare, pilota, ali, aeroporto, viaggio
Babbo Natale: regali, renne, barba, camino, dicembre
Frigorifero: freddo, cucina, cibo, conservare, congelatore
Fantasma: lenzuolo, paura, morto, spirito, castello
Bicicletta: pedali, ruote, manubrio, catena, casco
Tartaruga: guscio, lenta, corazza, animale, lepre
Caffè: tazzina, espresso, bar, bere, moka
Ponte: fiume, attraversare, stretto, sopra, collegare
Fotografia: scattare, macchina, album, immagine, sorriso
Detective: indagine, lente, indizi, Sherlock, colpevole
Cuscino: letto, testa, dormire, morbido, federa
Leone: re, savana, criniera, ruggito, felino
Tennis: racchetta, pallina, rete, campo, set
Doccia: acqua, lavarsi, bagno, sapone, vasca
Ape: miele, pungere, alveare, fiore, regina
Cinema: film, schermo, popcorn, sala, attore
Scacchi: re, regina, pedone, matto, scacchiera
Mago: bacchetta, cilindro, coniglio, trucco, magia
Montagna: cima, alta, scalare, neve, valle
Candela: cera, fiamma, accendere, torta, luce
Robot: metallo, automatico, macchina, umano, futuro
Pompiere: fuoco, spegnere, camion, casco, incendio
Farfalla: ali, bruco, insetto, volare, colori
Sciopero: lavoro, treni, protesta, sindacato, fermarsi
Lavatrice: panni, sporco, detersivo, centrifuga, pulire
Coccodrillo: denti, rettile, fiume, verde, palude
Sauna: caldo, sudare, vapore, legno, terme
Occhiali: vista, lenti, sole, naso, vedere
Cane: abbaiare, gatto, guinzaglio, animale, coda
Spaghetti: pasta, lunghi, forchetta, sugo, carbonara
Treno: binario, stazione, vagone, biglietto, ferrovia
Halloween: zucca, costume, dolcetto, paura, ottobre
Subacqueo: immersione, bombola, mare, pesci, maschera
Bussola: nord, ago, orientarsi, direzione, magnetica
Sirena: coda, mare, pesce, cantare, donna
Banana: frutta, gialla, buccia, scimmia, scivolare
Orchestra: direttore, musica, strumenti, violino, concerto
Unicorno: corno, cavallo, magico, arcobaleno, fantasia
Carnevale: maschera, coriandoli, Venezia, costume, carri
Autobus: fermata, autista, biglietto, mezzo, città
Tesoro: oro, mappa, pirata, forziere, trovare
Scuola: studenti, classe, insegnante, banco, imparare
Aquilone: vento, filo, volare, cielo, spiaggia
Dinosauro: estinto, enorme, rettile, fossile, meteorite
Lampadina: luce, accendere, idea, Edison, elettricità
Nuotare: acqua, piscina, stile, mare, galleggiare
Polizia: ladro, arrestare, manette, volante, divisa
Sale: pepe, mare, cucina, bianco, condire
Terremoto: scossa, tremare, terra, crollo, magnitudo
Panettone: Natale, uvetta, canditi, Milano, dolce
Palestra: muscoli, pesi, allenarsi, tapis roulant, sudare
Torre di Pisa: pendente, storta, Toscana, monumento, turisti
Colosseo: Roma, gladiatori, arena, antico, monumento
Valigia: viaggio, vestiti, preparare, bagaglio, rotelle
Compleanno: torta, candeline, regali, anni, festa
Orologio: tempo, polso, lancette, ora, minuti
Sci: neve, pista, montagna, scarponi, scendere
Cactus: spine, deserto, pianta, pungere, acqua
Balena: mare, enorme, cetaceo, Pinocchio, spruzzo
Telecomando: televisione, canale, tasti, divano, cambiare
Medusa: mare, bruciare, trasparente, tentacoli, spiaggia
Aspirapolvere: pulire, polvere, casa, pavimento, sacchetto
Karaoke: cantare, microfono, canzone, testo, schermo
Segreto: dire, nascosto, nessuno, sapere, confidare
Ragno: tela, otto, zampe, insetto, paura
Formaggio: latte, topo, parmigiano, stagionato, mucca
Traffico: auto, coda, fermi, città, clacson
Navigatore: strada, mappa, auto, svolta, destinazione
Trapezista: circo, volare, aria, rete, acrobata
Hotel: camera, dormire, stelle, vacanza, reception
Zucca: arancione, Halloween, Cenerentola, verdura, autunno
Password: segreta, accesso, computer, dimenticare, caratteri
Anguria: rossa, semi, estate, frutto, verde
Sonnifero: dormire, pastiglia, medico, notte, insonnia
Pescatore: canna, amo, pesce, barca, lenza
Castello: re, principessa, torre, medioevo, sabbia
Ambulanza: ospedale, sirena, malato, soccorso, veloce
Tatuaggio: pelle, inchiostro, disegno, ago, permanente
Pigiama: notte, dormire, letto, indossare, comodo
Dado: sei, lanciare, gioco, cubo, numero
Eclissi: sole, luna, oscurità, coprire, astronomia
Labirinto: perdersi, uscita, Minotauro, muri, siepe
Moquette: tappeto, pavimento, stanza, morbida, polvere
Arbitro: fischietto, partita, cartellino, regole, rigore
Selfie: foto, telefono, sé, bastone, autoscatto
Tosse: gola, malato, sciroppo, raffreddore, colpo
Regina: re, corona, Inghilterra, trono, scacchi
Cometa: stella, coda, cielo, Natale, spazio
Cravatta: collo, nodo, camicia, elegante, uomo
Bagnino: spiaggia, salvare, mare, fischietto, piscina
Discoteca: ballare, musica, notte, locale, DJ
Maratona: correre, chilometri, gara, atleta, New York
Puzzle: pezzi, incastrare, immagine, comporre, gioco
Bidello: scuola, campanella, pulire, corridoio, chiavi
Eco: voce, montagna, ripetere, suono, rimbombo
`;

const G15 = `
Pinocchio, Giulio Cesare, Cleopatra, Leonardo da Vinci, Sherlock Holmes, Biancaneve, Batman, Superman, Zorro, Dracula
Cappuccetto Rosso, Cristoforo Colombo, Napoleone, Albert Einstein, Robin Hood, Tarzan, Mary Poppins, Harry Potter, Babbo Natale, La Befana
Il gatto con gli stivali, King Kong, Frankenstein, Peter Pan, Cenerentola, Dante Alighieri, La Gioconda, Il Titanic, Romeo e Giulietta, Ulisse
Asciugacapelli, Monopattino, Spazzolino, Trampolino, Forbici, Ombrellone, Tosaerba, Aspirapolvere, Ferro da stiro, Macchina da scrivere
Mongolfiera, Altalena, Sedia a dondolo, Cavatappi, Salvagente, Fisarmonica, Tromba, Batteria, Stampelle, Paracadute
Canguro, Struzzo, Lumaca, Scimmia, Fenicottero, Granchio, Pavone, Coccodrillo, Gorilla, Polpo
Pipistrello, Riccio, Serpente, Gallina, Mucca, Cammello, Panda, Zanzara, Picchio, Orso polare
Torre Eiffel, Colosseo, Piramidi, Muraglia cinese, Statua della Libertà, Venezia, Polo Nord, Deserto, Isola deserta, Vulcano
Autogrill, Ascensore, Montagne russe, Casello autostradale, Sala d'attesa, Karaoke, Tintarella, Ingorgo, Colpo di fulmine, Mal di denti
Parcheggio, Primo appuntamento, Trasloco, Dieta, Insonnia, Solletico, Starnuto, Sbadiglio, Sonnambulo, Singhiozzo
Cuoco, Domatore, Direttore d'orchestra, Vigile urbano, Chirurgo, Pugile, Ballerina, Idraulico, Astronauta, Prestigiatore
Spaghetti, Sushi, Zucchero filato, Uovo sodo, Anguria, Gomma da masticare, Peperoncino, Fonduta, Caffè, Popcorn
Moonwalk, Tango, Yoga, Sci nautico, Tiro alla fune, Nascondino, Limbo, Judo, Bowling, Golf
Lavarsi i denti, Cambiare una gomma, Montare un mobile, Fare la valigia, Perdere le chiavi, Camminare sul ghiaccio, Infilare un ago, Mettere le lenti a contatto, Dipingere un muro, Scattare un selfie
`;

const G28 = `
Dimmi un frutto rosso.
Dimmi un animale della fattoria.
Dimmi una cosa che si porta in spiaggia.
Dimmi un gusto di gelato.
Dimmi un colore.
Dimmi una città italiana.
Dimmi un numero da 1 a 10.
Dimmi uno sport con la palla.
Dimmi una cosa che trovi in frigorifero.
Dimmi un ingrediente della pizza.
Dimmi un mezzo di trasporto.
Dimmi un giorno della settimana.
Dimmi uno strumento musicale.
Dimmi un animale che fa paura.
Dimmi una cosa che si perde spesso.
Dimmi un regalo banale.
Dimmi un mestiere pericoloso.
Dimmi una cosa che si trova in bagno.
Dimmi un personaggio delle fiabe.
Dimmi un supereroe.
Dimmi una scusa per arrivare tardi.
Dimmi un Paese europeo.
Dimmi una cosa che vola.
Dimmi un tipo di pasta.
Dimmi una bevanda.
Dimmi una cosa rotonda.
Dimmi un mese dell'anno.
Dimmi una cosa che fa rumore.
Dimmi un dolce di Natale.
Dimmi una parte del corpo.
Dimmi un fiore.
Dimmi una cosa che si fa la domenica.
Dimmi una cosa che costa troppo.
Dimmi un insetto.
Dimmi una cosa che c'è in ogni zaino.
Dimmi una materia scolastica.
Dimmi un animale con la coda lunga.
Dimmi una cosa che si mangia con le mani.
Dimmi una cosa che si rompe facilmente.
Dimmi un posto dove si fa la fila.
Dimmi un film che hanno visto tutti.
Dimmi una cosa gialla.
Dimmi una cosa che si mette in valigia per prima.
Dimmi un cantante italiano.
Dimmi una cosa che si fa in macchina durante un viaggio lungo.
Dimmi un rumore che sveglia.
Dimmi una verdura che i bambini non vogliono.
Dimmi un animale domestico.
Dimmi una cosa che si trova in cucina.
Dimmi un monumento famoso.
Dimmi una cosa bianca.
Dimmi un capo di abbigliamento invernale.
Dimmi una cosa che si festeggia.
Dimmi un condimento per l'insalata.
Dimmi una cosa che si dice al telefono.
Dimmi un attrezzo da lavoro.
Dimmi un pesce.
Dimmi una cosa che ha le ruote.
Dimmi un gioco da tavolo.
Dimmi una cosa che si fa prima di dormire.
Dimmi un pianeta.
Dimmi una cosa che si compra al supermercato ogni settimana.
Dimmi una lingua straniera.
Dimmi una cosa che trovi in un ufficio.
Dimmi un animale dello zoo.
Dimmi una cosa che si presta e non torna più.
Dimmi una pizza.
Dimmi un nome da cane.
Dimmi una cosa morbida.
Dimmi una lettera dell'alfabeto.
`;

/** Incarichi innocui: niente contatto fisico, alcol, soldi o cose imbarazzanti per chi li subisce. */
const G36 = [`
Ottieni un consiglio per una gita.
Fatti raccontare un ricordo di scuola.
Fatti consigliare un film.
Fai dire a qualcuno la parola «magari».
Fatti prestare una penna o un oggetto simile.
Fai dire a qualcuno che ore sono.
Fatti passare un oggetto che potevi prendere da solo.
Fatti spiegare una ricetta.
Fai dire a qualcuno il suo colore preferito.
Fatti dire il nome di un animale domestico, anche del passato.
Fai parlare qualcuno del tempo che farà domani.
Fatti consigliare una canzone.
Ricevi un complimento per qualcosa che indossi.
Fai dire a qualcuno «hai ragione».
Fatti raccontare cosa ha mangiato qualcuno a pranzo.
Fai nominare a qualcuno una città straniera.
Fatti mostrare una foto sul telefono.
Fai cambiare posto a qualcuno con una scusa gentile.
Fatti dire quale serie sta guardando qualcuno.
Fai dire a qualcuno un proverbio.
Fatti spiegare le regole di un gioco o di uno sport.
Fai dire a qualcuno il nome di un suo insegnante.
Fatti versare dell'acqua da qualcuno.
Fai raccontare a qualcuno il suo ultimo viaggio.
`, `
Fai proporre un nome per il gruppo da due persone.
Fai ridere qualcuno senza dire una parola.
Convinci due persone a discutere su quale sia il gelato migliore.
Fai cantare a qualcuno almeno tre parole di una canzone.
Fatti imitare un animale da qualcuno.
Fai fare un brindisi a qualcun altro, anche con l'acqua.
Fai alzare in piedi due persone contemporaneamente.
Fai ripetere a qualcuno la stessa frase tre volte.
Convinci qualcuno di un fatto inventato e innocuo per almeno un minuto.
Fai scattare una foto di gruppo senza proporla tu.
Fai dire a due persone la stessa parola a tua scelta.
Fai parlare qualcuno in dialetto.
Fatti insegnare un passo di danza o un gesto.
Fai contare qualcuno ad alta voce almeno fino a cinque.
Fai indovinare a qualcuno a che numero stai pensando.
Fai guardare a tre persone il soffitto o il cielo.
Usa la parola «ornitorinco» in un discorso serio senza che nessuno rida.
Fai raccontare una barzelletta a qualcuno.
Fatti dare un soprannome nuovo.
Fai dire a qualcuno il titolo di un film sbagliato e lascia che un altro lo corregga.
Fai disegnare qualcosa a qualcuno, anche sul telefono.
Fai scegliere a due persone una parola segreta in comune.
`, `
Fai partire un applauso spontaneo.
Fai cantare insieme almeno tre persone.
Fai fare a tutti un minuto di silenzio senza chiederlo apertamente.
Convinci tre persone a fare la stessa posa in una foto.
Fai fare a due persone uno scambio di oggetti.
Fai in modo che qualcuno racconti a tutti una storia che gli hai suggerito tu.
Fai votare il gruppo su una questione del tutto inutile.
Fai ballare qualcuno per almeno cinque secondi.
Fai usare a tre persone diverse la parola «strepitoso».
Fai organizzare a qualcuno la prossima uscita, con una data.
Fai partire un gioco di parole a cui partecipano almeno quattro persone.
Fai spostare un oggetto della stanza a tre persone diverse.
Fai imitare a due persone lo stesso personaggio.
Fai recitare a qualcuno una poesia o una filastrocca intera.
Convinci qualcuno a presentarsi al gruppo come se non lo conosceste.
Fai fare una ola ad almeno quattro persone.
Fai battere il cinque a due persone che non stavano parlando.
Fai inventare al gruppo uno slogan e fallo ripetere ad almeno tre persone.
Fai scommettere due persone su qualcosa, senza soldi in palio.
Fai parlare qualcuno in rima per almeno due frasi.
`];

/** Lingua inventata: ogni riga è una carta. In ordine: vita quotidiana, idea, guerra, scienza, meraviglia. Un mazzo per era. */
const G58 = [`
Pelliccia / Paura / Clava / Pioggia / Pittura nella grotta
Uovo / Sogno / Agguato / Stella / Tamburo
Formica / Mamma / Ferita / Ghiaccio / Collana di denti
Miele / Fame / Lupo / Ombra / Danza
Bastone / Bugia / Fuga / Fulmine / Statuetta
Osso / Amicizia / Trappola / Neve / Tatuaggio
Bacca / Funerale / Nemico / Fiume / Maschera
Nido / Risata / Lancia / Tramonto / Flauto
Zanzara / Sonno / Preda / Vento / Capanna sull'albero
Fango / Nascita / Orso / Radice / Falò
Pesce / Rabbia / Fionda / Montagna / Canto
Conchiglia / Regalo / Capo / Febbre / Cerchio di pietre
`, `
Pane / Legge / Spada / Ruota / Piramide
Vino / Dio / Scudo / Calendario / Tempio
Sapone / Schiavitù / Catapulta / Aratro / Teatro
Olio / Matrimonio / Elmo / Acquedotto / Statua
Formaggio / Tassa / Esercito / Alfabeto / Mosaico
Sandalo / Re / Assedio / Vela / Labirinto
Vaso / Eredità / Spia / Bilancia / Oracolo
Lana / Mercato / Muraglia / Medicina / Mummia
Sale / Debito / Generale / Chiodo / Faro
Specchio / Filosofia / Arco / Ponte / Giochi olimpici
Asino / Tradimento / Prigioniero / Vetro / Biblioteca
Candela / Processo / Pace / Eclissi / Corona
`, `
Forchetta / Università / Cannone / Bussola / Cattedrale
Occhiali / Banca / Castello / Stampa / Violino
Cioccolato / Eresia / Pirata / Telescopio / Fuochi d'artificio
Bottone / Pellegrinaggio / Armatura / Mulino / Affresco
Caffè / Rivoluzione / Balestra / Orologio / Opera lirica
Ombrello / Scommessa / Duello / Microscopio / Giardino reale
Parrucca / Contratto / Moschetto / Mappa / Carnevale
Patata / Galateo / Cavaliere / Peste / Mongolfiera
Giornale / Colonia / Ammiraglio / Gravità / Fontana
Tabacco / Superstizione / Ghigliottina / Vaccino / Arazzo
`, `
Frigorifero / Democrazia / Carro armato / Treno / Cinema
Jeans / Sciopero / Sottomarino / Elettricità / Grattacielo
Lavatrice / Pubblicità / Trincea / Antibiotico / Passo sulla Luna
Supermercato / Psicologia / Paracadute / Benzina / Fumetto
Ascensore / Assicurazione / Mina / Radiografia / Parco dei divertimenti
Telefono / Moda / Dogana / Batteria / Rock and roll
Autostrada / Privacy / Elicottero / Allergia / Fotografia
Pannolino / Femminismo / Maschera antigas / Plastica / Coppa del mondo
Pizza surgelata / Burocrazia / Radar / Trapianto / Televisione
Spazzolino / Vacanza / Sabotaggio / Fecondazione / Ipnosi
`, `
Influencer / Intelligenza artificiale / Drone / Clonazione / Città su Marte
Robot domestico / Criptovaluta / Attacco informatico / Teletrasporto / Ascensore spaziale
Cibo stampato / Immortalità / Invisibilità / Riscaldamento globale / Viaggio nel tempo
Occhiali virtuali / Reddito universale / Raggio laser / Cuore artificiale / Zoo di dinosauri
Auto volante / Meme / Esoscheletro / Fusione nucleare / Contatto alieno
Selfie / Matrimonio con un robot / Scudo spaziale / Memoria trapiantata / Sogno registrato
`];

const places = rows(G05).map((r) => split(r, ":")[0]);

export const seconda = [
  ...cards("G04", rows(G04), (r) => {
    const [a, b] = split(r, "/").map((x) => split(x, "="));
    return { a: a[0], b: b[0], aAlias: a.slice(1), bAlias: b.slice(1) };
  }),
  ...cards("G05", rows(G05), (r) => { const [place, jobs] = split(r, ":"); return { place, jobs: split(jobs, ","), all: places }; }),
  ...cards("G07", rows(G07), (r) => { const [a, b] = split(r, " / "); return { a, b }; }),
  ...cards("G13", rows(G13), (r) => { const [word, no] = split(r, ":"); return { word, no: split(no, ",") }; }),
  ...cards("G15", rows(G15).flatMap((r) => split(r, ",")), (word) => ({ word })),
  ...cards("G28", rows(G28), (text) => ({ text })),
  ...G36.flatMap((s, i) => cards(`G36-${i + 1}`, rows(s), (text) => ({ text }))),
  ...G58.flatMap((s, i) => cards(`G58-${i + 1}`, rows(s), (r) => ({ words: split(r, "/") }))),
];
