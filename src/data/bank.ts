// Banque de questions rédigées (sciences et culture générale).
// Règle : chaque question a une réponse vérifiable et une source.
// Statut : rédigées avec l'aide d'une IA à partir de faits très établis ; à relire par un humain
// avant un lancement public (voir docs/CONCEPTION.md §9).
import type { Category } from "@/lib/types";

export type BankQuestion = {
  id: string;
  category: Extract<Category, "sciences" | "culture" | "politics">;
  level: number;
  prompt: string;
  answer: string;
  wrong: [string, string, string];
  explanation: string;
  source: string; // titre de l'article Wikipédia en français
};

const q = (
  id: string,
  category: BankQuestion["category"],
  level: number,
  prompt: string,
  answer: string,
  wrong: [string, string, string],
  explanation: string,
  source: string,
): BankQuestion => ({ id, category, level, prompt, answer, wrong, explanation, source });

export const BANK: BankQuestion[] = [
  // ── Sciences · niveau 1 ──
  q("s101", "sciences", 1, "Combien de pattes a une araignée ?", "8", ["6", "10", "4"], "Les araignées ont 8 pattes. Les insectes, eux, en ont 6.", "Araneae"),
  q("s102", "sciences", 1, "Quel est le plus grand animal du monde ?", "La baleine bleue", ["L'éléphant", "La girafe", "Le requin blanc"], "La baleine bleue peut dépasser 25 mètres : c'est le plus grand animal ayant jamais vécu.", "Baleine bleue"),
  q("s103", "sciences", 1, "Que fabriquent les abeilles ?", "Du miel", ["De la soie", "Du lait", "Du sirop"], "Les abeilles transforment le nectar des fleurs en miel.", "Abeille"),
  q("s104", "sciences", 1, "Que devient l'eau quand elle gèle ?", "De la glace", ["De la vapeur", "Du sable", "De l'air"], "En dessous de 0 °C, l'eau devient solide : c'est la glace.", "Glace"),
  q("s105", "sciences", 1, "Sur quelle planète vivons-nous ?", "La Terre", ["Mars", "Vénus", "Jupiter"], "La Terre est la troisième planète en partant du Soleil.", "Terre"),
  q("s106", "sciences", 1, "Combien y a-t-il de saisons dans une année en France ?", "4", ["2", "3", "6"], "Printemps, été, automne et hiver.", "Saison"),
  // ── Sciences · niveau 2 ──
  q("s201", "sciences", 2, "Quelle planète est la plus proche du Soleil ?", "Mercure", ["Vénus", "Mars", "La Terre"], "Mercure est la plus petite planète et la plus proche du Soleil.", "Mercure (planète)"),
  q("s202", "sciences", 2, "Quel est le plus grand organe du corps humain ?", "La peau", ["Le foie", "Le cerveau", "Le cœur"], "La peau couvre tout le corps : près de 2 m² chez un adulte.", "Peau"),
  q("s203", "sciences", 2, "Quel gaz les plantes rejettent-elles grâce à la lumière ?", "L'oxygène", ["Le gaz carbonique", "L'hélium", "L'azote"], "Par la photosynthèse, les plantes absorbent du gaz carbonique et rejettent de l'oxygène.", "Photosynthèse"),
  q("s204", "sciences", 2, "La baleine est…", "Un mammifère", ["Un poisson", "Un reptile", "Un amphibien"], "La baleine respire de l'air et allaite ses petits : c'est un mammifère.", "Cetacea"),
  q("s205", "sciences", 2, "Combien de planètes compte le système solaire ?", "8", ["7", "9", "10"], "Depuis 2006, Pluton est classée planète naine : il reste 8 planètes.", "Système solaire"),
  q("s206", "sciences", 2, "Qu'est-ce qui fait tomber les objets vers le sol ?", "La gravité", ["Le vent", "Le magnétisme", "L'électricité"], "La Terre attire les objets vers elle : c'est la gravitation.", "Gravitation"),
  // ── Sciences · niveau 3 ──
  q("s301", "sciences", 3, "Combien d'os compte le squelette d'un adulte ?", "206", ["106", "256", "306"], "Un bébé en a davantage : certains os se soudent en grandissant.", "Squelette humain"),
  q("s302", "sciences", 3, "Quelle est la formule chimique de l'eau ?", "H₂O", ["CO₂", "O₂", "NaCl"], "Une molécule d'eau : deux atomes d'hydrogène et un atome d'oxygène.", "Eau"),
  q("s303", "sciences", 3, "Quelle est la plus grande planète du système solaire ?", "Jupiter", ["Saturne", "Neptune", "La Terre"], "Jupiter est une géante gazeuse : on pourrait y loger plus de 1 000 Terres.", "Jupiter (planète)"),
  q("s304", "sciences", 3, "À quelle température l'eau bout-elle au niveau de la mer ?", "100 °C", ["80 °C", "90 °C", "120 °C"], "En altitude, la pression est plus faible et l'eau bout à une température plus basse.", "Point d'ébullition"),
  q("s305", "sciences", 3, "Comment appelle-t-on le centre d'un atome ?", "Le noyau", ["L'électron", "La molécule", "La cellule"], "Le noyau contient les protons et les neutrons ; les électrons tournent autour.", "Noyau atomique"),
  q("s306", "sciences", 3, "Quel organe filtre le sang pour produire l'urine ?", "Les reins", ["Le foie", "Les poumons", "L'estomac"], "Les deux reins filtrent le sang et éliminent les déchets dans l'urine.", "Rein"),
  // ── Sciences · niveau 4 ──
  q("s401", "sciences", 4, "Combien de chromosomes contient une cellule humaine (hors cellules reproductrices) ?", "46", ["23", "48", "64"], "46 chromosomes, soit 23 paires.", "Caryotype"),
  q("s402", "sciences", 4, "Quelle est la vitesse de la lumière dans le vide, environ ?", "300 000 km/s", ["3 000 km/s", "30 000 km/s", "3 000 000 km/s"], "Exactement 299 792,458 km/s.", "Vitesse de la lumière"),
  q("s403", "sciences", 3, "Quel élément chimique a pour symbole Fe ?", "Le fer", ["Le fluor", "Le francium", "Le fermium"], "Fe vient du latin ferrum.", "Fer"),
  q("s404", "sciences", 3, "Qui a formulé la théorie de la relativité ?", "Albert Einstein", ["Isaac Newton", "Marie Curie", "Galilée"], "Relativité restreinte en 1905, relativité générale en 1915.", "Albert Einstein"),
  q("s405", "sciences", 4, "Quelle est l'unité de mesure d'une force ?", "Le newton", ["Le joule", "Le watt", "Le pascal"], "Le joule mesure l'énergie, le watt la puissance, le pascal la pression.", "Newton (unité)"),
  q("s406", "sciences", 4, "Quel gaz est le plus abondant dans l'air que nous respirons ?", "L'azote", ["L'oxygène", "Le gaz carbonique", "L'argon"], "L'air contient environ 78 % d'azote et 21 % d'oxygène.", "Atmosphère terrestre"),
  // ── Sciences · niveau 5 ──
  q("s501", "sciences", 5, "Combien de paires de bases compte environ le génome humain ?", "3 milliards", ["3 millions", "300 millions", "300 milliards"], "Environ 3,1 milliards de paires de bases.", "Génome humain"),
  q("s502", "sciences", 5, "Quelle particule a été découverte au CERN en 2012 ?", "Le boson de Higgs", ["Le neutrino", "Le quark top", "Le positron"], "Sa découverte a valu le prix Nobel de physique 2013 à Peter Higgs et François Englert.", "Boson de Higgs"),
  q("s503", "sciences", 5, "Quel est le numéro atomique du carbone ?", "6", ["8", "12", "14"], "Le carbone a 6 protons. 12 et 14 sont des nombres de masse (carbone 12, carbone 14).", "Carbone"),
  q("s504", "sciences", 5, "Qui a découvert la pénicilline en 1928 ?", "Alexander Fleming", ["Louis Pasteur", "Robert Koch", "Edward Jenner"], "Fleming a remarqué qu'une moisissure empêchait des bactéries de se développer.", "Alexander Fleming"),
  q("s505", "sciences", 5, "Quel est l'âge estimé de l'Univers ?", "13,8 milliards d'années", ["4,6 milliards d'années", "1 milliard d'années", "100 milliards d'années"], "4,6 milliards d'années, c'est l'âge du système solaire.", "Âge de l'Univers"),
  q("s506", "sciences", 5, "Dans E = mc², que représente c ?", "La vitesse de la lumière", ["La constante de Planck", "La charge de l'électron", "La constante gravitationnelle"], "L'énergie d'une masse au repos est égale à cette masse multipliée par la vitesse de la lumière au carré.", "Équivalence masse-énergie"),

  // ── Culture · niveau 1 ──
  q("c101", "culture", 1, "Dans quelle ville se trouve la tour Eiffel ?", "Paris", ["Lyon", "Marseille", "Londres"], "Elle a été construite pour l'Exposition universelle de 1889.", "Tour Eiffel"),
  q("c102", "culture", 1, "Combien de couleurs compte-t-on traditionnellement dans un arc-en-ciel ?", "7", ["3", "5", "10"], "Rouge, orange, jaune, vert, bleu, indigo, violet.", "Arc-en-ciel"),
  q("c103", "culture", 1, "Quel personnage possède une lampe magique avec un génie ?", "Aladdin", ["Pinocchio", "Peter Pan", "Robin des Bois"], "Le conte vient du recueil Les Mille et Une Nuits.", "Aladin ou la Lampe merveilleuse"),
  q("c104", "culture", 1, "Combien de joueurs une équipe de football a-t-elle sur le terrain ?", "11", ["9", "10", "12"], "10 joueurs de champ et 1 gardien de but.", "Football"),
  q("c105", "culture", 1, "Quel instrument a des touches noires et blanches ?", "Le piano", ["La guitare", "Le violon", "La flûte"], "Un piano classique a 88 touches.", "Piano"),
  q("c106", "culture", 1, "Quelles sont les couleurs du drapeau français ?", "Bleu, blanc, rouge", ["Vert, blanc, rouge", "Noir, rouge, jaune", "Bleu, jaune"], "On l'appelle le drapeau tricolore.", "Drapeau de la France"),
  // ── Culture · niveau 2 ──
  q("c201", "culture", 2, "Qui a peint la Joconde ?", "Léonard de Vinci", ["Pablo Picasso", "Vincent van Gogh", "Claude Monet"], "La Joconde est exposée au musée du Louvre, à Paris.", "La Joconde"),
  q("c202", "culture", 2, "Qui a écrit Le Petit Prince ?", "Antoine de Saint-Exupéry", ["Victor Hugo", "Jules Verne", "Jean de La Fontaine"], "Publié en 1943, c'est l'un des livres les plus traduits au monde.", "Le Petit Prince"),
  q("c203", "culture", 2, "Sur quel continent se trouvent les pyramides de Gizeh ?", "L'Afrique", ["L'Asie", "L'Europe", "L'Amérique"], "Elles se trouvent en Égypte, près du Caire.", "Pyramides de Gizeh"),
  q("c204", "culture", 2, "Tous les combien d'années ont lieu les Jeux olympiques d'été ?", "4 ans", ["2 ans", "3 ans", "5 ans"], "Les Jeux d'hiver ont aussi lieu tous les 4 ans, décalés de 2 ans.", "Jeux olympiques"),
  q("c205", "culture", 2, "Quel est le plus long fleuve de France ?", "La Loire", ["La Seine", "Le Rhône", "La Garonne"], "La Loire mesure environ 1 000 km.", "Loire"),
  q("c206", "culture", 2, "Qui a écrit la fable Le Corbeau et le Renard ?", "Jean de La Fontaine", ["Charles Perrault", "Molière", "Victor Hugo"], "Elle ouvre le premier recueil des Fables, publié en 1668.", "Le Corbeau et le Renard"),
  // ── Culture · niveau 3 ──
  q("c301", "culture", 3, "En quelle année a commencé la Révolution française ?", "1789", ["1689", "1815", "1848"], "Le 14 juillet 1789, les Parisiens prennent la Bastille.", "Révolution française"),
  q("c302", "culture", 3, "Qui a écrit Les Misérables ?", "Victor Hugo", ["Émile Zola", "Honoré de Balzac", "Alexandre Dumas"], "Le roman est publié en 1862.", "Les Misérables"),
  q("c303", "culture", 3, "Quel empereur a été exilé sur l'île de Sainte-Hélène ?", "Napoléon Ier", ["Louis XIV", "Charlemagne", "Napoléon III"], "Il y meurt en 1821.", "Napoléon Ier"),
  q("c304", "culture", 3, "Quelle civilisation a construit le Machu Picchu ?", "Les Incas", ["Les Aztèques", "Les Mayas", "Les Olmèques"], "Cette cité se trouve dans les Andes, au Pérou.", "Machu Picchu"),
  q("c305", "culture", 3, "Quel compositeur, devenu sourd, a composé la Neuvième Symphonie ?", "Ludwig van Beethoven", ["Wolfgang Amadeus Mozart", "Jean-Sébastien Bach", "Frédéric Chopin"], "Son « Hymne à la joie » est devenu l'hymne de l'Union européenne.", "Ludwig van Beethoven"),
  q("c306", "culture", 3, "En quelle année s'est terminée la Seconde Guerre mondiale ?", "1945", ["1918", "1939", "1950"], "Elle a duré de 1939 à 1945.", "Seconde Guerre mondiale"),
  // ── Culture · niveau 4 ──
  q("c401", "culture", 4, "Qui a peint Guernica ?", "Pablo Picasso", ["Salvador Dalí", "Joan Miró", "Francisco de Goya"], "Peint en 1937 après le bombardement de la ville basque de Guernica.", "Guernica (tableau)"),
  q("c402", "culture", 3, "En quelle année le mur de Berlin est-il tombé ?", "1989", ["1961", "1979", "1991"], "Il avait été construit en 1961.", "Mur de Berlin"),
  q("c403", "culture", 4, "Quel philosophe grec a été le précepteur d'Alexandre le Grand ?", "Aristote", ["Platon", "Socrate", "Épicure"], "Aristote était lui-même l'élève de Platon.", "Aristote"),
  q("c404", "culture", 4, "Qui a écrit Le Rouge et le Noir ?", "Stendhal", ["Gustave Flaubert", "Honoré de Balzac", "Guy de Maupassant"], "Le roman est publié en 1830.", "Le Rouge et le Noir"),
  q("c405", "culture", 3, "Quelle ville était la capitale de l'Empire byzantin ?", "Constantinople", ["Rome", "Athènes", "Alexandrie"], "Elle s'appelle aujourd'hui Istanbul.", "Constantinople"),
  q("c406", "culture", 4, "Quel traité a créé la Communauté économique européenne en 1957 ?", "Le traité de Rome", ["Le traité de Maastricht", "Le traité de Versailles", "Le traité de Lisbonne"], "Maastricht (1992) a créé l'Union européenne.", "Traité de Rome"),
  // ── Culture · niveau 5 ──
  q("c501", "culture", 5, "Quel écrivain a reçu le prix Nobel de littérature en 1957 ?", "Albert Camus", ["Jean-Paul Sartre", "André Gide", "François Mauriac"], "Il avait alors 44 ans.", "Albert Camus"),
  q("c502", "culture", 5, "Quel tableau de Monet a donné son nom à l'impressionnisme ?", "Impression, soleil levant", ["Les Nymphéas", "La Gare Saint-Lazare", "Les Coquelicots"], "Un critique a utilisé ce titre pour se moquer du groupe en 1874.", "Impression, soleil levant"),
  q("c503", "culture", 5, "En quelle année a été signé l'édit de Nantes ?", "1598", ["1515", "1610", "1685"], "Signé par Henri IV, il a été révoqué par Louis XIV en 1685.", "Édit de Nantes"),
  q("c504", "culture", 5, "Quel mathématicien grec est l'auteur des Éléments ?", "Euclide", ["Pythagore", "Archimède", "Thalès"], "Ce traité de géométrie a été enseigné pendant plus de 2 000 ans.", "Éléments d'Euclide"),
  q("c505", "culture", 5, "Sous quelle dynastie la Cité interdite de Pékin a-t-elle été construite ?", "Les Ming", ["Les Han", "Les Tang", "Les Qing"], "Elle a été construite entre 1406 et 1420.", "Cité interdite"),
  q("c506", "culture", 5, "Qui a écrit De l'esprit des lois (1748) ?", "Montesquieu", ["Voltaire", "Jean-Jacques Rousseau", "Denis Diderot"], "Il y défend la séparation des pouvoirs.", "De l'esprit des lois"),
  // ── Questions plus exigeantes (ajoutées pour relever le niveau 4-5) ──
  q("s407", "sciences", 4, "Combien de temps met la lumière du Soleil pour atteindre la Terre ?", "Environ 8 minutes", ["Environ 8 secondes", "Environ 8 heures", "Environ 1 seconde"], "La Terre est à environ 150 millions de km du Soleil : à 300 000 km/s, il faut environ 8 minutes 20 secondes.", "Unité astronomique"),
  q("s408", "sciences", 4, "Combien d'os compte le squelette d'un adulte ?", "206", ["156", "256", "306"], "Un nouveau-né en a davantage (environ 300) : certains se soudent pendant la croissance.", "Squelette humain"),
  q("s409", "sciences", 4, "Quelle est la température du zéro absolu ?", "−273,15 °C", ["−100 °C", "−459,67 °C", "0 °C"], "0 kelvin = −273,15 °C : c'est la température la plus basse possible. (−459,67 est sa valeur en degrés Fahrenheit.)", "Zéro absolu"),
  q("s410", "sciences", 4, "Qui a publié en 1869 la première classification périodique des éléments ?", "Dmitri Mendeleïev", ["Antoine Lavoisier", "John Dalton", "Niels Bohr"], "Mendeleïev a même laissé des cases vides pour des éléments encore inconnus, découverts ensuite.", "Dmitri Mendeleïev"),
  q("s507", "sciences", 5, "Dans l'ARN, quelle base remplace la thymine de l'ADN ?", "L'uracile", ["La cytosine", "L'adénine", "La guanine"], "L'ADN utilise A, T, G, C ; l'ARN utilise A, U, G, C.", "Uracile"),
  q("s508", "sciences", 5, "Quelle est la charge électrique d'un électron ?", "−1,6 × 10⁻¹⁹ C", ["+1,6 × 10⁻¹⁹ C", "−9,1 × 10⁻³¹ C", "−6,02 × 10²³ C"], "C'est la charge élémentaire, négative. 9,1 × 10⁻³¹ kg est la masse de l'électron.", "Charge élémentaire"),
  q("s509", "sciences", 5, "Quelle planète met plus de temps à tourner sur elle-même qu'à faire le tour du Soleil ?", "Vénus", ["Mercure", "Mars", "Neptune"], "Vénus tourne sur elle-même en environ 243 jours terrestres, et autour du Soleil en environ 225 jours.", "Vénus (planète)"),
  q("s510", "sciences", 5, "Quel est l'élément chimique le plus abondant dans l'Univers ?", "L'hydrogène", ["L'hélium", "L'oxygène", "Le carbone"], "Environ trois quarts de la masse de la matière ordinaire est de l'hydrogène, l'essentiel du reste étant de l'hélium.", "Hydrogène"),
  q("c407", "culture", 4, "Quelle civilisation a construit le Machu Picchu ?", "Les Incas", ["Les Aztèques", "Les Mayas", "Les Olmèques"], "Cette cité a été bâtie au XVᵉ siècle dans les Andes, au Pérou.", "Machu Picchu"),
  q("c408", "culture", 4, "Qui a composé Les Quatre Saisons ?", "Antonio Vivaldi", ["Jean-Sébastien Bach", "Wolfgang Amadeus Mozart", "Georg Friedrich Haendel"], "Quatre concertos pour violon publiés en 1725.", "Les Quatre Saisons"),
  q("c409", "culture", 4, "Quel souverain de l'empire du Mali est resté célèbre pour son pèlerinage à La Mecque en 1324 ?", "Mansa Moussa", ["Soundiata Keïta", "Sonni Ali Ber", "Askia Mohammed"], "Il aurait distribué tant d'or au Caire que le cours du métal y aurait baissé pendant des années.", "Mansa Moussa"),
  q("c410", "culture", 4, "Qui a écrit Cent ans de solitude ?", "Gabriel García Márquez", ["Jorge Luis Borges", "Pablo Neruda", "Mario Vargas Llosa"], "Roman publié en 1967 ; l'auteur colombien a reçu le prix Nobel de littérature en 1982.", "Cent ans de solitude"),
  q("c507", "culture", 5, "Quel traité de 1494 partage les terres nouvellement découvertes entre l'Espagne et le Portugal ?", "Le traité de Tordesillas", ["Le traité d'Utrecht", "Le traité de Westphalie", "Le traité de Saragosse"], "Une ligne nord-sud fixée dans l'Atlantique : c'est pourquoi le Brésil est lusophone.", "Traité de Tordesillas"),
  q("c508", "culture", 5, "Quel savant persan est l'auteur du Canon de la médecine ?", "Avicenne (Ibn Sina)", ["Averroès (Ibn Rochd)", "Al-Khwarizmi", "Razi"], "Ce traité a servi d'ouvrage de référence dans les universités d'Europe jusqu'au XVIIᵉ siècle.", "Avicenne"),
  q("c509", "culture", 5, "Dans quelle ville se trouve l'université Al Quaraouiyine, fondée en 859 ?", "Fès", ["Le Caire", "Kairouan", "Bagdad"], "Fondée par Fatima al-Fihriya, elle est souvent citée comme la plus ancienne université encore en activité.", "Université Al Quaraouiyine"),
  q("c510", "culture", 5, "Qui a réalisé le film Les Sept Samouraïs (1954) ?", "Akira Kurosawa", ["Yasujirō Ozu", "Kenji Mizoguchi", "Hayao Miyazaki"], "Ce film japonais a inspiré de nombreux westerns, dont Les Sept Mercenaires.", "Les Sept Samouraïs"),
  q("c511", "culture", 5, "Quel architecte a conçu la pyramide du Louvre ?", "Ieoh Ming Pei", ["Jean Nouvel", "Le Corbusier", "Renzo Piano"], "Inaugurée en 1989, elle sert d'entrée principale au musée.", "Pyramide du Louvre"),
];

export const wikiUrl = (title: string) => "https://fr.wikipedia.org/wiki/" + encodeURIComponent(title.replace(/ /g, "_"));
