# Worldly — Audit de la phase 1

> Date : 30 novembre 2026. Périmètre : tout le dossier `worldly/`, avant toute modification liée au cahier des charges général.

## 1. Résumé

Le dépôt contient **une seule fonctionnalité réelle : le jeu en famille**, qui fonctionne et a été testé dans le navigateur (mobile et ordinateur, clair et sombre, hors ligne). Il n'y a **ni actualités, ni encyclopédie, ni base de données serveur, ni comptes, ni IA**. Le socle technique (Next.js 16, TypeScript, Tailwind, PWA) est sain et réutilisable, mais la structure de l'application (un seul écran piloté par l'état, textes en français codés en dur, données sur l'appareil) devra évoluer avant d'accueillir les quatre onglets.

| Vérification | Résultat |
|---|---|
| Compilation de production (`next build`) | ✅ Réussie |
| Types TypeScript (`tsc --noEmit`) | ✅ Aucune erreur |
| Lint (`eslint`) | ✅ Aucune erreur |
| Vulnérabilités des dépendances (`npm audit`) | ✅ 0 |
| Tests automatisés | ❌ Aucun |
| Historique git | ⚠️ Un seul commit (celui de création du projet). **Tout le jeu est non commité** (21 fichiers ou dossiers). |

## 2. Ce qui fonctionne (et a été testé)

| Fonctionnalité | Fichiers | Testé |
|---|---|---|
| Profils famille stockés sur l'appareil (pseudo, avatar, âge, adulte ou enfant) | `src/lib/store.ts`, `src/components/MemberForm.tsx` | ✅ |
| Niveau par domaine et par joueur, ajusté après chaque réponse (note de type Elo) | `src/lib/skills.ts` | ✅ |
| Partie de découverte (5 questions par domaine) | `src/components/Game.tsx` | ✅ |
| Partie tour par tour, Question bonus, séries, bonus de niveau, badges | `Game.tsx`, `src/lib/scoring.ts` | ✅ |
| Questions de capitales et de drapeaux (194 pays, Wikidata) | `src/lib/questions/countries.ts`, `scripts/*` | ✅ |
| Questions de maths générées par le code | `src/lib/questions/math.ts` | ✅ |
| 60 questions de sciences et de culture avec source | `src/data/bank.ts` | ✅ Affichage. ⚠️ Contenu non relu par un humain |
| Trésor de famille, récompenses définies par les parents | `src/components/Family.tsx` | ✅ |
| Lecture vocale, thème clair/sombre/auto | `src/lib/speech.ts`, `layout.tsx` | ✅ Thème. ⚠️ Voix non écoutée (pas de son dans l'environnement de test) |
| PWA : manifeste, icônes, service worker, jeu hors ligne (194 drapeaux en cache) | `public/sw.js`, `src/app/manifest.ts` | ✅ Sur ordinateur. ❌ Pas testé sur iPhone ni Android |

## 3. Éléments réutilisables pour la vision complète

| Élément | Réutilisation prévue |
|---|---|
| `scripts/fetch-countries.mjs` + `countries.rq` (requête Wikidata) | Point de départ des **fiches pays** (à enrichir : langues, monnaie, régime, PIB, dirigeants). |
| `public/flags/` (194 drapeaux, licence MIT) | Fiches pays, carte du monde, jeu. |
| Système de design (`globals.css`, `ui.tsx`) | Base du design de toute l'app : couleurs, typographies, cartes, boutons, thème. |
| Échelle de niveaux et logique d'ajustement (`skills.ts`) | Peut servir aux **évaluations facultatives** du système d'apprentissage adaptatif. |
| Service worker | À adapter pour plusieurs pages et pour les contenus d'actualité. |
| Règle « réponse sourcée ou rien » de la banque de questions | Même principe à généraliser aux contenus éditoriaux. |

## 4. Problèmes et dettes techniques identifiés

| # | Problème | Gravité | Conséquence | Correction proposée |
|---|---|---|---|---|
| 1 | **Rien n'est commité** | Haute | Le travail peut être perdu, aucune trace des changements | Premier commit avant toute modification (phase 5 au plus tard, idéalement maintenant) |
| 2 | **Application à une seule page** : la navigation passe par l'état React, pas par des adresses (`/`, `/explorer`, `/pays/fr`…) | Haute | Impossible de partager le lien d'un article ou d'une fiche, pas d'indexation par les moteurs de recherche, bouton « retour » du téléphone inopérant | Passer aux routes de Next.js (App Router) : `/` (Aujourd'hui), `/explorer`, `/jouer`, `/moi`, puis `/actu/[slug]`, `/pays/[iso]`, etc. Le jeu devient la route `/jouer` sans changer sa logique. |
| 3 | **Textes en français codés en dur**, pas de gestion des langues ni du sens de lecture | Haute | Le cahier des charges exige une app multilingue avec l'arabe (droite à gauche) | Mettre en place la gestion des langues dès la phase 5, avant d'écrire de nouveaux écrans (fichiers de traduction, attribut `dir`, propriétés CSS logiques). |
| 4 | **Aucune base de données serveur** : tout est dans le `localStorage` de l'appareil | Moyenne (normal pour le jeu, bloquant pour le reste) | Pas de comptes, pas de synchronisation, pas d'actualités partagées | Supabase en phase 4/5. Le jeu garde son mode « sans compte » et pourra se synchroniser plus tard. |
| 5 | **Aucun test automatisé** | Moyenne | Régressions possibles sur la logique de niveaux et de points | Ajouter des tests unitaires pour `skills.ts`, `scoring.ts`, les générateurs de questions, puis des tests de parcours. |
| 6 | Les 60 questions de sciences et de culture ont été **rédigées avec l'IA et non relues** | Moyenne | Contraire à l'exigence de fiabilité | Relecture humaine avant publication (statut « à relire » déjà indiqué dans le fichier). |
| 7 | **Les 194 drapeaux (1,6 Mo) sont préchargés** à la première visite | Faible | Consommation de données mobiles | Les précharger seulement à l'ouverture de l'onglet Jouer. |
| 8 | `flag-icons` est une dépendance d'exécution alors qu'elle ne sert qu'au script de copie | Faible | Paquet inutile en production | La déplacer dans `devDependencies`. |
| 9 | Après le premier membre ajouté, l'accueil s'affiche directement sans proposer d'en ajouter d'autres | Faible (UX) | Parcours d'arrivée moins fluide | Écran « Ajouter un autre membre / Commencer ». |
| 10 | Le thème et la configuration `.claude/launch.json` existent en double (dossier parent et `worldly/`) | Faible | Confusion pour lancer l'aperçu | Garder une seule configuration. |
| 11 | `docs/CONCEPTION.md` (v2) place le jeu au centre | Haute (documentaire) | Contredit la vision du cahier des charges | **Corrigé dans cette phase** (v3). |

## 5. Dépendances

| Paquet | Version | Rôle | Remarque |
|---|---|---|---|
| next | 16.4.6 | Cadre de l'application | Version récente : `cacheComponents` et `partialPrefetching` activés par le modèle de projet. Lire `node_modules/next/dist/docs/` avant d'utiliser une API (rappel dans `AGENTS.md`). |
| react / react-dom | 19.3.0 | Interface | — |
| tailwindcss + @tailwindcss/turbopack | 4.3.3 | Styles | — |
| flag-icons | 7.6.0 | Drapeaux SVG (MIT) | À passer en dépendance de développement (§4, n° 8). |
| typescript, eslint, eslint-config-next, @types/* | — | Outils | — |

Aucune dépendance superflue n'a été ajoutée pour le jeu (pas de bibliothèque d'état, de graphiques ni de cartes).

## 6. Base de données

**Il n'existe pas encore de base de données serveur.** Le schéma SQL de la v2 de la conception n'a jamais été créé. Le seul stockage réel est le `localStorage` du navigateur, avec une clé versionnée (`worldly:v1`) qui contient la famille, les membres, leurs niveaux, les points, les récompenses et l'historique des parties. Le schéma complet (actualités, sources, vérifications, pays, dirigeants, utilisateurs, langues) sera défini en **phase 4**.

## 7. Recommandations avant la phase 2

1. **Commiter l'état actuel** pour ne rien perdre : c'est la seule action urgente.
2. Ne pas modifier le code du jeu avant la phase 5. Il sera déplacé tel quel dans l'onglet Jouer.
3. Passer à la phase 2 (audit des sources). C'est elle qui décidera de ce que l'onglet Aujourd'hui pourra réellement afficher et à quel coût.
