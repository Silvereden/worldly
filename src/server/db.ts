import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Client « serveur » avec la clé secrète : contourne la sécurité ligne par ligne.
// À n'utiliser que dans les tâches planifiées et le code serveur de confiance, jamais pour servir un utilisateur.
let admin: SupabaseClient | null = null;

export function adminDb(): SupabaseClient {
  if (admin) return admin;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Configuration Supabase manquante (.env.local)");
  admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}
