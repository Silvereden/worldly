# Worldly — Conception UX/UI (phase 3)

> Date : 30 novembre 2026. Base : [CONCEPTION.md](CONCEPTION.md) (v3) et [SOURCES.md](SOURCES.md).
> **Maquettes visuelles :** [maquettes/index.html](maquettes/index.html), à ouvrir dans un navigateur. Les contenus des maquettes sont des **exemples marqués comme tels**, pas de vraies actualités.

---

## 1. Principes d'expérience

| Principe | Traduction concrète |
|---|---|
| **Comprendre en 5 minutes, approfondir sans limite** | Chaque contenu se lit en 3 couches : **carte** (titre + 2 lignes) → **fiche** (résumé, contexte, acteurs, conséquences) → **Approfondir** (pays, dirigeants, histoire, sources, Professeur IA). |
| **La confiance se voit** | Le statut de vérification, le nombre de sources indépendantes et la date de dernière vérification apparaissent **sur la carte elle-même**, pas seulement en bas de page. |
| **Un fil qui se termine** | L'accueil a une fin : « Vous êtes à jour ». Pas de défilement infini, pas de notifications anxiogènes, pas de compteur de « temps passé ». |
| **Le monde entier, visiblement** | Chaque sujet porte sa région. Une bande « Régions couvertes aujourd'hui » montre l'équilibre du jour, y compris les régions sans sujet. |
| **Le niveau est un réglage de lecture, pas une étiquette** | Le sélecteur s'appelle « Niveau d'explication », jamais « ton niveau ». Il se change sur chaque fiche, comme une taille de texte. |
| **Rien de factice** | Une fonction qui n'existe pas encore n'apparaît pas. Pas de bouton grisé « bientôt ». |
| **Calme et éditorial** | Typographie de presse (titres avec empattements, texte sans empattements), beaucoup d'espace, couleurs sobres. Une couleur par grand domaine, utilisée avec parcimonie. |
| **Accessible et international** | Contraste AA, cibles tactiles de 44 px minimum, texte agrandissable, lecteurs d'écran. Mise en page compatible avec l'écriture de droite à gauche (arabe) dès le départ. |

---

## 2. Architecture de l'information

### 2.1 Navigation

- **Mobile :** barre d'onglets en bas : **Aujourd'hui · Explorer · Jouer · Moi**.
- **Tablette et ordinateur :** barre latérale à gauche (à droite en arabe), contenu sur 2 colonnes.
- **Recherche :** icône en haut de chaque onglet. Elle cherche dans les actualités, les pays, les dirigeants et les sujets.
- Chaque écran a **sa propre adresse** (partage, retour arrière, référencement).

### 2.2 Plan des écrans et adresses

```
/                         Aujourd'hui
├─ /actu/[slug]           Fiche actualité
│   └─ /actu/[slug]/sources        Détail des sources et de la vérification
├─ /monde                 Le monde aujourd'hui (carte)
├─ /savais-tu             Le savais-tu ? (archive)
└─ /ce-jour-la            Ce jour-là dans l'histoire

/explorer                 Explorer (accueil de l'encyclopédie)
├─ /pays                  Liste et carte des pays
│   └─ /pays/[iso]        Fiche pays
├─ /dirigeants            Dirigeants du monde
│   └─ /dirigeants/[id]   Fiche dirigeant
├─ /histoire              Histoire et civilisations (après le MVP)
├─ /sciences              Sciences et connaissances (après le MVP)
└─ /politique             Cercle politique (phase 7)

/jouer                    Jeu en famille (existant, inchangé)

/moi                      Espace personnel
├─ /moi/favoris
├─ /moi/historique
├─ /moi/progression
└─ /moi/reglages          Langue, niveau, intérêts, mode Jeune, confidentialité

/recherche?q=…            Recherche
/redaction                Espace de vérification (rédacteurs et vérificateurs uniquement)
```

---

## 3. Écrans

Légende des versions : **MVP** = phase 5 · **IA** = phase 6 · **Ext.** = phase 7.

### 3.1 Aujourd'hui (accueil) — MVP

Ordre de haut en bas :

1. **En-tête :** date du jour, salutation courte, icône de recherche.
2. **« L'essentiel du jour »** : 3 à 5 sujets majeurs, en grandes cartes. Chaque carte contient :
   - domaine (couleur) et région ;
   - titre clair ;
   - 2 lignes de résumé ;
   - **badge de vérification** (✅ Vérifié · 🟡 Partiellement · 🟠 Non confirmé) ;
   - « 4 sources · 3 régions » ;
   - heure de dernière vérification.
3. **Bande « Régions aujourd'hui »** : les 13 régions avec le nombre de sujets. Un toucher ouvre la carte filtrée sur la région.
4. **Le savais-tu ?** : une découverte, avec son domaine et sa source.
5. **Autres actualités** : liste compacte, filtrable par domaine (politique, économie, climat, sciences…).
6. **Ce jour-là** : 3 événements de régions différentes, avec l'année en grand.
7. **Fin du fil :** « Vous êtes à jour. Prochaine mise à jour vers 18 h. » + suggestion d'exploration hors de ses habitudes (« Et si vous découvriez l'Asie centrale ? »).

### 3.2 Fiche actualité — MVP (IA pour les niveaux)

1. Retour, partage, favori.
2. Domaine · région · pays concernés (puces cliquables vers les fiches pays).
3. **Titre.**
4. **Bloc de confiance :** statut, nombre de sources indépendantes, régions des sources, « Vérifié le 30/11 à 9 h 40 », lien « Comment avons-nous vérifié ? ». Les éventuelles corrections s'affichent dans un bandeau au-dessus du titre.
5. **Sélecteur « Niveau d'explication »** : Primaire · Collège · Lycée · Bac+1-3 · Bac+4-5 · Expert. *(Affiché seulement quand les versions par niveau existent, c'est-à-dire en phase 6. Avant, le texte de référence s'affiche seul.)*
6. **L'essentiel** (résumé en 3 à 4 phrases).
7. **Date et lieu.**
8. **Qui est concerné ?** Acteurs, avec lien vers les fiches dirigeants et pays.
9. **Le contexte** : historique et géographique, repliable.
10. **Et maintenant ?** Conséquences possibles, **toujours marquées comme analyses**.
11. **Ce qui reste incertain** (si le sujet est partiellement vérifié).
12. **Sources :** média, pays, langue d'origine, date, type (média privé, public, d'État, institution, source primaire). Lien vers l'original.
13. **Approfondir :** sujets liés, fiche pays, frise historique, et le **Professeur** *(IA)* avec « Plus simple », « Plus approfondi », « Un exemple », « Comparer », « Définitions ».
14. **Vu d'ailleurs** *(Ext.)* : comment le sujet est couvert dans d'autres régions.
15. « Signaler une erreur ».

### 3.3 Le monde aujourd'hui (carte) — MVP

- Carte du monde complète, sans projection qui gonfle l'Europe (projection Equal Earth, qui respecte les surfaces).
- Points ou pays colorés selon le nombre de sujets récents. Les pays sans sujet restent visibles et cliquables.
- Filtres : domaine, période (aujourd'hui, 7 jours).
- Un toucher sur un pays ouvre un **panneau** : actualités récentes, repères (capitale, dirigeants), lien vers la fiche pays.
- Alternative accessible : la même information en **liste par région** (la carte n'est jamais le seul accès).

### 3.4 Explorer — MVP (pays, dirigeants) puis élargi

**Accueil Explorer :** recherche, puis tuiles : Pays du monde · Dirigeants · Histoire et civilisations *(après le MVP)* · Sciences *(après le MVP)* · Cercle politique *(Ext.)*. Une tuile n'apparaît que si sa section fonctionne.

**Fiche pays** (en onglets internes pour rester lisible sur mobile) :
- **En-tête :** drapeau, nom, région, mini-carte de localisation.
- **Repères :** capitale, population, langues, monnaie, régime politique, dirigeants actuels. **Chaque chiffre affiche sa source et son année** en petit (exemple : « Banque mondiale, 2025 »).
- **Onglets :** Actualité · Économie (PIB, croissance, graphique simple) · Histoire (frise) · Culture · Géographie · Relations internationales · Le saviez-vous.
- **Enjeux actuels :** liés aux actualités vérifiées.

> Constat de l'audit : la population stockée dans Wikidata peut être ancienne (pour le Kenya, Wikidata renvoie 48,5 millions, chiffre du recensement de 2019). Les chiffres des fiches doivent donc venir **en priorité des institutions** (Banque mondiale, ONU), avec leur année.

**Fiche dirigeant :**
- Photo (licence et auteur affichés), nom, fonction, pays ou organisation, **en fonction depuis**.
- Parcours, formation, carrière, orientation politique **seulement si documentée**, avec la source.
- Décisions et réalisations, controverses documentées : **chaque ligne est sourcée**, avec la date.
- Relations diplomatiques.
- « Données vérifiées le… » et source principale.

### 3.5 Jouer — existant

Le jeu actuel est déplacé tel quel à `/jouer`. Deux ajustements d'interface seulement : il reprend la barre d'onglets commune, et le bouton « Quitter » d'une partie revient à `/jouer`.

### 3.6 Moi — MVP

- **Sans compte :** tout fonctionne sur l'appareil (favoris, historique, niveau, langue). Un encadré explique l'intérêt d'un compte (synchronisation entre appareils), sans l'imposer.
- **Avec compte :** profil, **langue**, **niveau d'explication par défaut**, **centres d'intérêt** (domaines et régions), préférences d'actualité, **progression** (jours de curiosité, sujets lus par domaine et par région), historique, favoris, quiz réalisés, comptes connectés *(Ext.)*, **confidentialité** (exporter, supprimer mes données).
- **Mode Jeune** (réglé par un parent) : filtre les sujets marqués sensibles, niveau Primaire ou Collège par défaut, pas d'IA en conversation libre.
- **Équilibre de lecture :** une carte « Votre monde ce mois-ci », qui montre les régions lues et celles jamais ouvertes. Pour la découverte, sans culpabiliser.

### 3.7 Espace de vérification (`/redaction`) — MVP, réservé à l'équipe

Ordinateur d'abord. File de sujets candidats, avec pour chacun :
- articles regroupés par événement, triés par **région** et **type de source** ;
- **détection des reprises** (« 3 articles reprennent AFP »), et le nombre d'**origines indépendantes** ;
- comparaison des faits (dates, chiffres, lieux) avec les contradictions surlignées ;
- champ de synthèse, choix du statut, **sensibilité** (pour le mode Jeune) ;
- validation obligatoire par un vérificateur humain pour les sujets sensibles ;
- historique : qui a vérifié, quand, quelles corrections.

### 3.8 États transverses

| État | Ce qui s'affiche |
|---|---|
| Chargement | Squelettes de cartes (pas d'indicateur qui tourne au milieu de l'écran) |
| Hors ligne | Bandeau discret « Hors ligne : contenus du dernier passage ». Les fiches déjà lues restent disponibles. |
| Source en panne | La section concernée indique « Indisponible pour le moment ». Le reste de l'accueil fonctionne. |
| Aucun sujet vérifié pour une région | « Aucun sujet vérifié aujourd'hui pour cette région. » Rien n'est inventé pour remplir. |
| Erreur | Message clair + « Réessayer ». |
| Contenu corrigé | Bandeau en haut de la fiche, lien vers l'historique des corrections |

---

## 4. Parcours utilisateurs

### P1 — Premier lancement (moins de 60 secondes)
1. Écran d'accueil : « Comprendre le monde, à votre rythme. »
2. **Langue** (détectée, modifiable).
3. **Niveau d'explication** : 6 choix avec un exemple court pour chacun (« Pourquoi les prix augmentent-ils ? »). On peut passer, et le niveau Lycée est alors proposé par défaut.
4. **Centres d'intérêt** (facultatif) : domaines et régions.
5. Arrivée sur **Aujourd'hui**. Aucun compte demandé.

### P2 — Lecture quotidienne (5 minutes)
Ouvrir l'app → lire L'essentiel (3 à 5 cartes) → ouvrir un sujet → lire le résumé → Le savais-tu → « Vous êtes à jour ». Le compteur de jours de curiosité augmente, discrètement.

### P3 — D'une actualité à la compréhension profonde
Fiche actualité → « Qui est concerné ? » → fiche du dirigeant → pays → onglet Histoire (frise) → retour au sujet → *(IA)* « Expliquer plus simplement ». Chaque étape a son adresse : le bouton retour fonctionne.

### P4 — Explorer un pays depuis la carte
Aujourd'hui → bande Régions → **Asie centrale** → carte filtrée → toucher le Kirghizistan → panneau → fiche pays.

### P5 — Changer de niveau
Sur une fiche → « Niveau d'explication : Lycée ▾ » → Collège → le texte change sur place, les sources restent identiques. Le choix peut devenir le niveau par défaut.

### P6 — Un parent configure l'app pour son enfant
Moi → Réglages → Mode Jeune (code parent) → niveau Primaire → les sujets sensibles sont filtrés → Jouer → profils de la famille (jeu existant).

### P7 — Signaler une erreur
Fiche → « Signaler une erreur » → choisir le type (fait, chiffre, date, source, traduction) + commentaire → confirmation « Merci, la rédaction va vérifier ». Le signalement arrive dans l'espace de vérification.

### P8 — Vérifier et publier un sujet (équipe)
`/redaction` → sujet candidat → contrôle de l'indépendance des sources → comparaison des faits → rédaction de la synthèse → statut → relecture par un 2e vérificateur si le sujet est sensible → publication. La fiche affiche alors « Vérifié le… ».

---

## 5. Composants à créer

| Composant | Rôle |
|---|---|
| **Carte d'actualité** (grande, compacte) | Titre, résumé, domaine, région, badge de confiance |
| **Badge de vérification** | Statut + nombre de sources indépendantes, avec une infobulle explicative |
| **Bloc Sources** | Liste des sources : média, pays, langue d'origine, type (privé, public, d'État, institution, primaire), date, lien |
| **Puce Région / Pays** | Lien vers la carte ou la fiche pays |
| **Sélecteur de niveau** | Les 6 niveaux, accessible au clavier |
| **Chiffre sourcé** | Valeur + source + année (fiches pays) |
| **Bandeau de correction** | Annonce et historique des corrections |
| **Bande des régions** | Équilibre du jour sur les 13 régions |
| **Frise chronologique** | Histoire des pays et des sujets |
| **Squelettes de chargement**, **bandeau hors ligne**, **message vide** | États transverses |

**Réutilisés du jeu :** boutons, cartes, avatars, couleurs et thème clair/sombre (`src/components/ui.tsx`, `globals.css`).

---

## 6. Évolution du design

| Élément | Jeu actuel | Worldly éditorial |
|---|---|---|
| Fond | Beige chaud | Conservé, légèrement plus clair, pour une lecture longue |
| Titres | Fraunces | Conservé (ton éditorial) |
| Texte | Inter | Conservé. Interligne augmenté pour la lecture (1,6). |
| Couleur d'accent | Orange | Conservée pour les actions. Les **statuts de vérification ont leurs propres couleurs** (vert, ambre, orange) et sont toujours accompagnés d'un texte, jamais signalés par la couleur seule. |
| Domaines | 5 couleurs (catégories du jeu) | 10 domaines d'actualité : couleurs sobres, en pastille seulement |
| Emojis | Nombreux | Réservés au jeu. L'information utilise des icônes au trait, plus sobres. |
| Drapeaux | Images SVG | **Toujours en images SVG**, jamais en emojis : sous Windows, les emojis de drapeaux s'affichent sous forme de lettres (« KG » au lieu du drapeau), constaté pendant la revue des maquettes. |

---

## 7. Adaptation aux écrans

| Largeur | Disposition |
|---|---|
| < 640 px (téléphone) | 1 colonne, onglets en bas |
| 640 à 1024 px (tablette) | 1 colonne large, ou 2 colonnes pour Explorer |
| > 1024 px (ordinateur) | Barre latérale + 2 colonnes : fil à gauche, fiche ou carte à droite |
| Arabe | Mise en page inversée automatiquement (propriétés CSS logiques). Les chiffres et les noms latins restent lisibles. |

---

## 8. Questions ouvertes pour le porteur du projet

1. **Fréquence de mise à jour de l'accueil :** deux éditions par jour (matin et soir) ou en continu ? Les éditions fixes sont plus faciles à vérifier.
2. **Compte obligatoire ou non :** la proposition est « sans compte par défaut ». À valider.
3. **Mode Jeune :** quel âge limite (moins de 15 ans, comme le RGPD en France) et quels sujets filtrer par défaut ?
4. **Nom des niveaux à l'international :** « Bac+1-3 » est très français. Proposition : afficher des noms descriptifs (Découverte, Fondamentaux, Approfondi, Universitaire, Avancé, Expert), avec l'équivalent scolaire local en aide.
