/** Testi di Falso artista, Sintonia, Dizionario bugiardo, Il tribunale e Da 1 a 100. Le righe nuove vanno aggiunte solo in fondo. */
const deck = <T extends object>(game: string, s: string, f: (r: string[]) => T) => s.trim().split("\n").map((r, i) => ({ id: `${game}-${String(i + 1).padStart(3, "0")}`, game, level: "tutti", ...f(r.trim().split("|")) }));

/** Categoria, soggetto. */
const G12 = `
Animale|Fenicottero
Animale|Polpo
Animale|Riccio
Animale|Coccodrillo
Animale|Lumaca
Animale|Pipistrello
Animale|Giraffa
Animale|Struzzo
Mestiere|Becchino
Mestiere|Dentista
Mestiere|Boia
Mestiere|Pompiere
Mestiere|Idraulico
Mestiere|Chirurgo
Mestiere|Domatore di leoni
Mestiere|Postino
Luogo|Cimitero
Luogo|Prigione
Luogo|Ospedale
Luogo|Isola deserta
Luogo|Confessionale
Luogo|Autogrill
Luogo|Luna park
Luogo|Castello infestato
In cucina|Caffettiera
In cucina|Tritacarne
In cucina|Frullatore
In cucina|Pizza
In cucina|Lasagne
In cucina|Fiasco di vino
In cucina|Torta di compleanno
In cucina|Polpetta
In bagno|Water
In bagno|Vasca
In bagno|Dentiera
In bagno|Bidet
In bagno|Carta igienica
In bagno|Asciugacapelli
Mezzo di trasporto|Carro funebre
Mezzo di trasporto|Mongolfiera
Mezzo di trasporto|Sottomarino
Mezzo di trasporto|Monopattino
Mezzo di trasporto|Trattore
Mezzo di trasporto|Ambulanza
Mezzo di trasporto|Funivia
Cose da brividi|Ghigliottina
Cose da brividi|Vampiro
Cose da brividi|Zombie
Cose da brividi|Bara
Cose da brividi|Fantasma
Cose da brividi|Mummia
Cose da brividi|Strega
Cose da brividi|Sedia elettrica
Cose da brividi|Teschio
Festa|Matrimonio
Festa|Funerale
Festa|Addio al celibato
Festa|Battesimo
Festa|Presepe
Festa|Uovo di Pasqua
Sport|Sumo
Sport|Pugilato
Sport|Golf
Sport|Bocce
Sport|Equitazione
Sport|Paracadutismo
Corpo umano|Scheletro
Corpo umano|Cervello
Corpo umano|Baffi
Corpo umano|Ombelico
Corpo umano|Piede
Corpo umano|Naso
Oggetto|Manette
Oggetto|Motosega
Oggetto|Ombrello
Oggetto|Trappola per topi
Oggetto|Candela
Oggetto|Gabbia
Oggetto|Ancora
Oggetto|Bussola
`;

/** Estremo sinistro, estremo destro. */
const G18 = `
Freddo|Bollente
Innocuo|Da galera
Morte stupida|Morte eroica
Da poveri|Da ricchi
Inutile|Indispensabile
Brutto|Bellissimo
Peccato veniale|Inferno diretto
Da dire alla nonna|Da portare nella tomba
Regalo pessimo|Regalo perfetto
Profuma|Puzza
Sopravvalutato|Sottovalutato
Facile da uccidere|Impossibile da uccidere
Romantico|Inquietante
Da primo appuntamento|Da divorzio
Morbido|Duro
Silenzioso|Assordante
Sano|Letale
Elegante|Cafone
Lo fanno tutti|Lo fai solo tu
Da bambini|Da vecchi
Lavoro noioso|Lavoro da sogno
Triste|Esilarante
Economico|Rovinoso
Normale|Da ricovero
Si perdona|Non si perdona
Insipido|Saporito
Piccolo|Enorme
Dolore da niente|Dolore atroce
Lento|Velocissimo
Buon ultimo pasto|Pessimo ultimo pasto
Cane|Gatto
Cattivo dilettante|Cattivo professionista
Sexy|Ammosciante
Coraggioso|Stupido
Antico|Moderno
Nemmeno in chiesa|Solo in chiesa
Si dimentica subito|Ti segna per la vita
Facile da nascondere|Impossibile da nascondere
Dieta|Suicidio alimentare
Legale|Illegale
Da fare da soli|Da fare in gruppo
Asciutto|Bagnato
Buon alibi|Pessimo alibi
Musica da festa|Musica da funerale
Sfortuna|Karma
Umile|Megalomane
Amico|Nemico
Difetto adorabile|Difetto da lasciarlo
Sveglio|In coma
Vacanza da incubo|Vacanza da sogno
Nome da cane|Nome da avvocato
Pulito|Lurido
Non fa paura|Terrificante
Scusa credibile|Scusa ridicola
Da lunedì|Da sabato sera
Bugia innocente|Bugia che ti rovina
Cibo da ospedale|Cibo da re
Fragile|Indistruttibile
Tirchio|Spendaccione
Arma pessima|Arma perfetta
Privato|Da mettere sui manifesti
Santo|Demonio
Si impara in un'ora|Serve una vita
Parente gradito|Parente da evitare
Film da piangere|Film da ridere
Tatuaggio di cui vantarsi|Tatuaggio di cui pentirsi
Reato da principiante|Reato da genio
Odore di pulito|Odore di morto
Sottile|Grossolano
Meglio crudo|Meglio cotto
`;

/** Parola, definizione. */
const G20 = `
Petricore|L'odore della pioggia sulla terra asciutta
Onfaloscopia|La contemplazione del proprio ombelico
Nictofobia|La paura del buio
Apotropaico|Che serve ad allontanare gli influssi maligni
Scaramazza|Una perla di forma irregolare
Misoneista|Chi odia tutte le novità
Ubbia|Un timore senza fondamento, una fissazione
Cerretano|Un ciarlatano che vende fandonie in piazza
Catafratto|Coperto da un'armatura completa
Crapula|L'eccesso nel mangiare e nel bere
Esiziale|Che porta alla rovina o alla morte
Fescennino|Un canto popolare licenzioso dell'antica Roma
Gnomone|L'asta che fa ombra nella meridiana
Ircocervo|Un animale immaginario, metà caprone e metà cervo
Meriggiare|Riposare all'ombra nelle ore più calde
Nequizia|Una grande malvagità
Rabbuffo|Un rimprovero severo
Scotomizzare|Cancellare dalla mente, senza accorgersene, ciò che dà fastidio
Tafanario|Il sedere, detto in modo scherzoso
Vaniloquio|Un discorso senza senso
Zimarra|Una sopravveste lunga e larga
Agelasta|Una persona che non ride mai
Bubbola|Una frottola, una cosa non vera
Cachinno|Una risata sguaiata
Callipigia|Che ha un bel sedere
Diuturno|Che dura a lungo
Epistassi|La perdita di sangue dal naso
Fedifrago|Chi tradisce un patto o la parola data
Imbelle|Incapace di combattere
Lallazione|Il ripetere sillabe dei neonati prima di parlare
Malmostoso|Scontroso e di malumore
Orripilazione|La pelle d'oca
Pandiculazione|Lo stiracchiarsi mentre si sbadiglia
Prefica|Una donna pagata per piangere ai funerali
Proctalgia|Un dolore al sedere, in senso medico
Borborigmo|Il brontolio della pancia
Tanatoprassi|Il trattamento per conservare e sistemare un cadavere
Tricofagia|L'abitudine di mangiarsi i capelli
Trasecolare|Restare a bocca aperta per la meraviglia
Cenotafio|Un monumento funebre senza il morto dentro
Necroforo|Chi per mestiere trasporta i morti al cimitero
Autodafé|La lettura pubblica delle condanne dell'Inquisizione
Aruspice|Chi leggeva il futuro nelle viscere degli animali
Coprolalia|L'impulso incontrollabile a dire oscenità
Flebotomo|Chi un tempo praticava i salassi
Dromomania|L'impulso irresistibile a vagabondare
Tafofobia|La paura di essere sepolti vivi
Pogonofobia|La paura delle barbe
Triscaidecafobia|La paura del numero tredici
Ailurofobia|La paura dei gatti
Abigeato|Il furto di bestiame
Maramaldo|Chi infierisce su chi non può difendersi
Smoccolatoio|L'arnese per tagliare lo stoppino delle candele
Strapuntino|Un sedile pieghevole di fortuna
Sicumera|Una sicurezza di sé ostentata e antipatica
Verecondia|Il pudore, la timidezza nel mostrarsi
Cicisbeo|Il cavaliere che accompagnava in pubblico la moglie di un altro
Drudo|L'amante, in senso spregiativo
Lenone|Chi sfrutta la prostituzione
Carabattola|Un oggetto di poco valore
Ciangottare|Parlare in modo confuso, come i bambini piccoli
Baluginare|Apparire e sparire in un attimo, come una luce debole
Peritarsi|Esitare per timidezza o per scrupolo
Culaccino|Il segno che lascia un bicchiere bagnato sul tavolo
Gibigiana|Il riflesso di luce che uno specchio manda su un muro
Sbrendolo|Un pezzo di stoffa strappata che penzola
Cispa|La secrezione che si secca agli angoli degli occhi
Lippa|Un gioco di strada in cui si colpisce un bastoncino con un altro
Busillis|Il punto difficile di una questione
Guidrigildo|La somma che un assassino longobardo pagava alla famiglia del morto
Garrota|Uno strumento per giustiziare i condannati strangolandoli
Sesquipedale|Lungo in modo smisurato
Obnubilare|Offuscare la mente o la vista
Vessillifero|Chi porta la bandiera
`;

/** Capi d'accusa: «L'imputato…». */
const G39A = `
ha venduto la nonna su Vinted come «usata ma in ottimo stato»
si è finto morto per non pagare la cena
ha sostituito le ceneri dello zio con il caffè solubile
ha partecipato a un funerale solo per il buffet, e ha chiesto il bis
ha addestrato un piccione a rubare le fedi ai matrimoni
ha iscritto il parroco a un sito di incontri
ha fatto causa a un neonato per disturbo della quiete
ha usato il defibrillatore dell'ufficio per scaldare la pizza
ha messo l'ananas sulla pizza di un uomo in punto di morte
ha aperto un bed and breakfast dentro al cimitero
ha denunciato la propria ombra per stalking
ha sposato due persone lo stesso giorno, nella stessa chiesa
ha affittato la sala d'attesa del pronto soccorso per il suo compleanno
ha rubato la dentiera al sindaco durante il discorso di Natale
ha convinto un intero condominio che il mondo sarebbe finito martedì
ha partorito una scusa così brutta che il capo si è licenziato
ha fatto scappare un serial killer raccontandogli la sua giornata
ha brindato alla salute del morto, davanti alla vedova
ha tenuto in ostaggio un nano da giardino per tre anni
ha venduto biglietti per vedere l'autopsia di un orsacchiotto
ha mandato un messaggio vocale di quaranta minuti a un moribondo
ha corretto la grammatica di una lettera d'addio
ha fatto il karaoke durante un minuto di silenzio
ha scambiato l'acqua santa con la grappa
ha adottato un cinghiale e lo ha iscritto alle elementari
ha chiesto lo scontrino a un'offerta in chiesa
ha organizzato una caccia al tesoro in un ospizio, e il tesoro era l'eredità
ha spinto il nonno in piscina «per vedere se galleggiava»
ha finto un'allergia ai parenti, con tanto di certificato medico
ha pagato un esorcista con buoni pasto
ha licenziato la madre via email
ha insegnato le parolacce al pappagallo della suora
ha usato il testamento dello zio come lista della spesa
ha lasciato una recensione da una stella all'agenzia funebre, da vivo
ha truccato la tombola della casa di riposo
ha fatto evacuare un aereo per cercare una lente a contatto
ha tatuato il proprio codice fiscale sul cane
ha ipnotizzato la suocera e ha perso le istruzioni
ha servito cibo per gatti a una cena elegante, e hanno chiesto la ricetta
ha venduto un rene, ma non era il suo
`;
/** Parole da infilare nell'arringa. */
const G39B = `
prosciutto
ombelico
trattore
fenicottero
mutande
bidet
Garibaldi
scoiattolo
cemento
tisana
trombone
vescovo
canotto
melanzana
dentista
parmigiano
pigiama
vulcano
zanzara
citofono
lasagna
cammello
parrucca
termosifone
notaio
gelatina
sottomarino
prostata
cicogna
ascensore
tombola
capitone
manicomio
piumone
asfalto
stuzzicadenti
dinosauro
grondaia
ciabatta
tamburello
carciofo
sarcofago
Napoleone
pensione
trampolino
emorroidi
fisarmonica
polpetta
scontrino
cervo
bretelle
gorgonzola
tornado
materasso
clarinetto
geometra
piranha
catapulta
zabaione
canarino
moquette
condominio
struzzo
salvagente
cerotto
mozzarella
bungalow
candeggina
patente
maracas
supposta
veterinario
cocomero
formalina
semaforo
baffi
lavatrice
ornitorinco
elemosina
acquario
tirannide
scolapasta
guinzaglio
anguilla
abbronzatura
lampadario
naftalina
burocrazia
pandoro
imbuto
tapparella
fagiolo
capriola
stambecco
ventosa
pantofola
colesterolo
girandola
spazzolone
tricheco
ghigliottina
cavatappi
divano
moccolo
reggiseno
aspirapolvere
pinguino
taccuino
crostata
fogna
zucchina
bersagliere
aragosta
cassapanca
minestrone
tostapane
vedova
rastrello
gommone
pappagallo
turbante
lombrico
marmellata
dirigibile
bavaglino
sifone
`;

/** Tema, che cosa vale 1, che cosa vale 100. */
const G65 = `
Modi di morire|Noioso|Spettacolare
Cose da trovare nel letto|Piacevole|Terrificante
Animali in una rissa|Lo batti tu|Ti ammazza
Regali di matrimonio|Offensivo|Da piangere di gioia
Cose da dire a un funerale|Fuori luogo|Perfetta
Reati|Una multa|L'ergastolo
Cibi da mangiare tutta la vita|Mai|Per sempre
Personaggi con cui restare chiusi in ascensore|Un incubo|Un sogno
Cose che fanno i parenti a Natale|Sopportabile|Insopportabile
Superpoteri|Inutile|Invincibile
Lavori|Lo farei gratis al contrario|Il lavoro dei sogni
Cose da portare su un'isola deserta|Inutile|Ti salva la vita
Bugie|Innocente|Ti rovina
Ultime parole prima di morire|Banali|Leggendarie
Cose che puzzano|Appena|Da svenire
Cose da fare al primo appuntamento|Scappa|Ti sposa
Modi per farsi licenziare|Lento|Immediato
Oggetti come arma del delitto|Inefficace|Infallibile
Cose imbarazzanti in pubblico|Fa sorridere|Devi cambiare città
Dolori|Un pizzico|Da svenire
Cose che spaventano i bambini|Per niente|Traumi a vita
Cose da comprare con mille euro|Uno spreco|Un affare
Personaggi storici a cena|Che noia|Serata indimenticabile
Cose sexy|Per niente|Troppo
Vacanze|Punizione|Paradiso
Motivi per divorziare|Assurdo|Sacrosanto
Cose che trovi in cantina|Normale|Chiami la polizia
Peccati|Due Ave Maria|Inferno diretto
Piatti italiani|Lascio lì|Ucciderei per averlo
Rumori di notte|Torno a dormire|Chiamo l'esorcista
Tatuaggi|Da cancellare|Capolavoro
Scuse per non uscire|Non ci crede nessuno|Inattaccabile
Cattivi dei film|Tenero|Il male assoluto
Cose che fa un ex|Civile|Da denuncia
Epoche in cui vivere|Morto in una settimana|Vita da re
Cose da dire al capo|Promosso|Portato fuori dalla sicurezza
Canzoni per un funerale|Fuori luogo|Piangono tutti
Cose che costano|Spiccioli|Vendi un rene
Catastrofi|Un contrattempo|Fine dell'umanità
Cose che ti fanno arrabbiare|Alzo le spalle|Rovescio il tavolo
Nomi per un figlio|Bullizzato|Destinato alla gloria
Posti dove nascondere un cadavere|Lo trovano subito|Mai più ritrovato
Cose da mangiare per scommessa|Facile|Meglio morire
Persone famose da presidente|Catastrofe|Età dell'oro
Fobie|Capibile|Da ricovero
Cose dolci|Appena|Mal di denti
Cose da fare prima di morire|Tempo perso|Imperdibile
Domande della zia|Innocente|Coltellata
Odori|Fogna|Paradiso
Popolarità di un animale|Lo odiano tutti|Lo amano tutti
`;

export const quinta: { id: string; game: string; level: string; text: string; [k: string]: string }[] = [
  ...deck("G12", G12, ([cat, text]) => ({ text, cat })), ...deck("G18", G18, ([a, b]) => ({ text: `${a} / ${b}`, a, b })), ...deck("G20", G20, ([text, def]) => ({ text, def })),
  ...deck("G39-1", G39A, ([text]) => ({ text })), ...deck("G39-2", G39B, ([text]) => ({ text })), ...deck("G65", G65, ([text, a, b]) => ({ text, a, b })),
];
