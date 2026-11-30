# WORLDLY — Document de conception (v2)

> Statut : proposition à valider avant de coder.
> Mise à jour : 30 novembre 2026. Cette version remplace la v1 du 29 novembre : positionnement recentré, fonctionnalités signature et jeu en famille ajoutés.

---

## 1. Positionnement

> **« Worldly : voir le monde avec les yeux des autres, et en parler en famille. »**

- **Cible de départ** : familles francophones avec des enfants de 6 à 17 ans. Les étudiants et les adultes seuls viendront ensuite.
- **Promesse** : 5 minutes par jour pour comprendre l'actualité à son niveau, et 10 minutes de jeu ou de discussion en famille.
- **Ce que Worldly n'est pas** : ni un journal, ni un agrégateur, ni un chatbot.

### Pourquoi ce recentrage (synthèse de l'analyse concurrentielle)
| Produit existant | Ce qu'il fait déjà | Ce que Worldly fait que lui ne fait pas |
|---|---|---|
| Particle | Résumés d'actu par IA, points de vue, mode « Explain Like I'm 5 » (en anglais) | La famille, plusieurs niveaux en même temps, le jeu |
| Newsela | Actus en 5 niveaux de lecture, vendues aux écoles (en anglais) | Le grand public, la famille, le français |
| Ground News | Compare la couverture des médias de gauche et de droite | La comparaison **entre pays** (« Vu d'ailleurs ») |
| HugoDécrypte, 1jour1actu, Mon Quotidien | L'actu expliquée aux jeunes, en français | Un niveau adapté à chacun, l'interactivité, le jeu |
| ChatGPT, Perplexity | Expliquer n'importe quoi à n'importe quel niveau | Des sources vérifiées, un rituel quotidien, une dimension sociale |
| Quiz familiaux (Trivial Pursuit, Kahoot) | Questions et points | Une difficulté adaptée à chaque joueur, des liens avec l'actu et une carte de progression |

Note de l'analyse : **6/10** pour le concept initial, trop large et sans effet de réseau ; **8/10** visé avec ce positionnement.

---

## 2. Les fonctionnalités signature

### 2.1 Le jeu en famille ⭐ (nouveau, au cœur du MVP)

Un jeu de questions où **parents et enfants jouent ensemble et à armes égales**. Chaque joueur reçoit une question adaptée à **son niveau dans chaque domaine**, pas seulement à son âge. Un enfant de 7 ans peut battre ses parents, et un enfant de 10 ans passionné de géographie reçoit des questions de géographie de niveau adulte.

**Catégories**
| Catégorie | Exemples par niveau | Source des questions |
|---|---|---|
| 🌍 Capitales et pays | Enfant : « Quelle est la capitale de l'Italie ? » · Adulte : « Capitale du Kirghizistan ? » | Wikidata, généré par du code et vérifiable |
| 🚩 Drapeaux | « À quel pays est ce drapeau ? » | Wikimedia Commons (drapeaux du domaine public) |
| ➕ Mathématiques | CP : 7 + 5 · CM2 : ¾ de 20 · Collège : 3x + 4 = 19 · Adulte : calcul mental, pourcentages | Généré par du code. La réponse est calculée, donc toujours juste. |
| 🔬 Sciences | « Combien de pattes a une araignée ? » · « Quelle planète est la plus proche du Soleil ? » | Banque de questions rédigées et vérifiées, avec une source |
| 📚 Culture générale | Histoire, art, littérature, inventions | Banque vérifiée, avec une source |
| 📰 Actu du jour | « Dans quel pays a eu lieu l'élection dont on a parlé aujourd'hui ? » | Tirée des sujets du jour publiés |

**Règle de fiabilité :** l'IA peut aider à *proposer* des questions de sciences et de culture, mais aucune question n'entre dans la banque sans réponse vérifiée et sans source. Les questions de capitales, de drapeaux et de maths sont générées par du code à partir de données exactes, donc elles sont toujours justes.

**Niveaux de difficulté (une échelle commune à toutes les catégories)**
| Niveau | Âge indicatif | Exemple en maths | Exemple en géographie |
|---|---|---|---|
| 1 · Petit explorateur | 6-8 ans | Additions jusqu'à 20 | Pays voisins de la France |
| 2 · Explorateur | 9-11 ans | Tables de multiplication, fractions simples | Grands pays du monde |
| 3 · Aventurier | 12-14 ans | Pourcentages, équations simples | Tous les pays d'Europe et d'Amérique |
| 4 · Expert | 15-17 ans | Puissances, proportionnalité | Tous les pays |
| 5 · Maître | Adultes | Calcul mental rapide, ordres de grandeur | Capitales difficiles, géographie fine |

**Un niveau par domaine, pas un niveau global.** Chaque joueur a un niveau distinct dans chaque catégorie. L'âge ne sert qu'à choisir le point de départ.

Exemple : Léa, 10 ans, adore les cartes et les drapeaux.
| Catégorie | Niveau de Léa | Ce qu'elle reçoit |
|---|---|---|
| 🌍 Capitales et pays | **5 · Maître** | « Capitale du Kirghizistan ? », comme ses parents |
| 🚩 Drapeaux | **4 · Expert** | Drapeaux d'Asie centrale et d'Afrique |
| ➕ Maths | 2 · Explorateur | Tables de multiplication |
| 🔬 Sciences | 3 · Aventurier | Questions de collège |
| 📚 Culture générale | 2 · Explorateur | Questions de son âge |

**Comment le niveau de chaque domaine est fixé :**
1. **Point de départ selon l'âge** : par exemple, 10 ans donne le niveau 2 partout.
2. **Partie de découverte** (facultative, environ 2 minutes) : 5 questions par catégorie, de plus en plus difficiles, pour placer le joueur directement au bon niveau. Un enfant très fort en géographie saute ainsi les niveaux faciles dès la première partie.
3. **Ajustement continu, catégorie par catégorie** : chaque joueur a une note de compétence par domaine. Elle monte après une bonne réponse, d'autant plus que la question était difficile, et baisse après une erreur. Le niveau suit cette note. Une bonne série en géographie ne change rien au niveau en maths.
4. **Réglage par le parent** : le parent peut monter ou baisser le niveau d'un enfant dans un domaine (« Tom est en avance en maths »). L'ajustement automatique continue ensuite à partir de ce réglage.
5. **Pas de plafond lié à l'âge** : un enfant peut atteindre le niveau Maître dans un domaine. Les questions restent formulées simplement (vocabulaire, longueur des phrases, lecture vocale possible), seule la difficulté du contenu augmente.

**Le défi « Question bonus »** : avant une question, un joueur peut choisir de la prendre un niveau au-dessus du sien dans cette catégorie. Bonne réponse : points doublés. Mauvaise réponse : aucun point perdu, simplement aucun gagné. Les enfants qui veulent se tester ont ainsi un moyen de le faire, sans risque de se décourager.

**Modes de jeu**
| Mode | Fonctionnement | Version |
|---|---|---|
| **Tour par tour** | Un seul téléphone qu'on se passe. L'app annonce : « Au tour de Léa ! » | MVP |
| **Défi du jour** | 5 questions par personne, à faire quand on veut dans la journée, puis comparaison le soir | MVP |
| **Course** | Chacun répond sur son propre appareil en même temps | V2 |

**Points et récompenses**
- **Une bonne réponse à son niveau rapporte les mêmes points à tout le monde** : 7 + 5 rapporte autant à un enfant de 6 ans qu'une équation à un adulte. La partie reste ainsi équitable.
- **Le savoir est aussi récompensé** : passer un niveau dans un domaine rapporte un bonus et un badge (« Maître des capitales »). La Question bonus double les points. Un enfant en avance gagne donc plus en se dépassant, sans que les autres soient désavantagés.
- Le profil de chaque joueur montre ses **points forts par domaine**, sous forme de petit radar : on voit d'un coup d'œil que Léa est la géographe de la famille.
- Bonus de série (3 bonnes réponses d'affilée) et bonus de rapidité, désactivable pour les plus jeunes.
- **Trésor de famille** : tous les points s'ajoutent aussi dans une cagnotte commune. On joue les uns contre les autres *et* ensemble.
- **Récompenses définies par les parents** (facultatif) : par exemple, 200 points permettent de choisir le film du vendredi. L'app suit le total, la récompense se passe dans la vraie vie.
- Chaque bonne réponse sur un pays **allume ce pays** sur la carte du joueur (§2.4).
- Pas de classement public, pas d'achat de points, pas de publicité.

**Apprendre et pas seulement tester :** après chaque réponse, une explication d'une phrase (« Bichkek est la capitale du Kirghizistan, un pays d'Asie centrale ») et, si on veut, un lien vers la fiche du pays.

### 2.2 « Vu d'ailleurs »
Pour un grand sujet, on montre comment 4 à 6 pays le racontent : titre traduit, angle choisi, lien vers l'original. En dessous, l'app explique *pourquoi* chaque pays le voit ainsi (histoire, intérêts, alliances). Les médias contrôlés par un État sont signalés comme tels.
Données : GDELT (pays et langue de chaque source), traduction et synthèse par l'IA, uniquement des titres et des liens.

### 2.3 Pronostics en famille
Une question sur l'avenir accompagne certains sujets (« La loi sera-t-elle votée d'ici vendredi ? »). Chacun répond oui ou non avec son degré de confiance. Le jour du résultat, l'app révèle la réponse, explique ce qui s'est passé et compare les pronostics. On gagne des points, jamais d'argent.

### 2.4 La carte qui s'allume
Chaque pays est gris au départ. Il s'allume quand on lit un sujet sur ce pays, qu'on répond juste à une question à son sujet ou qu'on consulte sa fiche. La carte montre ainsi ses angles morts et propose un sujet sur un pays encore gris.

### 2.5 Mode dîner (V2)
On pose le téléphone sur la table. L'app présente un sujet en 60 secondes, puis pose une question différente à chaque membre de la famille selon son niveau. Au bout de 10 minutes, elle s'arrête d'elle-même.

---

## 3. Périmètre et feuille de route

Règle inchangée : **tout ce qui est visible fonctionne**. Rien de factice, pas de bouton « bientôt ».

| Version | Contenu |
|---|---|
| **MVP — étape A** | **Jeu en famille** (capitales, drapeaux, maths, sciences, culture) · profils famille · points et trésor · carte qui s'allume · PWA installable |
| **MVP — étape B** | 3 sujets d'actu par jour sur 2 niveaux (Enfant / Adulte), avec sources et badges fait / analyse / opinion / incertain · questions « actu du jour » dans le jeu · « Le savais-tu ? » |
| **V1.1** | « Vu d'ailleurs » · pronostics en famille · 4 niveaux de lecture · partage des cartes en image |
| **V1.2** | Fiches pays et dirigeants (Wikidata) · spectre politique en période électorale |
| **V2** | Mode dîner (audio) · mode Course multi-appareils · offre écoles · app native |
| **Abandonné** | Connexion Spotify : son API est fermée aux nouvelles apps depuis 2026 et elle est hors mission. La musique du monde pourra revenir plus tard via Last.fm ou Deezer. |

**Pourquoi le jeu en premier :** il fonctionne sans actualité ni IA, avec des données exactes (Wikidata, maths calculées). Il est donc fiable dès le premier jour, peu coûteux et jouable hors ligne. C'est aussi le meilleur test de l'hypothèse centrale : les familles reviennent-elles ?

---

## 4. Architecture technique

Inchangée par rapport à la v1 :
- **Front** : Next.js en PWA (React, TypeScript, Tailwind), mobile d'abord, thème clair/sombre, carte avec MapLibre GL.
- **Back** : routes API Next.js sur Vercel, tâches planifiées avec Vercel Cron.
- **Données et comptes** : Supabase (Postgres, Auth, RLS).
- **IA** : API Claude côté serveur uniquement. Haiku 5.5 pour les adaptations de niveau et les traductions, Sonnet 5.5 pour les synthèses multi-sources.

Ajout pour le jeu : **les questions générées par du code (capitales, drapeaux, maths) tournent dans le navigateur**. Le jeu fonctionne donc hors ligne. Les points se synchronisent avec le serveur au retour du réseau.

---

## 5. Sources de données

| Besoin | Source | Accès |
|---|---|---|
| Capitales, pays, population, continents | Wikidata (SPARQL), exporté en un fichier JSON embarqué, mis à jour chaque mois | Gratuit, CC0 |
| Drapeaux | Wikimedia Commons (SVG) | Domaine public pour la plupart (licence vérifiée fichier par fichier) |
| Maths | Générateurs dans le code | — |
| Sciences et culture générale | Banque éditoriale maison, chaque question avec sa source (Wikipedia, sites de référence) | Notre propre contenu |
| Sujets du jour | GDELT DOC 2.0, Wikipedia « In the news », flux RSS de grands médias | Gratuit |
| Vu d'ailleurs | GDELT (filtres par pays et par langue) + traduction par l'IA | Gratuit, plus le coût de l'IA |
| Le savais-tu / Ce jour-là | Wikimedia Feed API + banque éditoriale | Gratuit |
| Dirigeants (V1.2) | Wikidata (P35, P6, P580) + résumés Wikipedia | Gratuit |

---

## 6. Pages et navigation

Barre d'onglets en bas :

| Onglet | Contenu |
|---|---|
| **Aujourd'hui** | Les 3 sujets du jour en fil vertical (une carte par écran, bascule Enfant / Adulte) · « Le savais-tu ? » · Défi du jour |
| **Jouer** | Choix des joueurs → choix des catégories (ou « Mélange ») → partie de 10 questions → résultats et trésor de famille |
| **Ma carte** | Carte du monde personnelle, pays allumés, suggestions sur les pays encore gris |
| **Famille** | Membres et leurs niveaux, trésor, récompenses définies par les parents, historique des parties |

**Écran de jeu (tour par tour) :**
```
┌───────────────────────────────┐
│   🧒 Au tour de Léa !  ⭐ 120  │
│   Niveau Explorateur           │
│                                │
│   Quelle est la capitale       │
│        de l'Espagne ?          │
│                                │
│   [  Madrid  ]  [ Barcelone ]  │
│   [  Séville ]  [  Lisbonne ]  │
│                                │
│   Question 4/10   🔥 série x2  │
└───────────────────────────────┘
→ ✅ Bravo ! Madrid est la capitale de l'Espagne depuis 1561. +20 ⭐
   🗺️ L'Espagne s'allume sur ta carte !
→ [ Passer le téléphone à Papa ▸ ]
```

Design : grandes cibles tactiles (48 px minimum), lecture vocale facultative de la question pour les plus jeunes qui lisent peu, couleurs vives mais sobres, animations courtes et désactivables.

---

## 7. Protection des enfants et données personnelles

- **Seul le parent a un compte** (email). Les enfants sont des **profils dans le compte du parent** : prénom ou pseudo, avatar, niveau. Pas d'email, pas de photo, pas de date de naissance exacte.
- En France, sous 15 ans, le consentement du parent est requis (RGPD, article 8, et loi Informatique et Libertés). L'inscription par le parent répond à cette exigence.
- Pas de publicité, pas de messagerie entre utilisateurs, pas de profil public.
- Le parent peut supprimer un profil enfant et toutes ses données en un geste.
- Le partage en image (V1.1) ne fera jamais apparaître le prénom d'un enfant sans action du parent.

---

## 8. Schéma de base de données (Postgres / Supabase)

```sql
-- Comptes : seul le parent est un utilisateur authentifié
create table families (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,               -- « Famille Martin »
  owner_id     uuid not null references auth.users on delete cascade,
  created_at   timestamptz not null default now()
);

-- Membres : le parent et les enfants, sans compte pour les enfants
create table members (
  id           uuid primary key default gen_random_uuid(),
  family_id    uuid not null references families on delete cascade,
  user_id      uuid references auth.users,  -- renseigné pour les adultes qui ont un compte
  nickname     text not null,
  avatar       text not null default 'fox',
  is_adult     boolean not null default false,
  age_band     smallint not null check (age_band between 1 and 5),  -- sert uniquement de point de départ
  read_level   text not null default 'enfant' check (read_level in ('enfant','ado','lycee','adulte')),
  created_at   timestamptz not null default now()
);

-- Niveau de chaque joueur dans chaque domaine
create table member_skills (
  member_id    uuid not null references members on delete cascade,
  category     text not null check (category in ('capitals','flags','math','sciences','culture','actu')),
  rating       numeric not null,            -- note de compétence continue (ajustée après chaque réponse)
  level        smallint not null check (level between 1 and 5),  -- dérivé de la note
  parent_set   boolean not null default false, -- true si le parent a réglé le niveau à la main
  placed       boolean not null default false, -- true après la partie de découverte
  answers      int not null default 0,
  updated_at   timestamptz not null default now(),
  primary key (member_id, category)
);

-- Banque de questions rédigées (sciences, culture, actu)
-- Capitales, drapeaux et maths sont générés par le code et ne sont pas stockés ici
create table questions (
  id           bigserial primary key,
  category     text not null check (category in ('sciences','culture','actu')),
  level        smallint not null check (level between 1 and 5),
  prompt       text not null,
  choices      text[] not null,
  answer_index smallint not null,
  explanation  text not null,
  source_url   text not null,               -- une question sans source n'entre pas
  country_iso2 text,                        -- pour allumer un pays sur la carte
  status       text not null default 'draft' check (status in ('draft','verified','retired')),
  created_at   timestamptz not null default now()
);

create table games (
  id           uuid primary key default gen_random_uuid(),
  family_id    uuid not null references families on delete cascade,
  mode         text not null check (mode in ('turns','daily')),
  categories   text[] not null,
  started_at   timestamptz not null default now(),
  finished_at  timestamptz
);

create table game_answers (
  id           bigserial primary key,
  game_id      uuid not null references games on delete cascade,
  member_id    uuid not null references members on delete cascade,
  category     text not null,
  level        smallint not null,
  question_ref text not null,               -- 'q:123' pour la banque, 'capital:FR', 'math:L2:7+5'
  bonus        boolean not null default false, -- Question bonus (un niveau au-dessus)
  correct      boolean not null,
  points       int not null,
  answered_at  timestamptz not null default now()
);

-- Points : journal immuable, les totaux en sont dérivés
create table points_ledger (
  id           bigserial primary key,
  member_id    uuid not null references members on delete cascade,
  family_id    uuid not null references families on delete cascade,
  delta        int not null,
  reason       text not null,               -- 'game', 'streak', 'prediction', 'reward_redeemed'
  ref_id       text,
  at           timestamptz not null default now()
);

create table rewards (                       -- récompenses définies par les parents
  id           bigserial primary key,
  family_id    uuid not null references families on delete cascade,
  label        text not null,               -- « Choisir le film du vendredi »
  cost         int not null check (cost > 0),
  active       boolean not null default true
);

create table map_progress (                  -- carte qui s'allume
  member_id    uuid references members on delete cascade,
  country_iso2 text not null,
  score        int not null default 0,      -- intensité de l'allumage
  updated_at   timestamptz not null default now(),
  primary key (member_id, country_iso2)
);

-- Actualité (étape B) : inchangé par rapport à la v1, en résumé
create table stories (
  id bigserial primary key, slug text unique, title text, category text,
  country_iso2 text[], story_date date, status text default 'draft'
);
create table sources (
  id bigserial primary key, story_id bigint references stories on delete cascade,
  url text, outlet text, country_iso2 text, language text, title text,
  is_state_media boolean default false, published_at timestamptz
);
create table explanations (
  id bigserial primary key, story_id bigint references stories on delete cascade,
  level text, content jsonb,                -- {summary, context, perspectives[], claims:[{text,type,source_ids[]}]}
  model text, generated_at timestamptz default now(), reviewed boolean default false,
  unique (story_id, level)
);

-- Pronostics (V1.1)
create table predictions (
  id           bigserial primary key,
  story_id     bigint references stories,
  question     text not null,
  closes_at    timestamptz not null,
  outcome      boolean,                     -- null tant que non résolu
  outcome_note text, outcome_source text
);
create table prediction_votes (
  prediction_id bigint references predictions on delete cascade,
  member_id     uuid references members on delete cascade,
  answer        boolean not null,
  confidence    smallint not null check (confidence between 50 and 100),
  primary key (prediction_id, member_id)
);
```

**Sécurité (RLS)** : un parent ne lit et n'écrit que les lignes de *sa* famille (`families.owner_id = auth.uid()`, propagé via `family_id`). Les tables de contenu (`questions` vérifiées, `stories`, `sources`, `explanations`, `predictions`) sont lisibles par tous et modifiables uniquement côté serveur.

---

## 9. Garde-fous

- **IA** : elle ne rédige qu'à partir des sources fournies. Chaque affirmation cite sa source et porte un type (fait, analyse, opinion, incertain). Une affirmation sans source est rejetée côté serveur.
- **Questions du jeu** : aucune question rédigée n'est publiée sans réponse vérifiée et sans source. Un bouton « Cette question est fausse ? » sur chaque question.
- **Neutralité** : « Vu d'ailleurs » montre les points de vue sans dire qui a raison, et signale les médias d'État. Pas de questions de jeu sur des sujets politiquement disputés.
- **Pas de pari** : les pronostics et les points ne sont jamais liés à de l'argent.

---

## 10. Modèle économique et mesures de succès

- **Gratuit** : jeu en famille limité à 3 parties par jour, 1 sujet d'actu par jour, carte.
- **Famille, environ 5 € par mois** : jeu illimité, toutes les catégories, 3 sujets par jour, « Vu d'ailleurs », pronostics, jusqu'à 6 profils.
- **Plus tard** : offre écoles (un professeur lance une partie avec sa classe).

**Objectifs avec les 100 premières familles testeuses :**
- Plus de 40 % encore actives le lendemain, plus de 20 % au bout de 30 jours.
- Au moins 3 parties par famille et par semaine.

---

## 11. Ordre de construction

1. Squelette Next.js + PWA + thème + navigation à 4 onglets.
2. **Jeu en mode local** : profils famille stockés sur l'appareil, niveaux par domaine avec ajustement automatique, partie de découverte, générateurs de maths, capitales et drapeaux (JSON tiré de Wikidata), tour par tour, Question bonus, points. *Jouable sans compte ni réseau.*
3. Banque de 200 questions de sciences et de culture vérifiées, sur 5 niveaux.
4. Carte qui s'allume (MapLibre + contours de pays libres de droits).
5. Supabase : compte parent, synchronisation des profils, des points, des récompenses.
6. Étape B : sujets du jour, explications par l'IA avec sources, questions « actu du jour ».
7. Tests sur ordinateur et iPhone (Safari + installation sur l'écran d'accueil), puis déploiement sur Vercel.
