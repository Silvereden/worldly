# WORLDLY — Document de conception (v3)

> **The World, Within Your Reach.** Understand the world. Discover more. Never stop learning.
>
> Version 3 du 30 novembre 2026. Elle remplace la v2, qui faisait du jeu en famille le cœur du produit. La référence est désormais le **cahier des charges général** fourni par le porteur du projet. Ce document le traduit en décisions de conception ; les détails viendront dans les documents de chaque phase.
>
> Documents liés : [AUDIT-PHASE-1.md](AUDIT-PHASE-1.md) (état du code) · `SOURCES.md` (phase 2, à venir) · `UX.md` (phase 3, à venir) · `ARCHITECTURE.md` (phase 4, à venir).

---

## 0. Où en est le projet

| Phase | Contenu | Statut |
|---|---|---|
| 1. Audit | Audit du dépôt, correction de ce document | ✅ Fait (30/11/2026) |
| 2. Audit des sources | Médias, API, RSS, institutions, réseaux sociaux, licences, coûts, vérifié ou hypothèse | ✅ Fait (30/11/2026) : [SOURCES.md](SOURCES.md) |
| 3. Conception UX/UI | Maquettes et parcours des 4 onglets, mobile d'abord | ✅ Fait (30/11/2026) : [UX.md](UX.md), [maquettes](maquettes/index.html) |
| 4. Architecture | Schéma de base, API, collecte, vérification, recommandation, comptes, langues | ✅ Fait (30/11/2026) : [ARCHITECTURE.md](ARCHITECTURE.md), [schéma SQL](../supabase/migrations/0001_init.sql) |
| 5. MVP | Accueil, actualités, sources, double vérification, carte, pays, dirigeants, niveaux, Le savais-tu, jeu, espace perso | 🟡 En cours. **Fait (30/11/2026) :** structure à 4 onglets, Aujourd'hui (Le savais-tu, Ce jour-là, pays du jour), fiches pays, dirigeants, jeu déplacé, Moi (favoris, thème, sources), hors ligne. **Fait aussi :** projet Supabase branché (schéma + 3 migrations), registre de 50 sources, collecte RSS (2 097 articles au premier passage). **Reste :** regroupement par événement, espace de vérification, publication des actualités, carte, niveaux, comptes. |
| 6. IA | Le Professeur de Worldly, boutons « Approfondir » | À faire |
| 7. Extensions | Vu d'ailleurs, cercle politique, Spotify, réseaux sociaux, tendances, premium | À faire |
| 8. Tests et déploiement | Fonctionnel, sources, traductions, sécurité, performance, iPhone, Android | À faire (le jeu a été testé sur ordinateur uniquement) |

---

## 1. Vision

Worldly est une **plateforme internationale de culture générale, d'information et d'apprentissage**. Elle réunit cinq univers :

1. **Un média international** : les événements importants du monde, vérifiés et expliqués.
2. **Une encyclopédie interactive** : pays, cultures, personnalités, civilisations.
3. **Un outil pédagogique** : chaque sujet expliqué à plusieurs niveaux.
4. **Une plateforme de découverte** culturelle et scientifique.
5. **Un espace de jeu éducatif**, secondaire.

Ce n'est **pas** un agrégateur d'actualités, un réseau social ni une app de quiz.

**Philosophie :** comprendre avant de juger, apprendre avant de conclure, rester curieux toute sa vie. L'app n'explique pas seulement *ce qui se passe* : elle explique *pourquoi*, *comment cela s'inscrit dans l'histoire* et *quelles conséquences* cela peut avoir, en montrant plusieurs perspectives sans sacrifier la rigueur.

### Principes non négociables

| Principe | Ce que cela implique concrètement |
|---|---|
| **Fiabilité d'abord** | Aucune information présentée comme vérifiée sans vérification croisée par des sources réellement indépendantes (§5). |
| **International dès la conception** | Les 13 régions (§4) sont représentées équitablement, avec des sources locales et pas seulement occidentales. La couverture est mesurée, pas supposée. |
| **Pas de fausse fonctionnalité** | Rien n'est affiché qui ne fonctionne pas réellement. Aucune fausse actualité de démonstration. |
| **Transparence** | Sources, dates, statut de vérification et corrections visibles sur chaque contenu. |
| **Pluralité** | Les recommandations élargissent les horizons au lieu d'enfermer dans une seule perspective. |
| **Accessibilité** | Du primaire au niveau expert. Le niveau indique une difficulté, il ne juge pas l'intelligence. |
| **Indépendance éditoriale** | L'accès aux informations essentielles reste gratuit. Le modèle économique ne doit pas influencer les contenus. |

---

## 2. Public cible

Enfants du primaire, collégiens, lycéens, étudiants, jeunes professionnels, adultes, et toute personne qui veut enrichir sa culture générale. L'app doit rester compréhensible pour un débutant **sans devenir superficielle** pour un connaisseur.

**Conséquence pour la protection des mineurs :** un même contenu d'actualité peut être violent ou sensible (guerres, attentats, crimes). Il faut :
- un **mode Jeune** (moins de 15 ans) activé par un parent, qui filtre ou reformule les sujets sensibles ;
- une **classification de sensibilité** sur chaque contenu ;
- un **consentement parental** pour les comptes de moins de 15 ans (RGPD article 8 et loi Informatique et Libertés en France).

---

## 3. Structure : quatre onglets

```
┌──────────────┬──────────────┬──────────────┬──────────────┐
│ Aujourd'hui  │  Explorer    │   Jouer      │     Moi      │
│ (accueil,    │ (encyclopédie│ (bonus :     │ (profil,     │
│  cœur)       │  interactive)│  jeu famille)│  progression)│
└──────────────┴──────────────┴──────────────┴──────────────┘
```

Chaque contenu a sa propre adresse (`/actu/…`, `/pays/…`, `/dirigeant/…`), pour qu'on puisse le partager et revenir en arrière. Ce n'est pas le cas du jeu actuel (voir l'audit).

### 3.1 Onglet Aujourd'hui (accueil)

| Section | Contenu | Version |
|---|---|---|
| **A. Grandes actualités internationales** | 10 domaines : politique internationale, géopolitique, économie et finance, conflits et diplomatie, environnement et climat, sciences et médecine, technologie et IA, société et éducation, culture et arts, sport. Sélection par **importance réelle** (§3.1.1), pas par popularité. | MVP |
| **B. Le monde aujourd'hui** | Carte interactive de tous les continents. On touche une région ou un pays pour voir ses actualités récentes et le contexte historique utile. | MVP (carte + actualités par pays) |
| **C. Le savais-tu ?** | Une découverte par jour, dans des domaines variés (histoire, géographie, sciences, psychologie, économie, philosophie, politique, civilisations, nature, technologie, arts, littérature). | MVP |
| **D. Ce jour-là dans l'histoire** | Événements liés à la date du jour, **de toutes les régions du monde** (rééquilibrage nécessaire : les sources disponibles sont souvent euro-centrées). | MVP |
| **E. Tendances mondiales** | Tendances culturelles, innovations, sport, musique, débats de société, technologies. On distingue ce qui est **réellement mondial** de ce qui ne concerne qu'un pays. | Phase 7 |

**Fiche actualité (format obligatoire) :**
1. Titre clair.
2. Résumé accessible.
3. Date et lieu de l'événement.
4. Acteurs concernés.
5. Contexte nécessaire pour comprendre.
6. Conséquences possibles (marquées comme analyses ou incertitudes).
7. Sources utilisées, avec liens vers les originaux.
8. Statut de vérification et date de dernière vérification (§5).
9. Bouton **Approfondir** (§8).

#### 3.1.1 Critères de sélection des actualités

Le cahier des charges demande une sélection selon l'importance réelle. Critères proposés, combinés en un score que l'équipe éditoriale peut corriger :
- **Ampleur** : nombre de personnes concernées, gravité.
- **Portée internationale** : couverture par des sources indépendantes de **plusieurs régions**, pas seulement le volume d'articles.
- **Durée** : effet structurel (traité, élection, découverte) plutôt que fait divers.
- **Équilibre régional** : quota minimal par région sur une semaine glissante, pour éviter qu'une région ne disparaisse du fil.
- **Exclusions** : rumeurs non confirmées en tête de fil, sujets purement viraux.

### 3.2 Onglet Explorer (encyclopédie)

| Section | Contenu | Version |
|---|---|---|
| **A. Pays du monde** | Fiche par pays : drapeau, carte, capitale, population, langues, monnaie, régime politique, dirigeants actuels, économie et PIB, histoire, culture, géographie, relations internationales, enjeux actuels, faits intéressants. **Chaque donnée est datée et sourcée.** | MVP |
| **B. Dirigeants du monde** | Présidents, Premiers ministres, monarques, chefs de gouvernement, dirigeants d'organisations internationales. Fiche : nom, photo (licence affichée), fonction, date de prise de fonction, parcours, formation, carrière, orientation documentée, décisions, réalisations, controverses documentées, relations diplomatiques. Actualisation régulière. | MVP (données de base) → enrichi ensuite |
| **C. Cercle politique interactif** | Spectre de l'extrême gauche à l'extrême droite, **plus** plusieurs dimensions : économie, libertés individuelles, conservatisme ou progressisme social, autorité ou libertés politiques, nationalisme ou internationalisme, organisation institutionnelle. Idéologies, partis, mouvements et systèmes de différents pays, dans leur contexte historique. N'en favorise aucun. | Phase 7 |
| **D. Histoire et civilisations** | Civilisations, empires, guerres, révolutions, colonisation et décolonisation, grandes découvertes, personnalités, sociétés, histoire des religions et philosophies (informative et respectueuse). Frises chronologiques et cartes historiques interactives. | Après le MVP (une première frise dans le MVP si les données sont prêtes) |
| **E. Sciences et connaissances** | Physique, chimie, biologie, mathématiques, médecine, astronomie, IA, informatique, psychologie, neurosciences, environnement. Adapté au niveau, avec références sérieuses. | Après le MVP |

**Règle de neutralité pour le cercle politique :** le cahier des charges interdit de favoriser une orientation. Les positions des partis ne seront donc pas fixées par Worldly, mais **reprises de jeux de données académiques cités et datés** (pistes à vérifier en phase 2 : Chapel Hill Expert Survey, Manifesto Project, V-Party). Là où ces données n'existent pas, on présente les idéologies sans placer les partis.

### 3.3 Onglet Jouer (secondaire)

Le jeu en famille existant est **conservé tel quel** : profils, capitales et drapeaux, maths, sciences et culture, progression par domaine, niveaux adaptatifs, badges, points, trésor familial, récompenses des parents, lecture vocale, hors ligne. Détails techniques : [AUDIT-PHASE-1.md](AUDIT-PHASE-1.md).

Extensions progressives : quiz quotidien, défis internationaux, jeux géographiques (carte), questions historiques, défis entre membres, reconnaissance de personnalités, quiz liés aux actualités vérifiées. Le jeu encourage la curiosité **sans devenir le cœur de l'app**.

### 3.4 Onglet Moi

Profil, langue, niveau d'apprentissage, centres d'intérêt, préférences d'actualité, progression, historique, favoris, quiz réalisés, comptes connectés (Spotify plus tard), confidentialité (export et suppression des données).

**Recommandations :** fondées sur les centres d'intérêt, mais avec une part fixe de **découvertes hors des habitudes** (autre région, autre domaine), pour ne pas enfermer l'utilisateur dans une seule vision du monde.

---

## 4. Couverture internationale authentique

Exigence fondamentale. Worldly ne doit pas être une application occidentale qui parle de temps en temps du reste du monde.

**13 régions de référence :** Afrique du Nord · Afrique subsaharienne · Europe occidentale · Europe orientale · Amérique du Nord · Amérique centrale (et Caraïbes) · Amérique du Sud · Moyen-Orient · Asie de l'Est · Asie du Sud · Asie du Sud-Est · Asie centrale · Océanie.

**Mesures concrètes :**
1. Chaque pays est rattaché à une région. Chaque actualité est rattachée aux pays concernés.
2. **Tableau de bord interne d'équilibre** : nombre de sujets publiés par région sur 7 et 30 jours, et part de sources locales par région.
3. **Sources locales par région**, y compris dans d'autres langues que l'anglais et le français (traduites, avec la langue d'origine affichée).
4. La liste de médias du cahier des charges est un **point de départ**. Chaque source est évaluée individuellement en phase 2 (fiabilité, transparence, méthodologie, historique éditorial, propriété). Être connu ne suffit pas.
5. « Ce jour-là » et « Le savais-tu ? » sont aussi rééquilibrés par région.

---

## 5. Double vérification (obligatoire)

### 5.1 Processus

```
Collecte ──► Regroupement ──► Analyse          ──► Vérification ──► Relecture humaine ──► Publication
(sources)    (même événement)  d'indépendance       croisée          (sujets sensibles)    (avec statut)
                               (qui reprend qui ?)
```

1. **Identifier la source originale** de chaque information.
2. **Analyser l'indépendance** : cinq médias qui reprennent la même dépêche Reuters, AP ou AFP ne comptent que pour **une** origine. Le système regroupe les articles par origine (mention de l'agence, texte quasi identique, même citation).
3. **Trouver au moins une deuxième origine indépendante et fiable.**
4. **Comparer** dates, chiffres, lieux et déclarations. Les contradictions sont relevées et affichées.
5. **Privilégier les sources primaires** quand elles existent (documents officiels, rapports d'institutions, études, statistiques, décisions de justice, déclarations originales), tout en les confrontant à une source indépendante.
6. **Enregistrer toutes les références.**
7. **Relecture humaine obligatoire** pour les sujets sensibles, controversés ou à fort impact (conflits, élections, santé publique, accusations contre des personnes).

**L'IA peut aider** (regrouper, comparer, signaler des contradictions), mais **n'est jamais une preuve indépendante.**

### 5.2 Statuts affichés

| Statut | Condition | Affichage |
|---|---|---|
| ✅ **Vérifié** | ≥ 2 origines indépendantes et fiables concordantes, ou source primaire + 1 source indépendante | Présenté comme un fait |
| 🟡 **Partiellement vérifié** | Le fait principal est confirmé, certains détails (chiffres, bilan) ne le sont pas | Détails non confirmés signalés |
| 🟠 **Non confirmé** | Une seule origine, ou des sources qui se contredisent | Jamais en titre affirmatif. Ce qui reste incertain est expliqué. |
| 🔁 **Corrigé** | Une erreur a été rectifiée | Historique des corrections visible |
| ⛔ **Retiré** | Information démentie | Raison du retrait affichée |

### 5.3 Traçabilité (pour chaque information)

Titre · date de publication · **date de dernière vérification** · sources et liens originaux · origines indépendantes retenues · corrections · statut · région et pays concernés · relecteur humain le cas échéant.

### 5.4 Point d'attention

Une vérification de ce niveau à grande échelle **demande une équipe éditoriale humaine**. Pour le MVP, il faut donc **limiter le volume** (par exemple 5 à 15 sujets vérifiés par jour) plutôt que de publier beaucoup de sujets mal vérifiés. Le nombre exact dépendra des sources accessibles (phase 2) et du temps humain disponible.

---

## 6. Fonctionnalité signature : Vu d'ailleurs (phase 7)

Montrer comment un même événement est **couvert et perçu** dans différentes parties du monde : médias du pays concerné, Europe, Chine, Afrique, Amérique latine, etc., avec les conséquences possibles pour le reste du monde.

**Règles :**
- Ne **jamais** attribuer une opinion à toute une population ou à tout un continent.
- Distinguer les **gouvernements** (déclarations officielles), les **médias** (et leur propriété : public, privé, contrôlé par l'État), les **experts** et les **populations** (seulement via des sondages sourcés).
- Expliquer les **intérêts géopolitiques et contextes historiques** qui éclairent ces différences.
- Fonctionne pour tous les continents, pas seulement pour les événements occidentaux.

---

## 7. Apprentissage adaptatif

**Six niveaux :** 1 Primaire · 2 Collège · 3 Lycée · 4 Bac +1 à +3 · 5 Bac +4 à +5 · 6 Expert.

- Chaque contenu explicatif (actualité, concept, fiche) peut être lu à chacun des niveaux. Exemple de référence : l'inflation, du « pourquoi les prix montent » au « mécanismes de transmission monétaire ».
- On peut **changer de niveau à tout moment** et demander : plus simple, plus approfondi, exemples concrets, comparaisons, définitions, références complémentaires.
- **Évaluations facultatives** pour ajuster le niveau par domaine, en réutilisant la logique d'ajustement du jeu (`src/lib/skills.ts`).
- Le niveau indique une difficulté, il ne mesure pas l'intelligence. La formulation de l'interface doit le refléter.

**Production des versions par niveau :** elles sont générées par l'IA **à partir du contenu vérifié uniquement** (jamais de fait nouveau ajouté), mises en cache par (contenu, niveau), et relues pour les sujets sensibles. Un contenu dont aucune version n'est encore prête affiche le texte de référence, sans bouton factice.

---

## 8. Le Professeur de Worldly (IA, phase 6)

Rôles : expliquer les actualités, simplifier, comparer des idéologies, des pays ou des systèmes, expliquer l'histoire et les sciences, donner du contexte économique, créer des quiz personnalisés, proposer des sujets complémentaires. Bouton **Approfondir** sur chaque contenu.

**Garde-fous :**
1. Il répond **à partir des contenus et sources documentés de Worldly** (recherche dans la base, puis réponse).
2. Il **cite ses références** pour toute information factuelle.
3. Il distingue ce qui est établi, incertain ou interprété.
4. Il dit « je ne sais pas » plutôt que d'inventer. Il n'invente **jamais** de source ni d'événement.
5. Côté serveur uniquement (clé jamais exposée), avec quotas par utilisateur et suivi des coûts.

Fournisseur envisagé : Claude (Anthropic). Le choix du modèle et le budget seront arrêtés en phase 4 après estimation des volumes.

---

## 9. Sources et fournisseurs de données

Le détail, avec ce qui est **vérifié** et ce qui reste une **hypothèse**, fera l'objet de `SOURCES.md` (phase 2). Ce qui suit fixe la politique.

| Famille | Exemples (cahier des charges) | Points à établir en phase 2 |
|---|---|---|
| Agences de presse | Reuters, AP, AFP | Offres de licence, prix, droits de réutilisation (en général payantes) |
| Médias internationaux et régionaux | BBC, France 24, Al Jazeera, DW, The Guardian, NYT, Washington Post, FT, Nikkei Asia, The Hindu, SCMP, Africanews, Daily Maverick, ABC Australia, CBC, El País, Agência Brasil… | API officielles, flux RSS, conditions d'usage (titre + extrait + lien en général) |
| Sources institutionnelles | ONU, FMI, Banque mondiale, OMS, UNESCO, OCDE, GIEC, NASA, Eurostat, banques centrales, instituts statistiques | API de données ouvertes (souvent gratuites), licences |
| Bases ouvertes | Wikidata, Wikipédia, GDELT | Déjà utilisées ou testées. **Pas la seule source** : le cahier des charges l'interdit. |
| Réseaux sociaux | Instagram, YouTube, TikTok, X, LinkedIn | API officielles uniquement, sans aspiration non autorisée. Usage pour **découvrir** des sujets, jamais comme preuve. |
| Contenus payants sous licence | Syndication, flux professionnels, partenariats | Coûts et restrictions. **Jamais** de contournement de paywall ni de reproduction non autorisée. |

**Registre des sources (base de données) :** nom · pays · région · langue · domaine · type (agence, média public, média privé, média d'État, institution, primaire, réseau social) · propriétaire · méthode d'accès (API, RSS, licence, manuel) · conditions d'utilisation · niveau de fiabilité documenté (et sur quoi il se fonde) · date de dernière vérification. De nouvelles sources peuvent s'y ajouter progressivement.

**Droits d'auteur :** Worldly publie ses propres synthèses multi-sources avec titre, court extrait et lien vers l'original. Il ne republie pas d'articles complets sans licence.

---

## 10. Musique (phase 7)

Connexion Spotify facultative, **si les conditions d'accès le permettent**. Vérifié en novembre 2026 : depuis février 2026, le mode Développement de Spotify est limité aux projets personnels et non commerciaux (compte Premium requis, 5 utilisateurs maximum). Depuis novembre 2024, les nouvelles apps n'ont plus accès aux recommandations, aux artistes similaires ni aux playlists éditoriales. Le mode étendu est réservé aux organisations qui remplissent les critères de Spotify.

**Architecture :** une couche « musique » indépendante du fournisseur (Spotify, Last.fm, Deezer ou autre), pour que la découverte musicale par pays fonctionne même sans Spotify. À réévaluer en phase 2.

---

## 11. Langues et accessibilité internationale

- **Multilingue dès la conception** : français puis anglais, espagnol, arabe, mandarin, portugais, allemand…
- Interface traduite via des fichiers de traduction. **Aucun texte codé en dur** dans les nouveaux écrans (le jeu actuel devra être migré).
- **Écriture de droite à gauche** (arabe) : attribut `dir` sur la page et propriétés CSS logiques (`margin-inline-start` plutôt que `margin-left`).
- Contenus traduits : **langue d'origine affichée**, accès à la source originale, et une traduction qui ne modifie jamais le sens des déclarations ni des faits. Les citations restent liées à leur texte original.
- Accessibilité : contraste AA minimum, tailles de texte adaptables, lecteurs d'écran, animations réduites si demandé.

---

## 12. Design et expérience

Moderne, minimaliste, soigné : la qualité éditoriale des grands médias et la simplicité des meilleures apps mobiles. Interface épurée, typographie lisible, cartes d'information élégantes, graphiques et cartes interactifs, animations discrètes, modes clair et sombre, chargement rapide. **Mobile d'abord**, puis tablette et ordinateur. Le système de design du jeu (couleurs, Fraunces + Inter, cartes) sert de point de départ ; il sera revu en phase 3 pour un ton plus éditorial.

---

## 13. Architecture technique (orientations, détaillée en phase 4)

| Brique | Choix | Raison |
|---|---|---|
| Application | **Next.js (App Router) + TypeScript**, PWA installable | Déjà en place, rendu serveur utile pour le référencement des fiches et actualités, base d'une future app native via une API commune |
| Base de données et comptes | **Supabase** (Postgres, authentification, sécurité ligne par ligne) | Rôles et autorisations (lecteur, rédacteur, vérificateur, administrateur), coût de départ faible |
| Hébergement | **Vercel** | Déploiement simple, tâches planifiées. Plan payant nécessaire en usage commercial. |
| Collecte et vérification | Tâches planifiées côté serveur (collecte, regroupement, analyse d'indépendance) + **interface de relecture humaine** | Exigence §5 |
| IA | Claude, côté serveur | Exigence §8 |
| Cache | Cache Next.js côté serveur + service worker côté appareil | Rapidité et limitation des coûts d'API |
| Langues | Bibliothèque de traduction légère, choisie en phase 4 | §11 |

**Obligations :** clés API uniquement côté serveur · suivi des coûts et limites d'utilisation par fournisseur · gestion des erreurs (une source en panne ne casse pas l'accueil) · sauvegardes de la base · journal des collectes et des vérifications.

**Éviter de complexifier :** pas de nouvelle dépendance sans besoin démontré.

---

## 14. Modèle économique

- **Gratuit** : actualités, exploration, découvertes quotidiennes, fiches pays, fiches dirigeants, quiz de base. Aucun abonnement pour l'information essentielle.
- **Premium (à étudier plus tard)** : analyses approfondies, IA plus avancée, parcours éducatifs personnalisés, sans publicité.
- **Contrainte :** le modèle économique ne doit pas compromettre l'indépendance éditoriale (pas de contenus sponsorisés présentés comme de l'information).
- **Point d'attention :** les coûts de licences de presse, d'IA et de relecture humaine devront être chiffrés en phase 2 pour vérifier que la version gratuite est soutenable.

---

## 15. Fiabilité, sécurité et responsabilité

Vérification systématique (§5) · protection des données et RGPD (minimisation, export, suppression) · rôles et autorisations · transparence des sources · historique des corrections · protection des mineurs (§2) · modération · respect des droits d'auteur · recommandations favorisant la diversité des points de vue.

---

## 16. Risques principaux

| Risque | Pourquoi | Réponse |
|---|---|---|
| **Coût et faisabilité de la double vérification** | Elle exige du temps humain | Volume limité au départ, priorité à la qualité, outils pour accélérer la relecture |
| **Accès aux sources** | Les agences et grands médias vendent leurs contenus sous licence | Phase 2 : sources réellement accessibles et à quel prix. Démarrer avec les sources ouvertes, institutionnelles et les flux autorisés. |
| **Équilibre international réel** | Les flux gratuits sont majoritairement anglophones et occidentaux | Recherche active de sources locales, traduction, tableau de bord d'équilibre |
| **Neutralité politique** | Sujet très exposé | Données académiques citées, relecture contradictoire, pas de placement maison des partis |
| **Coût de l'IA** | Six niveaux × beaucoup de contenus | Génération à la demande, cache partagé, quotas |
| **Périmètre** | Le cahier des charges est très large | Phases strictes. Rien d'affiché tant que ce n'est pas opérationnel. |

---

## 17. Feuille de route

Ordre de développement du MVP (phase 5), repris du cahier des charges :

1. Nouvelle page d'accueil (Aujourd'hui) et navigation à 4 onglets avec de vraies adresses.
2. Système d'actualités.
3. Sources et références (registre des sources).
4. Double vérification (statuts, traçabilité, interface de relecture).
5. Carte du monde.
6. Fiches pays.
7. Fiches dirigeants.
8. Apprentissage par niveau.
9. Le savais-tu ?
10. Jeu en famille (déplacé dans Jouer, inchangé).
11. Espace personnel (Moi).

Puis phase 6 (IA), phase 7 (extensions) et phase 8 (tests et déploiement), sachant que chaque fonctionnalité est testée avant d'être considérée comme terminée.
