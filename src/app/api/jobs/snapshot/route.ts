import { timingSafeEqual } from "node:crypto";
import { fetchCountryDetails, fetchLeaders } from "@/server/data/wikidata";

// Renvoie les données Wikidata fraîches (pays, dirigeants) pour enregistrer une copie de secours
// (scripts/snapshot.mjs). Protégé par JOBS_SECRET.
export const maxDuration = 300;

function authorized(req: Request) {
  const secret = process.env.JOBS_SECRET ?? "";
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  return secret.length >= 32 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
}

export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "Non autorisé" }, { status: 401 });
  const fetchedAt = new Date().toISOString();
  const [details, leaders] = await Promise.allSettled([fetchCountryDetails(), fetchLeaders()]);
  return Response.json({
    details: details.status === "fulfilled" ? { fetchedAt, data: details.value } : { error: String(details.reason) },
    leaders: leaders.status === "fulfilled" ? { fetchedAt, data: leaders.value } : { error: String(leaders.reason) },
  });
}
