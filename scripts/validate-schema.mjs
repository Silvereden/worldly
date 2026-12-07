// Valide supabase/migrations/*.sql sur une base Postgres embarquée (PGlite),
// avec des imitations minimales de Supabase (schéma auth, auth.uid(), rôle « authenticated »).
// Usage : node scripts/validate-schema.mjs
import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const db = new PGlite();
let failures = 0;
const ok = (msg) => console.log("  ✓ " + msg);
const fail = (msg, e) => {
  failures++;
  console.log("  ✗ " + msg + (e ? " → " + e.message : ""));
};
async function expectError(label, sql) {
  try {
    await db.exec(sql);
    fail(label + " (aucune erreur levée)");
  } catch {
    ok(label);
  }
}

// ─── Imitation de Supabase ───
await db.exec(`
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create role authenticated nologin;
  create role anon nologin;
  create role service_role nologin bypassrls;
`);

// ─── Migrations ───
const dir = join(root, "supabase", "migrations");
for (const f of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
  try {
    await db.exec(await readFile(join(dir, f), "utf8"));
    ok(`migration ${f} appliquée`);
  } catch (e) {
    fail(`migration ${f}`, e);
    process.exit(1);
  }
}

const tables = (await db.query(`select count(*)::int as n from pg_tables where schemaname = 'public'`)).rows[0].n;
const noRls = (await db.query(`select tablename from pg_tables where schemaname = 'public' and not rowsecurity`)).rows;
console.log(`\n${tables} tables publiques`);
if (noRls.length) fail("tables sans RLS : " + noRls.map((r) => r.tablename).join(", ")); else ok("RLS activée sur toutes les tables");

// ─── Contraintes ───
console.log("\nContraintes :");
const U1 = "11111111-1111-1111-1111-111111111111"; // vérificateur
const U2 = "22222222-2222-2222-2222-222222222222"; // lecteur
await db.exec(`
  insert into auth.users values ('${U1}'), ('${U2}');
  insert into countries (iso2, qid, region, name_fr, name_en, capitals) values ('KE', 'Q114', 'sub_saharan_africa', 'Kenya', 'Kenya', '{Nairobi}');
  insert into outlets (name, homepage, country, region, languages, type, reliability) values ('Média test', 'https://example.org', 'KE', 'sub_saharan_africa', '{en}', 'private_media', 'good');
  insert into stories (slug, domain, regions, countries) values ('exemple-brouillon', 'economy', '{sub_saharan_africa}', '{KE}');
  insert into stories (slug, domain) values ('exemple-publie', 'economy');
  insert into story_revisions (story_id, version, lang, title, summary) values (2, 1, 'fr', 'Titre', 'Résumé');
  update stories set state = 'published', verification = 'verified', verified_at = now(), current_revision_id = 1, published_at = now() where id = 2;
  insert into staff_roles (user_id, role) values ('${U1}', 'verifier');
  insert into profiles (id) values ('${U2}');
`);
ok("insertions valides acceptées (pays, média, sujets, version, publication)");
await expectError("publication refusée sans statut de vérification", `update stories set state = 'published' where id = 1`);
await expectError("niveau 7 refusé", `insert into content_variants (subject_type, subject_id, level, lang, source_lang, body) values ('story', 2, 7, 'fr', 'fr', '{}')`);
await expectError("code pays en minuscules refusé", `insert into countries (iso2, region, name_fr, name_en) values ('fr', 'western_europe', 'France', 'France')`);
await expectError("preuve sans source refusée", `insert into story_claims (revision_id, position, text, type) values (1, 1, 'Affirmation', 'fact'); insert into claim_evidence (claim_id, stance) values (1, 'supports')`);
await expectError("mode Jeune refusé sans parent ni consentement", `update profiles set youth_mode = true where id = '${U2}'`);
await expectError("fonction dont la fin précède le début refusée", `insert into people (name) values ('X'); insert into offices (person_id, country, role, title, start_date, end_date, source_url) values (1, 'KE', 'other', 'Test', '2025-01-01', '2024-01-01', 'https://example.org')`);

// ─── RLS avec un vrai rôle non privilégié ───
console.log("\nSécurité ligne par ligne :");
// Les droits viennent de la migration 0002 ; seul le schéma « auth » imité doit être ouvert ici.
await db.exec(`grant usage on schema auth to authenticated, anon; grant execute on all functions in schema auth to authenticated, anon;`);
async function asUser(uid, sql) {
  await db.exec(`set role ${uid ? "authenticated" : "anon"}; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
  try {
    return (await db.query(sql)).rows;
  } finally {
    await db.exec(`reset role;`);
  }
}
const anonStories = await asUser(null, `select slug from stories`);
if (anonStories.length === 1 && anonStories[0].slug === "exemple-publie") ok("un visiteur ne voit que le sujet publié"); else fail(`visiteur : ${JSON.stringify(anonStories)}`);
const staffStories = await asUser(U1, `select slug from stories`);
if (staffStories.length === 2) ok("le vérificateur voit aussi les brouillons"); else fail(`vérificateur : ${staffStories.length} sujets`);
const readerItems = await asUser(U2, `select count(*)::int as n from feeds`);
if (readerItems[0].n === 0) ok("un lecteur ne voit pas les flux internes"); else fail("un lecteur voit les flux");
const otherProfile = await asUser(U2, `select id from profiles where id = '${U1}'`);
if (otherProfile.length === 0) ok("un lecteur ne voit pas le profil des autres"); else fail("profil d'autrui visible");
try {
  await asUser(U2, `insert into stories (slug, domain) values ('pirate', 'sport')`);
  fail("un lecteur a pu créer un sujet");
} catch {
  ok("un lecteur ne peut pas créer de sujet");
}
try {
  // Sans « returning » : un visiteur n'a pas le droit de relire les signalements (voir le commentaire dans le SQL).
  await asUser(null, `insert into error_reports (subject_type, subject_id, kind, message) values ('story', 2, 'fact', 'Le chiffre semble faux')`);
  ok("un visiteur peut signaler une erreur");
} catch (e) {
  fail("signalement anonyme refusé", e);
}
const reportsSeen = await asUser(U2, `select count(*)::int as n from error_reports`);
if (reportsSeen[0].n === 0) ok("un lecteur ne voit pas les signalements"); else fail("signalements visibles par un lecteur");

// Rôle serveur (clé secrète) : doit pouvoir lire et écrire les tables internes (migration 0003)
try {
  await db.exec(`set role service_role; insert into job_runs (job) values ('test'); select count(*) from feeds; reset role;`);
  ok("le rôle serveur peut lire et écrire les tables internes");
} catch (e) {
  await db.exec("reset role");
  fail("rôle serveur", e);
}

console.log(failures ? `\n${failures} échec(s)` : "\nTout est valide.");
process.exit(failures ? 1 : 0);
