import { after, type NextRequest } from "next/server";
import { runIngest } from "@/server/ingest/run";
import { getLive, ingestDue } from "@/server/live";

// Données du fil « En direct ». Si la dernière collecte date de plus de 10 minutes,
// une nouvelle collecte est lancée APRÈS la réponse (la page n'attend pas).
export async function GET(req: NextRequest) {
  const limit = Math.min(150, Math.max(10, Number(req.nextUrl.searchParams.get("limit")) || 80));
  try {
    const [live, due] = await Promise.all([getLive(limit), ingestDue()]);
    if (due) after(() => runIngest().catch(() => {}));
    return Response.json({ ...live, refreshing: due }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 503 });
  }
}
