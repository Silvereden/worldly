// Enregistre une copie de secours des données Wikidata (pays, dirigeants) dans src/data/snapshots.
// Le serveur doit tourner (port 3001). Usage : node scripts/snapshot.mjs [http://localhost:3001]
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { loadEnv, root } from "./lib/env.mjs";

const base = process.argv[2] ?? "http://localhost:3001";
const env = loadEnv();
const res = await fetch(`${base}/api/jobs/snapshot`, { method: "POST", headers: { Authorization: `Bearer ${env.JOBS_SECRET}` } });
const body = await res.json();
for (const [key, file] of [["details", "country-details.json"], ["leaders", "leaders.json"]]) {
  const part = body[key];
  if (part?.data && Object.keys(part.data).length) {
    await writeFile(join(root, "src", "data", "snapshots", file), JSON.stringify(part));
    console.log(`✓ ${file} enregistré (${Array.isArray(part.data) ? part.data.length : Object.keys(part.data).length} éléments)`);
  } else console.log(`✗ ${file} non mis à jour : ${part?.error ?? "réponse vide"}`);
}
