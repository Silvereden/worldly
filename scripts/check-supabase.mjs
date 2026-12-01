// Vérifie la connexion au projet Supabase et la présence du schéma, sans afficher aucune clé.
// Usage : node scripts/check-supabase.mjs
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let env = {};
try {
  const raw = await readFile(join(root, ".env.local"), "utf8");
  env = Object.fromEntries(
    raw.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("#") && l.includes("=")).map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    }),
  );
} catch {
  console.log("✗ Fichier .env.local introuvable dans le dossier worldly/ (copier .env.example).");
  process.exit(1);
}

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const pub = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = env.SUPABASE_SECRET_KEY;
let failures = 0;
const ok = (m) => console.log("✓ " + m);
const ko = (m) => (failures++, console.log("✗ " + m));

// Variables présentes et au bon format (sans jamais les afficher)
if (/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url ?? "")) ok("Adresse du projet au bon format");
else ko("NEXT_PUBLIC_SUPABASE_URL manquante ou mal formée (attendu : https://xxxx.supabase.co)");
if (pub) ok(`Clé publique présente (${pub.startsWith("sb_publishable_") ? "nouveau format" : "ancien format"})`);
else ko("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY manquante");
if (secret) ok(`Clé secrète présente (${secret.startsWith("sb_secret_") ? "nouveau format" : "ancien format"})`);
else ko("SUPABASE_SECRET_KEY manquante");
if ((env.JOBS_SECRET ?? "").length >= 32) ok("JOBS_SECRET présent (32 caractères ou plus)");
else ko("JOBS_SECRET manquant ou trop court (32 caractères minimum)");
if (failures) process.exit(1);

const base = url.replace(/\/$/, "") + "/rest/v1";
const headers = (key) => ({ apikey: key, Authorization: `Bearer ${key}` });

// 1. Lecture publique : les 13 régions (table créée par le schéma, lisible par tous)
const r1 = await fetch(`${base}/regions?select=code`, { headers: headers(pub) });
if (r1.status === 200) {
  const rows = await r1.json();
  if (rows.length === 13) ok("Schéma appliqué : les 13 régions sont présentes");
  else ko(`Schéma incomplet : ${rows.length} régions au lieu de 13`);
} else if (r1.status === 404) {
  ko("La table « regions » n'existe pas : le schéma n'a pas encore été appliqué (étape 4).");
} else {
  ko(`Lecture publique refusée (code ${r1.status}) : vérifier l'adresse et la clé publique.`);
}

// 2. La sécurité ligne par ligne bloque bien la clé publique sur les tables internes
const r2 = await fetch(`${base}/feeds?select=id&limit=1`, { headers: headers(pub) });
if (r2.status === 200 && (await r2.json()).length === 0) ok("Sécurité : la clé publique ne voit pas les flux internes");
else if (r2.status !== 404) ko(`Sécurité inattendue sur « feeds » avec la clé publique (code ${r2.status})`);

// 3. La clé secrète fonctionne (accès serveur)
const r3 = await fetch(`${base}/feeds?select=id&limit=1`, { headers: headers(secret) });
if (r3.status === 200) ok("Clé secrète valide (accès serveur)");
else ko(`Clé secrète refusée (code ${r3.status})`);

console.log(failures ? `\n${failures} problème(s).` : "\nConnexion à Supabase prête.");
process.exit(failures ? 1 : 0);
