// Questions de politique et d'institutions (catégorie « Politique » du jeu).
// Règle : faits stables et vérifiables, chacun avec l'article Wikipédia qui le source.
// Statut : rédigées avec l'aide d'une IA ; à relire par un humain avant un lancement public.
import type { BankQuestion } from "./bank";

const q = (id: string, level: number, prompt: string, answer: string, wrong: [string, string, string], explanation: string, source: string): BankQuestion => ({
  id,
  category: "politics",
  level,
  prompt,
  answer,
  wrong,
  explanation,
  source,
});

export const POLITICS_BANK: BankQuestion[] = [
  // ── Niveau 1 ──
  q("p101", 1, "En France, qui est élu directement par les citoyens pour 5 ans ?", "Le président de la République", ["Le Premier ministre", "Le maire de Paris", "Le roi"], "Le président est élu au suffrage universel direct ; le Premier ministre, lui, est nommé par le président.", "Président de la République française"),
  q("p102", 1, "Dans quelle ville se trouve le siège de l'ONU ?", "New York", ["Paris", "Genève", "Londres"], "Le siège de l'Organisation des Nations unies est à New York, aux États-Unis.", "Siège des Nations unies"),
  q("p103", 1, "Combien d'étoiles y a-t-il sur le drapeau européen ?", "12", ["27", "15", "10"], "Les 12 étoiles symbolisent l'unité et la perfection : leur nombre ne dépend pas du nombre de pays.", "Drapeau européen"),
  q("p104", 1, "Comment s'appelle le texte qui fixe les règles les plus importantes d'un pays ?", "La Constitution", ["Le Code de la route", "Le budget", "Le règlement intérieur"], "La Constitution organise les pouvoirs et garantit les droits fondamentaux.", "Constitution"),
  q("p105", 1, "À quoi sert une élection ?", "À choisir des représentants par un vote", ["À écrire une nouvelle loi seul", "À nommer un roi", "À fêter la fin de l'année"], "Lors d'une élection, les citoyens votent pour désigner ceux qui les représentent.", "Élection"),
  // ── Niveau 2 ──
  q("p201", 2, "Dans quelle ville siège la Commission européenne ?", "Bruxelles", ["Luxembourg", "Paris", "Berlin"], "La Commission européenne, qui propose les lois de l'Union, siège à Bruxelles.", "Commission européenne"),
  q("p202", 2, "Où se trouve le siège de l'OTAN ?", "Bruxelles", ["Washington", "Paris", "Londres"], "L'Organisation du traité de l'Atlantique nord a son siège à Bruxelles, en Belgique.", "Organisation du traité de l'Atlantique nord"),
  q("p203", 2, "Combien de pays sont membres de l'ONU ?", "193", ["150", "175", "206"], "Le Soudan du Sud, en 2011, est le dernier pays devenu membre.", "Organisation des Nations unies"),
  q("p204", 2, "Quelles sont les deux chambres du Parlement français ?", "L'Assemblée nationale et le Sénat", ["Le Sénat et le Conseil d'État", "L'Assemblée nationale et le Conseil constitutionnel", "La Chambre des communes et la Chambre des lords"], "Les lois sont votées par l'Assemblée nationale et le Sénat.", "Parlement français"),
  q("p205", 2, "Combien de membres permanents compte le Conseil de sécurité de l'ONU ?", "5", ["3", "10", "15"], "Chine, États-Unis, France, Royaume-Uni et Russie ; 10 autres membres sont élus pour 2 ans.", "Conseil de sécurité des Nations unies"),
  q("p206", 2, "Comment s'appelle le Parlement des États-Unis ?", "Le Congrès", ["La Douma", "Le Bundestag", "La Knesset"], "Le Congrès comprend la Chambre des représentants et le Sénat.", "Congrès des États-Unis"),
  q("p207", 2, "Comment appelle-t-on un vote où les citoyens décident directement d'une question ?", "Un référendum", ["Une motion de censure", "Un décret", "Un remaniement"], "Lors d'un référendum, ce sont les électeurs eux-mêmes qui répondent oui ou non.", "Référendum"),
  // ── Niveau 3 ──
  q("p301", 3, "Comment s'appelle l'espace maritime, jusqu'à 200 milles marins des côtes, où un État exploite seul les ressources ?", "La zone économique exclusive", ["Les eaux territoriales", "La haute mer", "La zone contiguë"], "Dans sa ZEE, un État a des droits exclusifs sur la pêche, le pétrole ou le gaz ; les navires des autres pays peuvent y circuler.", "Zone économique exclusive"),
  q("p302", 3, "Comment l'Espagne vote-t-elle ses lois ?", "Par les Cortes Generales : Congrès des députés et Sénat", ["Par référendum uniquement", "Par décret du roi", "Par le Bundestag"], "L'Espagne est une monarchie parlementaire : le Parlement, les Cortes Generales, compte deux chambres.", "Cortes Generales"),
  q("p303", 3, "Dans quelle ville le Parlement européen a-t-il son siège officiel ?", "Strasbourg", ["Bruxelles", "Genève", "Francfort"], "Le siège officiel est à Strasbourg, où ont lieu les sessions plénières ; le Parlement travaille aussi à Bruxelles et son secrétariat est à Luxembourg.", "Parlement européen"),
  q("p304", 3, "Où siège la Cour internationale de justice ?", "La Haye", ["Genève", "New York", "Strasbourg"], "La Cour internationale de justice, principal tribunal de l'ONU, siège au palais de la Paix à La Haye (Pays-Bas).", "Cour internationale de justice"),
  q("p305", 3, "Comment appelle-t-on le principe qui répartit les pouvoirs législatif, exécutif et judiciaire entre des institutions différentes ?", "La séparation des pouvoirs", ["Le fédéralisme", "La laïcité", "La centralisation"], "Théorisée notamment par Montesquieu, elle évite qu'une seule personne détienne tous les pouvoirs.", "Séparation des pouvoirs"),
  q("p306", 3, "Comment s'appelle le Parlement du Japon ?", "La Diète", ["La Knesset", "Le Majlis", "La Douma"], "La Diète nationale compte deux chambres : la Chambre des représentants et la Chambre des conseillers.", "Diète du Japon"),
  q("p307", 3, "Qui élit formellement le président des États-Unis ?", "Le collège électoral", ["Le Congrès", "La Cour suprême", "Le Sénat"], "Les citoyens votent dans chaque État pour des grands électeurs, qui élisent ensuite le président.", "Collège électoral des États-Unis"),
  q("p308", 3, "Quelles sont les deux chambres du Parlement du Royaume-Uni ?", "La Chambre des communes et la Chambre des lords", ["Le Sénat et l'Assemblée", "Le Congrès et le Sénat", "La Douma et le Conseil de la Fédération"], "Les membres de la Chambre des communes sont élus ; ceux de la Chambre des lords ne le sont pas.", "Parlement du Royaume-Uni"),
  // ── Niveau 4 ──
  q("p401", 4, "Où se trouve le siège de l'Union africaine ?", "Addis-Abeba", ["Nairobi", "Le Caire", "Dakar"], "L'Union africaine, qui regroupe les pays du continent, siège à Addis-Abeba, en Éthiopie.", "Union africaine"),
  q("p402", 4, "Dans quelle ville siège la Banque centrale européenne ?", "Francfort", ["Bruxelles", "Paris", "Luxembourg"], "La BCE, qui gère l'euro, siège à Francfort-sur-le-Main, en Allemagne.", "Banque centrale européenne"),
  q("p403", 4, "Que signifie « bicaméral » pour un parlement ?", "Il compte deux chambres", ["Il est élu tous les deux ans", "Il a deux présidents", "Il siège dans deux villes"], "Un parlement bicaméral a deux assemblées ; un parlement monocaméral n'en a qu'une.", "Bicamérisme"),
  q("p404", 4, "Comment s'appellent les deux chambres du Parlement de l'Inde ?", "Lok Sabha et Rajya Sabha", ["Douma et Conseil de la Fédération", "Bundestag et Bundesrat", "Dáil et Seanad"], "La Lok Sabha (chambre du peuple) est élue directement ; la Rajya Sabha représente les États.", "Parlement de l'Inde"),
  q("p405", 4, "Lequel de ces pays n'est PAS membre permanent du Conseil de sécurité ?", "L'Allemagne", ["La Chine", "La Russie", "Le Royaume-Uni"], "Les cinq membres permanents sont la Chine, les États-Unis, la France, le Royaume-Uni et la Russie.", "Conseil de sécurité des Nations unies"),
  q("p406", 4, "Que permet le droit de veto au Conseil de sécurité ?", "À un membre permanent de bloquer une résolution", ["À tout pays de quitter l'ONU", "Au secrétaire général de dissoudre le Conseil", "À un pays d'élire le président de l'ONU"], "Un seul vote négatif d'un membre permanent suffit à empêcher l'adoption d'une résolution de fond.", "Droit de veto au Conseil de sécurité des Nations unies"),
  q("p407", 4, "Comment s'appelle le Parlement d'Israël ?", "La Knesset", ["La Diète", "Le Majlis", "Le Storting"], "La Knesset compte une seule chambre de 120 députés.", "Knesset"),
  q("p408", 4, "Dans quelle ville se trouve le siège de l'OPEP ?", "Vienne", ["Riyad", "Genève", "Doha"], "L'Organisation des pays exportateurs de pétrole a son siège à Vienne, en Autriche.", "Organisation des pays exportateurs de pétrole"),
  // ── Niveau 5 ──
  q("p501", 5, "Quel traité international définit la zone économique exclusive ?", "La Convention des Nations unies sur le droit de la mer", ["Le traité de Rome", "La Charte des Nations unies", "Les Conventions de Genève"], "Signée en 1982 à Montego Bay, elle fixe les eaux territoriales, la ZEE et le plateau continental.", "Convention des Nations unies sur le droit de la mer"),
  q("p502", 5, "Jusqu'à combien de milles marins des côtes s'étendent les eaux territoriales ?", "12 milles marins", ["24 milles marins", "50 milles marins", "200 milles marins"], "Les eaux territoriales vont jusqu'à 12 milles ; la zone économique exclusive, jusqu'à 200 milles.", "Mer territoriale"),
  q("p503", 5, "Dans quelle ville se trouve le secrétariat de l'ASEAN ?", "Jakarta", ["Singapour", "Bangkok", "Manille"], "L'Association des nations de l'Asie du Sud-Est a son secrétariat à Jakarta, en Indonésie.", "Association des nations de l'Asie du Sud-Est"),
  q("p504", 5, "Laquelle de ces organisations a son siège à Genève ?", "L'Organisation mondiale de la santé", ["Le Fonds monétaire international", "L'OTAN", "L'UNESCO"], "L'OMS siège à Genève ; le FMI est à Washington, l'OTAN à Bruxelles et l'UNESCO à Paris.", "Organisation mondiale de la santé"),
  q("p505", 5, "Quelles sont les deux chambres du Parlement du Maroc ?", "La Chambre des représentants et la Chambre des conseillers", ["L'Assemblée nationale et le Sénat", "Le Majlis et le Conseil des gardiens", "Le Congrès et le Sénat"], "Les membres de la Chambre des représentants sont élus au suffrage direct, ceux de la Chambre des conseillers au suffrage indirect.", "Parlement du Maroc"),
];
