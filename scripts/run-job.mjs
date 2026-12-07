// Déclenche une tâche planifiée sur le serveur local (ou une autre adresse), avec le secret de .env.local.
// Usage : node scripts/run-job.mjs ingest [http://localhost:3001]
import { loadEnv } from "./lib/env.mjs";

const [job = "ingest", base = "http://localhost:3001"] = process.argv.slice(2);
const env = loadEnv();
const t = Date.now();
const res = await fetch(`${base}/api/jobs/${job}`, { method: "POST", headers: { Authorization: `Bearer ${env.JOBS_SECRET}` } });
console.log(`${job} → ${res.status} en ${((Date.now() - t) / 1000).toFixed(1)} s`);
console.log(JSON.stringify(await res.json(), null, 1));
