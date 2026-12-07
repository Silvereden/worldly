# Worldly — The World, Within Your Reach

Plateforme internationale de culture générale. Vision complète : [docs/CONCEPTION.md](docs/CONCEPTION.md).

## Lancer en local

```bash
npm install
npm run dev                  # http://localhost:3000 (redirige vers /fr)
npm run build && npm start   # version de production (service worker et hors ligne actifs)
```

## Ce qui fonctionne (phase 5, en cours)

| Onglet | Contenu | Données |
|---|---|---|
| **Aujourd'hui** | Le savais-tu (anecdote du jour + archive), Ce jour-là, un pays à découvrir (une région différente chaque jour) | Wikipédia (CC BY-SA), API Wikimedia |
| **Explorer** | 194 pays (recherche, filtre par région), fiches pays (repères, dirigeants, économie, présentation), dirigeants du monde, fiches dirigeants | Wikidata (CC0), Banque mondiale (CC BY 4.0), Wikipédia, Wikimedia Commons |
| **Jouer** | Le jeu en famille : 7 catégories (capitales, drapeaux, maths, sciences, culture, **dirigeants**, **animaux**), niveaux par domaine, points, récompenses | Wikidata, GBIF (via `npm run game:packs`) · stockage sur l'appareil |
| **Moi** | Favoris, thème, liste des sources | Stockage sur l'appareil |

Chaque information affiche sa source (et son année pour les chiffres). Quand les données des dirigeants sont ambiguës dans Wikidata, l'app affiche « À vérifier » au lieu de choisir.

**En coulisses (pas encore visible dans l'app) :** la collecte des articles de 50 sources de 12 régions est en place dans Supabase. Les actualités n'apparaîtront qu'après vérification humaine (espace de vérification à venir).

**Pas encore disponible :** actualités vérifiées, carte du monde, niveaux d'explication, comptes, Professeur IA.

## Configuration (Supabase)

1. Copier `.env.example` en `.env.local` et le remplir (ne jamais le commiter).
2. Appliquer dans l'éditeur SQL de Supabase, dans l'ordre, les fichiers de `supabase/migrations/`.
3. `npm run db:check` puis `npm run db:seed`.

## Commandes utiles

| Commande | Rôle |
|---|---|
| `npm run data:countries` | Met à jour la liste des pays depuis Wikidata (régions, capitales, drapeaux) |
| `npm run db:check` | Vérifie la connexion à Supabase et le schéma (sans afficher les clés) |
| `npm run db:seed` | Enregistre les 194 pays et le registre des sources dans Supabase |
| `npm run job ingest` | Lance une collecte des flux RSS (serveur démarré sur le port 3001) |
| `npm run report` | Bilan de la collecte par région, pays, langue, agence |
| `npm run snapshot` | Enregistre une copie de secours des données Wikidata (pays, dirigeants) |
| `npm run game:packs` | Régénère les questions Dirigeants et Animaux du jeu (après `npm run snapshot`) |
| `npm run db:validate` | Vérifie le schéma SQL (`supabase/migrations`) sur une base Postgres embarquée |
| `node scripts/probe-rss.mjs` | Teste les flux RSS des médias (phase 2) |
| `node scripts/probe-institutions.mjs` | Teste les API institutionnelles (phase 2) |

## Documentation

[Audit](docs/AUDIT-PHASE-1.md) · [Sources](docs/SOURCES.md) · [UX](docs/UX.md) · [Maquettes](docs/maquettes/index.html) · [Architecture](docs/ARCHITECTURE.md)
