# Worldly — Architecture (phase 4)

> Date : 30 novembre 2026. S'appuie sur [CONCEPTION.md](CONCEPTION.md), [SOURCES.md](SOURCES.md) et [UX.md](UX.md).
> Schéma de base de données complet : [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql). Le fichier a été validé en l'exécutant sur une base Postgres de test (voir §11).

---

## 1. Vue d'ensemble

```
            ┌─────────────────────────── Navigateur / PWA (mobile d'abord) ───────────────────────────┐
            │  Pages Next.js /[lang]/…  ·  Service worker (hors ligne)  ·  Jeu (localStorage, inchangé) │
            └───────────────┬────────────────────────────────────────────────────────▲───────────────┘
                            │ HTML rendu côté serveur + actions serveur              │ JSON
                            ▼                                                        │
┌──────────────────────────────────── Next.js sur Vercel (serveur) ─────────────────────────────────────┐
│  Pages (Server Components)      API publique /api/v1/*      Tâches /api/jobs/* (protégées par secret) │
│  Espace /[lang]/redaction       (pour la future app native) ingestion · regroupement · données pays   │
│  Clés API uniquement ici        Professeur IA (streaming)   Le savais-tu · Ce jour-là                  │
└──────┬───────────────────────────────┬──────────────────────────────┬─────────────────────────────────┘
       │ SQL + RLS                     │ API Claude                   │ HTTP (lecture)
       ▼                               ▼                              ▼
┌───────────────┐            ┌──────────────────┐        ┌──────────────────────────────────────────┐
│ Supabase      │            │ Anthropic        │        │ Sources (SOURCES.md) : 52 flux RSS, GDELT,│
│ Postgres      │            │ Claude           │        │ Wikidata, Wikimedia, Banque mondiale, FMI,│
│ Auth, RLS     │            │ (synthèse,       │        │ OMS, ONU, UNESCO, Eurostat, OCDE, BCE…    │
│ Cron (pg_cron)│──déclenche─│  niveaux,        │        └──────────────────────────────────────────┘
│ Sauvegardes   │  les tâches│  traductions,    │
└───────────────┘            │  Professeur)     │
                             └──────────────────┘
```

**Principes :**
1. **Un seul dépôt, un seul framework** (Next.js). Pas de microservices.
2. **La base de données est la source de vérité.** Les pages la lisent directement côté serveur. L'API `/api/v1` expose les mêmes données pour une future app native.
3. **Rien de sensible dans le navigateur** : les clés (Supabase service, Anthropic, X…) ne sont lues que côté serveur.
4. **Chaque information garde sa trace** : de l'article source jusqu'à la phrase publiée (§5).
5. **Peu de dépendances** (§10).

---

## 2. Routage et structure du code

### 2.1 Adresses

Toutes les pages passent sous un préfixe de langue, comme le recommande le guide d'internationalisation de Next.js 16 (fichier `node_modules/next/dist/docs/01-app/02-guides/internationalization.md`) :

```
/fr                     Aujourd'hui           /fr/explorer               Explorer
/fr/actu/[slug]         Fiche actualité       /fr/pays/[iso]             Fiche pays
/fr/monde               Carte                 /fr/dirigeants/[id]        Fiche dirigeant
/fr/savais-tu           Le savais-tu          /fr/jouer                  Jeu (existant)
/fr/ce-jour-la          Ce jour-là            /fr/moi/...                Espace personnel
/fr/recherche           Recherche             /fr/redaction/...          Vérification (équipe)
```

- `src/proxy.ts` (le « middleware » s'appelle **proxy** dans Next.js 16) redirige `/` vers la langue préférée du navigateur.
- Les adresses sont **en français pour toutes les langues** (`/en/pays/ke`, `/ar/pays/ke`). C'est plus simple à maintenir, et les adresses traduites n'apportent pas grand-chose ici.

### 2.2 Arborescence cible

```
src/
  app/[lang]/                    pages (une par écran de UX.md)
    layout.tsx                   <html lang dir>, thème, barre d'onglets
    jouer/                       jeu existant (déplacé, inchangé)
    redaction/                   espace de vérification (rôle requis)
  app/api/v1/…                   API publique en lecture + actions utilisateur
  app/api/jobs/…                 tâches planifiées (secret obligatoire)
  components/                    composants d'interface (UX.md §5)
  i18n/                          dictionnaires d'interface fr.json, en.json…
  lib/                           code partagé client/serveur (types, formatage)
  server/                        code exclusivement serveur ("server-only")
    db/                          accès Supabase
    ingest/                      lecture des flux, normalisation
    verify/                      regroupement, indépendance, statuts
    ai/                          appels Claude, quotas, coûts
    data/                        Wikidata, Banque mondiale, Wikimedia…
supabase/migrations/             schéma SQL versionné
scripts/                         scripts de données et de test (existants)
```

**Migration du jeu :** les fichiers actuels (`src/components/Game.tsx`, etc.) ne changent pas. Seule la page `src/app/page.tsx` devient `src/app/[lang]/jouer/page.tsx`. Le jeu garde son stockage local (`worldly:v1`).

---

## 3. Langues (interface et contenus)

| Élément | Solution |
|---|---|
| Textes d'interface | Dictionnaires JSON par langue (`src/i18n/fr.json`…), chargés côté serveur, sans bibliothèque externe (méthode du guide Next.js) |
| Sens de lecture | `<html lang="ar" dir="rtl">` défini dans `app/[lang]/layout.tsx`. Styles en **propriétés logiques** (Tailwind : `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`). |
| Dates, nombres | `Intl.DateTimeFormat`, `Intl.NumberFormat` (natifs) |
| Contenus éditoriaux | Rédigés dans une **langue de référence** (le français au départ). Les autres langues sont des **variantes** (table `content_variants`) avec la langue d'origine, le modèle utilisé et un statut de relecture. |
| Sources | La langue d'origine de chaque article est stockée (`raw_items.lang`). La fiche affiche « traduit de l'arabe », par exemple, et garde le lien vers l'original. |
| Citations | Texte original + traduction, jamais une traduction seule |
| Langues prévues | `fr` (lancement), puis `en`, `es`, `ar`, `pt`, `de`, `zh`. La liste est dans `src/i18n/config.ts`. |

---

## 4. Données (résumé du schéma)

Le schéma complet est dans `supabase/migrations/0001_init.sql` : 32 tables regroupées en 8 domaines.

| Domaine | Tables principales | Rôle |
|---|---|---|
| **Référentiel** | `regions`, `countries`, `country_facts`, `people`, `offices`, `organizations` | 13 régions, pays, chiffres datés et sourcés, dirigeants et fonctions (avec dates de début et de fin) |
| **Sources** | `outlets`, `feeds`, `outlet_reviews` | Registre des sources (SOURCES.md §9) : type, propriétaire, fiabilité justifiée, conditions d'utilisation |
| **Collecte** | `raw_items`, `raw_item_countries` | Articles collectés : **titre + court extrait + lien uniquement**, conservés 90 jours |
| **Regroupement** | `event_clusters`, `cluster_items` | Articles regroupés par événement, avec le groupe d'origine (pour repérer les reprises) |
| **Éditorial** | `stories`, `story_revisions`, `story_claims`, `claim_evidence`, `story_sources`, `reviews`, `corrections`, `error_reports` | Sujets publiés, versions successives, affirmations et preuves, relectures, corrections |
| **Contenus dérivés** | `content_variants`, `daily_facts`, `on_this_day` | Versions par niveau et par langue, Le savais-tu, Ce jour-là |
| **Utilisateurs** | `profiles`, `staff_roles`, `favorites`, `reading_events`, `interests` | Profils, rôles de l'équipe, favoris, historique de lecture |
| **Exploitation** | `job_runs`, `ai_usage`, `provider_usage` | Journal des tâches, coûts d'IA, consommation des fournisseurs |

**Choix structurants :**
- **Chaque chiffre a sa source et son année** (`country_facts.source_id`, `year`, `retrieved_at`). Cela répond au constat de la phase 3 sur les populations obsolètes de Wikidata.
- **Les fonctions des dirigeants sont des périodes** (`offices.start_date`, `end_date`). Les « dirigeants actuels » sont ceux sans date de fin. On garde ainsi l'historique.
- **Une fiche publiée est immuable par version** (`story_revisions`). Une correction crée une nouvelle version et une entrée `corrections` : l'historique visible au public en découle.
- **Les identifiants Wikidata** (`qid`) sont gardés partout où c'est possible, pour relier pays, personnes et organisations sans ambiguïté.

---

## 5. Collecte et vérification

### 5.1 Chaîne de traitement

```
① Collecte (toutes les 30 min)        ② Normalisation                 ③ Regroupement (toutes les heures)
feeds ─► lecture RSS (ETag/            raw_items : URL canonique,      articles proches (mots, pays, fenêtre
         If-Modified-Since)            empreinte, langue, pays         de 48 h) ─► event_clusters
                                       détectés, mention d'agence

④ Analyse d'indépendance               ⑤ Préparation (IA, facultatif)  ⑥ Vérification humaine (/redaction)
groupes d'origine : même agence,       extraction des affirmations,    choix des sources, comparaison,
titres quasi identiques, même          comparaison des chiffres,       synthèse, statut, sensibilité,
propriétaire ─► nombre d'origines      contradictions signalées        2e avis si sujet sensible
indépendantes, nombre de régions                                        ─► publication (stories)
```

### 5.2 Règles d'indépendance (calculées, puis confirmées par un humain)

Deux articles ont la **même origine** si l'une de ces conditions est vraie :
1. Ils citent la même agence (« Reuters », « AFP », « AP », « avec AFP »… : liste de motifs dans `server/verify/wire-patterns.ts`).
2. Leurs titres et extraits sont quasi identiques (similarité de Jaccard sur des groupes de mots, seuil à calibrer).
3. Leurs médias appartiennent au même propriétaire (`outlets.owner_group`).
4. Le média est **contrôlé par l'État concerné** par l'information (`outlets.type = 'state'` et pays identique) : il compte comme **position officielle**, pas comme confirmation indépendante.

### 5.3 Statuts (CONCEPTION §5.2) traduits en règles

| Statut | Condition minimale | Qui décide |
|---|---|---|
| `verified` | ≥ 2 origines indépendantes de fiabilité « élevée » ou « bonne », concordantes, **ou** une source primaire + 1 origine indépendante | Vérificateur (2e avis obligatoire si `sensitivity = 'high'`) |
| `partially_verified` | Fait principal confirmé, détails divergents (listés dans `story_claims`) | Vérificateur |
| `unconfirmed` | 1 seule origine, ou contradiction non résolue | Vérificateur |
| `corrected` / `retracted` | Après publication | Vérificateur + entrée dans `corrections` |

Le système **propose** un statut, mais **seul un humain publie**. L'IA ne compte jamais comme une source (`claim_evidence` ne peut pas pointer vers un contenu généré).

### 5.4 Limites assumées (SOURCES.md §12)
- Les flux ne donnent qu'un extrait : la comparaison détaillée des chiffres se fait **par le vérificateur, en ouvrant les articles**.
- Le regroupement automatique sera imparfait au début. L'interface permet de fusionner ou séparer des groupes à la main.
- Option à évaluer avec un devis : Event Registry, qui regroupe déjà les articles par événement (SOURCES.md §3).

---

## 6. Tâches planifiées

| Tâche | Fréquence | Route |
|---|---|---|
| Lecture des flux | 30 min | `/api/jobs/ingest` |
| Regroupement et analyse d'indépendance | 1 h | `/api/jobs/cluster` |
| Ce jour-là, Le savais-tu (préparation du lendemain) | 1 fois/jour | `/api/jobs/daily` |
| Dirigeants (Wikidata) | 1 fois/jour | `/api/jobs/leaders` |
| Chiffres des pays (Banque mondiale, FMI, OMS…) | 1 fois/semaine | `/api/jobs/country-facts` |
| Purge des articles bruts de plus de 90 jours | 1 fois/jour | `/api/jobs/cleanup` |
| Variantes par niveau en lot (IA) | Après chaque publication | `/api/jobs/variants` |

**Contrainte trouvée :** sur le plan gratuit de Vercel (Hobby), les tâches planifiées ne peuvent tourner **qu'une fois par jour**, et ce plan est réservé à un usage **non commercial**. Choix proposé :
- **Déclencheur :** `pg_cron` dans Supabase (avec l'extension `pg_net`), qui appelle les routes `/api/jobs/*` avec un secret partagé. ⚠️ À vérifier sur le plan Supabase choisi.
- **Solution de repli :** une action GitHub planifiée qui appelle les mêmes routes.
- **Au lancement public :** passage à Vercel Pro (obligatoire pour un usage commercial).

Chaque tâche écrit dans `job_runs` (début, fin, résultat, erreurs). Un flux en échec répété est désactivé automatiquement et signalé dans `/redaction`.

---

## 7. Authentification, rôles et mineurs

| Profil | Accès |
|---|---|
| **Visiteur sans compte** | Tout le contenu public. Favoris, historique et niveau stockés sur l'appareil. |
| **Utilisateur** (Supabase Auth : lien magique par e-mail, Google) | Synchronisation, progression, Professeur IA avec quota |
| **Compte Jeune** | Rattaché à un parent (`profiles.guardian_id`), créé avec le **consentement du parent** (RGPD art. 8). Sujets `sensitivity = 'high'` masqués, pas de conversation libre avec l'IA. |
| **Rédacteur** (`staff_roles.role = 'editor'`) | Prépare les sujets dans `/redaction` |
| **Vérificateur** (`verifier`) | Valide et publie, donne le 2e avis |
| **Administrateur** (`admin`) | Registre des sources, rôles, tâches |

**Sécurité ligne par ligne (RLS)** activée sur **toutes** les tables :
- contenu publié : lisible par tous ;
- données personnelles : seulement leur propriétaire (et son parent pour un compte Jeune) ;
- tables éditoriales : seulement les rôles de l'équipe, via la fonction `has_role()` ;
- les tâches planifiées utilisent la clé de service, côté serveur uniquement.

**À la création d'un compte :** les favoris et l'historique de l'appareil sont proposés à l'import, jamais envoyés sans accord.

---

## 8. Recommandations (sans bulle de filtre)

1. **« L'essentiel » est identique pour tout le monde** : c'est un choix éditorial, pas algorithmique. C'est la meilleure protection contre l'enfermement.
2. **« Pour vous »** (autres actualités, Explorer) : score = correspondance avec les intérêts + importance + fraîcheur.
3. **Diversité imposée :** au moins **1 recommandation sur 4** vient d'une **région ou d'un domaine peu lu** par l'utilisateur (calculé depuis `reading_events`).
4. **Pas d'apprentissage automatique au MVP** : des règles SQL lisibles et explicables (« Proposé parce que vous lisez peu sur l'Océanie »).
5. Aucune donnée de lecture n'est partagée avec des tiers.

---

## 9. Intelligence artificielle

### 9.1 Usages et garde-fous

| Usage | Entrée | Sortie | Garde-fous |
|---|---|---|---|
| **Aide à la vérification** | Extraits du groupe d'articles + notes du vérificateur | Affirmations, chiffres comparés, contradictions (JSON structuré) | Simple suggestion, jamais une preuve. Validée par un humain. |
| **Variantes par niveau** | Version de référence **publiée** | Texte réécrit pour le niveau 1 à 6 | Aucun fait nouveau (vérification automatique : chaque nombre et nom propre de la variante doit exister dans la référence). Relecture obligatoire si le sujet est sensible. |
| **Traduction** | Version publiée | Même contenu, autre langue | Mêmes contrôles que les variantes. Citations originales conservées. |
| **Professeur** | Question + contenus Worldly retrouvés (recherche plein texte Postgres) | Réponse avec références | Ne répond qu'à partir des contenus fournis. Dit « je ne sais pas ». Quotas. Désactivé en mode Jeune. |

**Mise en œuvre :** SDK officiel `@anthropic-ai/sdk`, appels côté serveur uniquement, sorties structurées pour les extractions, **mise en cache du prompt** (consignes et exemples stables en tête), **API Batch** (50 % moins cher) pour les variantes non urgentes, réponses du Professeur en streaming. Chaque appel est enregistré dans `ai_usage` (modèle, jetons, coût).

### 9.2 Modèle et coût

Tarifs Anthropic au 3 novembre 2026, en dollars par million de jetons (entrée / sortie) : **Claude Opus 5.5 : 4 / 20** · Claude Sonnet 5.5 : 2 / 10 · Claude Haiku 5.5 : 0,10 / 0,50 (prompts de moins de 100 000 jetons). Lots (Batch) : −50 %. Lecture depuis le cache : environ 0,1 × le prix d'entrée.

**Modèle par défaut proposé : Claude Opus 5.5 (`claude-opus-5-5`) pour tous les usages.** Le choix d'un modèle moins cher pour certains usages est **une décision du porteur du projet**, à prendre après avoir comparé la qualité sur de vrais exemples. Les estimations ci-dessous servent à éclairer cette décision.

**Hypothèses :** 15 sujets publiés par jour · 6 niveaux · 1 langue · Professeur : 3 questions par jour et par utilisateur actif.

| Usage | Volume par mois | Jetons par appel (entrée / sortie) | Opus 5.5 | Sonnet 5.5 | Haiku 5.5 |
|---|---|---|---|---|---|
| Aide à la vérification | 450 sujets | 20 000 / 4 000 | ≈ 72 $ | ≈ 36 $ | ≈ 2 $ |
| Variantes par niveau (en lot, −50 %) | 2 700 | 3 000 / 1 200 | ≈ 49 $ | ≈ 24 $ | ≈ 1 $ |
| Chaque langue en plus (en lot) | 2 700 | 3 000 / 1 200 | ≈ 49 $ par langue | ≈ 24 $ | ≈ 1 $ |
| **Professeur, 1 000 utilisateurs actifs par jour** | 90 000 questions | 6 000 / 600 | **≈ 3 240 $** | ≈ 1 620 $ | ≈ 81 $ |

**À retenir :**
- Le contenu éditorial coûte peu (environ 120 $/mois avec Opus 5.5 pour une langue).
- **Le Professeur est le vrai poste de coût**, proportionnel au nombre d'utilisateurs. Il faut donc :
  - des **quotas** (par exemple 5 questions par jour en gratuit) ;
  - le cache des consignes ;
  - et une **décision explicite sur le modèle** à utiliser pour le Professeur, prise après des tests de qualité.
- Ces chiffres sont des **ordres de grandeur** : les vrais volumes de jetons seront mesurés dès la phase 6 (table `ai_usage`).

---

## 10. Dépendances à ajouter (et seulement celles-là)

| Paquet | Pourquoi | Phase |
|---|---|---|
| `@supabase/supabase-js`, `@supabase/ssr` | Base de données et authentification avec Next.js | 5 |
| `fast-xml-parser` | Lecture des flux RSS et Atom (pas de parseur XML intégré à Node) | 5 |
| `maplibre-gl` | Carte du monde (libre, sans clé obligatoire) | 5 |
| Contours des pays Natural Earth (domaine public, fichier de données, pas un paquet) | Carte | 5 |
| `@anthropic-ai/sdk` | IA | 6 |
| `vitest` (développement) | Tests (absents aujourd'hui, voir l'audit) | 5 |
| `@electric-sql/pglite` (développement, **déjà ajouté**) | Valider le schéma SQL sans installer Postgres (`npm run db:validate`) | 4 |

Pas de bibliothèque d'internationalisation, d'état global, d'interface ni de graphiques au départ. Les graphiques simples (PIB, croissance) seront en SVG maison, comme le radar du jeu.

---

## 11. Validation du schéma

Le fichier `supabase/migrations/0001_init.sql` a été exécuté sur une base Postgres embarquée (PGlite), avec de fausses tables `auth.users`, de faux rôles et une fausse fonction `auth.uid()` qui imitent Supabase. Script : `scripts/validate-schema.mjs`. Résultat : toutes les tables, index, fonctions et politiques RLS se créent sans erreur. Le script vérifie aussi 6 contraintes (publication impossible sans statut de vérification, niveau limité à 1-6, mode Jeune impossible sans parent ni consentement…) et 7 règles de sécurité ligne par ligne avec un vrai rôle non privilégié (un visiteur ne voit que le publié, un lecteur ne peut pas créer de sujet…). **Résultat : tout est valide** (`npm run db:validate`).

**Piège découvert par ce test :** un visiteur peut envoyer un signalement d'erreur, mais l'insertion doit se faire **sans relire la ligne** (pas de `returning`, pas de `.select()` avec supabase-js). Sinon Postgres la refuse, car le visiteur n'a pas le droit de lire les signalements. C'est noté dans le fichier SQL.

**Ce que ce test ne couvre pas :** les extensions propres à Supabase (`pg_cron`, `pg_net`) et le comportement réel des politiques RLS avec de vrais utilisateurs. Ce sera testé en phase 5, sur un vrai projet Supabase.

---

## 12. Sécurité, sauvegardes, coûts

| Sujet | Mesure |
|---|---|
| Clés | Variables d'environnement serveur (`SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `JOBS_SECRET`). Jamais de préfixe `NEXT_PUBLIC_` sur une clé secrète. |
| Tâches | En-tête `Authorization: Bearer <JOBS_SECRET>` obligatoire, sinon réponse 401 |
| Abus | Quotas par utilisateur (`ai_usage`), limite de signalements par jour |
| En-têtes | Déjà en place (`nosniff`, `DENY`, `Referrer-Policy`). Politique de sécurité du contenu (CSP) à ajouter en phase 5. |
| Sauvegardes | Supabase Pro : sauvegardes quotidiennes conservées 7 jours (⚠️ selon la page de tarifs, à confirmer). Pendant le développement : export SQL hebdomadaire. |
| Coûts | Tableau de bord interne : `ai_usage` + `provider_usage` par jour, avec une alerte au-delà d'un budget fixé |
| Hébergement | Développement : Vercel Hobby + Supabase Free (0 €). Lancement : Vercel Pro (usage commercial obligatoire ; prix à confirmer) + Supabase Pro (25 $/mois annoncés). |

Sources : [plan Hobby de Vercel](https://vercel.com/docs/plans/hobby), [tâches planifiées Vercel](https://vercel.com/docs/cron-jobs/usage-and-pricing), [tarifs Supabase](https://supabase.com/pricing).

---

## 13. Décisions qui attendent le porteur du projet

| Décision | Options | Recommandation |
|---|---|---|
| Modèle d'IA par usage | Opus 5.5 partout, ou un modèle moins cher pour certains usages | Opus 5.5 par défaut. Comparer sur de vrais sujets en phase 6 avant de changer. |
| Quota du Professeur en version gratuite | 3, 5 ou 10 questions par jour | 5 |
| Éditions de l'accueil | 2 par jour ou en continu (question ouverte de UX.md) | 2 éditions : plus faciles à vérifier |
| Compte obligatoire | Non (proposé) ou oui | Non |
| Âge du mode Jeune | Moins de 15 ans (RGPD en France) | Moins de 15 ans |
| Hébergement de production | Vercel Pro + Supabase Pro, ou autre | Garder ces choix : budget de départ d'environ 50 $/mois hors IA (à confirmer) |
