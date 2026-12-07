import { timingSafeEqual } from "node:crypto";
import { runIngest } from "@/server/ingest/run";

// Tâche planifiée : collecte des flux RSS (ARCHITECTURE §6). Déclenchée par pg_cron ou une action GitHub,
// avec l'en-tête « Authorization: Bearer <JOBS_SECRET> ».
export const maxDuration = 300;

function authorized(req: Request) {
  const secret = process.env.JOBS_SECRET ?? "";
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (secret.length < 32 || given.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(secret));
}

export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "Non autorisé" }, { status: 401 });
  try {
    return Response.json(await runIngest());
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
