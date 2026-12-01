-- ============================================================================
-- Worldly — schéma initial (phase 4). Voir docs/ARCHITECTURE.md §4.
-- Cible : Postgres 15+ sur Supabase. Validé localement par scripts/validate-schema.mjs.
-- Conventions : identifiants uuid ou bigint, horodatages timestamptz, langues ISO 639-1,
-- pays ISO 3166-1 alpha-2 en majuscules, identifiants Wikidata dans les colonnes « qid ».
-- ============================================================================

-- ─── Types ──────────────────────────────────────────────────────────────────
create type region_code as enum (
  'north_africa', 'sub_saharan_africa', 'western_europe', 'eastern_europe',
  'north_america', 'central_america', 'south_america', 'middle_east',
  'east_asia', 'south_asia', 'southeast_asia', 'central_asia', 'oceania'
);
create type news_domain as enum (
  'international_politics', 'geopolitics', 'economy', 'conflicts_diplomacy', 'environment_climate',
  'science_medicine', 'technology_ai', 'society_education', 'culture_arts', 'sport'
);
create type outlet_type as enum (
  'news_agency', 'private_media', 'public_media', 'state_media', 'partisan_media',
  'institution', 'primary_source', 'fact_checker', 'social_account'
);
create type reliability_level as enum ('high', 'good', 'mixed', 'low', 'unrated');
create type access_method as enum ('rss', 'api', 'license', 'manual', 'embed');
create type verification_status as enum ('verified', 'partially_verified', 'unconfirmed', 'corrected', 'retracted');
create type story_state as enum ('draft', 'in_review', 'awaiting_second_review', 'published', 'archived');
create type sensitivity_level as enum ('normal', 'high');
create type claim_type as enum ('fact', 'analysis', 'opinion', 'uncertain');
create type evidence_stance as enum ('supports', 'contradicts', 'context');
create type staff_role as enum ('editor', 'verifier', 'admin');
create type variant_status as enum ('draft', 'approved', 'rejected');
create type subject_kind as enum ('story', 'country', 'person', 'daily_fact', 'topic');

-- ─── Fonctions utilitaires ──────────────────────────────────────────────────
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ═══ 1. RÉFÉRENTIEL ═════════════════════════════════════════════════════════
create table regions (
  code        region_code primary key,
  name_fr     text not null,
  name_en     text not null,
  sort_order  smallint not null
);

create table countries (
  iso2        char(2) primary key check (iso2 = upper(iso2)),
  qid         text unique,
  region      region_code not null references regions(code),
  name_fr     text not null,
  name_en     text not null,
  names       jsonb not null default '{}'::jsonb,  -- autres langues et variantes (pour la détection dans les articles)
  capitals    text[] not null default '{}',
  is_un_member boolean not null default true,
  updated_at  timestamptz not null default now()
);

-- Organisations internationales (ONU, UA, UE, OTAN…), pour les dirigeants d'organisations
create table organizations (
  id          bigint generated always as identity primary key,
  qid         text unique,
  name_fr     text not null,
  name_en     text not null,
  acronym     text
);

-- Chaque chiffre d'une fiche pays : valeur + année + source (ARCHITECTURE §4)
create table country_facts (
  id          bigint generated always as identity primary key,
  country     char(2) not null references countries(iso2) on delete cascade,
  key         text not null,                  -- 'population', 'gdp_usd', 'gdp_growth', 'life_expectancy'…
  value_num   numeric,
  value_text  text,
  unit        text,
  year        smallint,
  source_name text not null,                  -- 'Banque mondiale', 'FMI', 'Wikidata'…
  source_url  text not null,
  retrieved_at timestamptz not null default now(),
  check (value_num is not null or value_text is not null),
  unique (country, key, year, source_name)
);

create table people (
  id          bigint generated always as identity primary key,
  qid         text unique,
  name        text not null,
  image_url   text,
  image_license text,
  image_author text,
  birth_date  date,
  summary     jsonb not null default '{}'::jsonb,  -- {"fr": "...", "en": "..."} — résumé sourcé
  summary_source_url text,
  updated_at  timestamptz not null default now()
);

-- Fonctions occupées (période) : les dirigeants actuels sont ceux sans end_date
create table offices (
  id          bigint generated always as identity primary key,
  person_id   bigint not null references people(id) on delete cascade,
  country     char(2) references countries(iso2),
  organization_id bigint references organizations(id),
  role        text not null check (role in ('head_of_state', 'head_of_government', 'monarch', 'org_head', 'other')),
  title       text not null,                   -- intitulé exact (« Président de la République »…)
  start_date  date,
  end_date    date,
  party       text,
  party_qid   text,
  source_url  text not null,
  verified_at timestamptz not null default now(),
  check (country is not null or organization_id is not null),
  check (end_date is null or start_date is null or end_date >= start_date)
);
create index offices_current_idx on offices (country) where end_date is null;

-- ═══ 2. REGISTRE DES SOURCES ════════════════════════════════════════════════
create table outlets (
  id              bigint generated always as identity primary key,
  name            text not null,
  homepage        text not null unique,
  country         char(2) references countries(iso2),
  region          region_code references regions(code),       -- null = international
  languages       text[] not null default '{}',
  domains         news_domain[] not null default '{}',
  type            outlet_type not null,
  owner_group     text,                       -- sert à l'analyse d'indépendance (même propriétaire = même origine)
  state_controlled_by char(2) references countries(iso2),     -- pays qui contrôle le média, si média d'État
  reliability     reliability_level not null default 'unrated',
  reliability_notes text,                     -- justification documentée (critères SOURCES.md §9)
  terms_url       text,
  terms_summary   text,                       -- ce que les conditions autorisent (titre, extrait, lien…)
  usable_as_independent boolean not null default true,
  active          boolean not null default true,
  last_reviewed_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table feeds (
  id              bigint generated always as identity primary key,
  outlet_id       bigint not null references outlets(id) on delete cascade,
  url             text not null unique,
  method          access_method not null default 'rss',
  lang            text not null,
  section         text,                       -- 'world', 'africa'…
  active          boolean not null default true,
  etag            text,
  last_modified   text,
  last_fetched_at timestamptz,
  last_ok_at      timestamptz,
  consecutive_failures smallint not null default 0,
  last_error      text
);

-- Historique des évaluations de fiabilité (qui a évalué, quand, sur quelle base)
create table outlet_reviews (
  id              bigint generated always as identity primary key,
  outlet_id       bigint not null references outlets(id) on delete cascade,
  reviewer        uuid not null,
  reliability     reliability_level not null,
  criteria        jsonb not null,             -- {"ownership": "...", "corrections_policy": "...", "rsf_score": ...}
  evidence_urls   text[] not null default '{}',
  created_at      timestamptz not null default now()
);

-- ═══ 3. COLLECTE (titre + court extrait + lien, conservés 90 jours) ═════════
create table raw_items (
  id              bigint generated always as identity primary key,
  feed_id         bigint not null references feeds(id) on delete cascade,
  outlet_id       bigint not null references outlets(id) on delete cascade,
  url             text not null,
  url_hash        text not null unique,       -- empreinte de l'URL canonique (dédoublonnage)
  title           text not null,
  excerpt         text,                       -- court extrait fourni par le flux, jamais l'article
  lang            text,
  published_at    timestamptz,
  fetched_at      timestamptz not null default now(),
  wire_agency     text,                       -- 'AFP', 'Reuters', 'AP'… si mentionnée
  title_shingles  text[],                     -- pour la similarité (analyse des reprises)
  search          tsvector generated always as (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(excerpt, ''))) stored
);
create index raw_items_published_idx on raw_items (published_at desc);
create index raw_items_search_idx on raw_items using gin (search);

create table raw_item_countries (
  item_id         bigint not null references raw_items(id) on delete cascade,
  country         char(2) not null references countries(iso2),
  primary key (item_id, country)
);

-- ═══ 4. REGROUPEMENT PAR ÉVÉNEMENT ══════════════════════════════════════════
create table event_clusters (
  id              bigint generated always as identity primary key,
  label           text not null,
  first_seen_at   timestamptz not null default now(),
  last_seen_at    timestamptz not null default now(),
  item_count      integer not null default 0,
  independent_origins integer not null default 0,
  region_count    integer not null default 0,
  countries       char(2)[] not null default '{}',
  status          text not null default 'candidate' check (status in ('candidate', 'used', 'dismissed', 'merged')),
  merged_into     bigint references event_clusters(id)
);

create table cluster_items (
  cluster_id      bigint not null references event_clusters(id) on delete cascade,
  item_id         bigint not null references raw_items(id) on delete cascade,
  origin_group    text not null,              -- 'wire:AFP', 'owner:Groupe X', 'item:123'… (même valeur = même origine)
  added_by        text not null default 'auto' check (added_by in ('auto', 'human')),
  primary key (cluster_id, item_id)
);

-- ═══ 5. ÉDITORIAL ═══════════════════════════════════════════════════════════
create table stories (
  id              bigint generated always as identity primary key,
  slug            text not null unique,
  cluster_id      bigint references event_clusters(id),
  state           story_state not null default 'draft',
  verification    verification_status,
  sensitivity     sensitivity_level not null default 'normal',
  domain          news_domain not null,
  regions         region_code[] not null default '{}',
  countries       char(2)[] not null default '{}',
  event_date      date,
  event_place     text,
  importance      smallint not null default 0 check (importance between 0 and 100),
  edition_date    date,                       -- édition de l'accueil (matin/soir) si ce choix est retenu
  reference_lang  text not null default 'fr',
  current_revision_id bigint,                 -- clé étrangère ajoutée après story_revisions
  published_at    timestamptz,
  verified_at     timestamptz,                -- dernière vérification (affichée au public)
  created_by      uuid,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (state <> 'published' or (verification is not null and verified_at is not null and current_revision_id is not null))
);
create index stories_published_idx on stories (published_at desc) where state = 'published';

-- Chaque version d'une fiche est conservée (une correction = une nouvelle version)
create table story_revisions (
  id              bigint generated always as identity primary key,
  story_id        bigint not null references stories(id) on delete cascade,
  version         integer not null,
  lang            text not null,
  title           text not null,
  summary         text not null,
  context         text,
  actors          jsonb not null default '[]'::jsonb,   -- [{"name": "...", "person_id": 1, "country": "KE", "role": "..."}]
  consequences    text,                                  -- toujours présenté comme analyse
  uncertainties   text,
  author          uuid,
  created_at      timestamptz not null default now(),
  unique (story_id, version)
);
alter table stories add constraint stories_current_revision_fk
  foreign key (current_revision_id) references story_revisions(id);

-- Affirmations d'une version, typées (fait, analyse, opinion, incertain)
create table story_claims (
  id              bigint generated always as identity primary key,
  revision_id     bigint not null references story_revisions(id) on delete cascade,
  position        smallint not null,
  text            text not null,
  type            claim_type not null,
  status          verification_status not null default 'unconfirmed',
  unique (revision_id, position)
);

-- Preuves : un article collecté OU une source primaire. Jamais un contenu généré par l'IA.
create table claim_evidence (
  id              bigint generated always as identity primary key,
  claim_id        bigint not null references story_claims(id) on delete cascade,
  item_id         bigint references raw_items(id) on delete set null,
  primary_url     text,
  primary_label   text,
  stance          evidence_stance not null,
  note            text,
  added_by        uuid,
  created_at      timestamptz not null default now(),
  check (item_id is not null or primary_url is not null)
);

-- Sources affichées au public (survivent à la purge des raw_items : copie des champs utiles)
create table story_sources (
  id              bigint generated always as identity primary key,
  story_id        bigint not null references stories(id) on delete cascade,
  outlet_id       bigint references outlets(id),
  item_id         bigint references raw_items(id) on delete set null,
  url             text not null,
  title           text not null,
  lang            text,
  published_at    timestamptz,
  origin_group    text not null,
  is_independent  boolean not null,
  is_primary      boolean not null default false,
  unique (story_id, url)
);

create table reviews (
  id              bigint generated always as identity primary key,
  story_id        bigint not null references stories(id) on delete cascade,
  revision_id     bigint not null references story_revisions(id),
  reviewer        uuid not null,
  decision        text not null check (decision in ('approve', 'request_changes', 'reject')),
  proposed_status verification_status,
  is_second_review boolean not null default false,
  notes           text,
  created_at      timestamptz not null default now()
);

create table corrections (
  id              bigint generated always as identity primary key,
  story_id        bigint not null references stories(id) on delete cascade,
  from_revision_id bigint references story_revisions(id),
  to_revision_id  bigint not null references story_revisions(id),
  description     text not null,               -- affiché au public
  created_by      uuid not null,
  created_at      timestamptz not null default now()
);

create table error_reports (
  id              bigint generated always as identity primary key,
  subject_type    subject_kind not null,
  subject_id      bigint not null,
  kind            text not null check (kind in ('fact', 'number', 'date', 'source', 'translation', 'other')),
  message         text not null check (length(message) between 5 and 2000),
  reporter        uuid,                        -- null si signalement anonyme
  status          text not null default 'open' check (status in ('open', 'accepted', 'rejected')),
  handled_by      uuid,
  created_at      timestamptz not null default now()
);

-- ═══ 6. CONTENUS DÉRIVÉS (niveaux, langues, quotidien) ══════════════════════
create table content_variants (
  id              bigint generated always as identity primary key,
  subject_type    subject_kind not null,
  subject_id      bigint not null,
  source_revision_id bigint references story_revisions(id) on delete cascade,  -- pour les fiches actualité
  level           smallint not null check (level between 1 and 6),
  lang            text not null,
  source_lang     text not null,
  body            jsonb not null,               -- mêmes rubriques que la référence
  model           text,                         -- null si écrit par un humain
  status          variant_status not null default 'draft',
  approved_by     uuid,
  created_at      timestamptz not null default now(),
  unique (subject_type, subject_id, source_revision_id, level, lang)
);

create table daily_facts (
  id              bigint generated always as identity primary key,
  publish_date    date unique,
  domain          text not null,
  region          region_code references regions(code),
  body            jsonb not null,               -- {"fr": "...", "en": "..."}
  source_name     text not null,
  source_url      text not null,
  license         text,                         -- 'CC BY-SA 4.0'…
  status          variant_status not null default 'draft',
  created_at      timestamptz not null default now()
);

create table on_this_day (
  day             date not null,                -- seuls le mois et le jour comptent ; l'année est fixée à 2000
  lang            text not null,
  items           jsonb not null,               -- [{"year": 1966, "text": "...", "region": "...", "source_url": "..."}]
  source          text not null default 'Wikimedia',
  fetched_at      timestamptz not null default now(),
  primary key (day, lang)
);

-- ═══ 7. UTILISATEURS ════════════════════════════════════════════════════════
create table profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  display_name    text,
  locale          text not null default 'fr',
  default_level   smallint not null default 3 check (default_level between 1 and 6),
  youth_mode      boolean not null default false,
  guardian_id     uuid references profiles(id) on delete set null,
  guardian_consent_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (not youth_mode or (guardian_id is not null and guardian_consent_at is not null))
);

create table interests (
  user_id         uuid not null references profiles(id) on delete cascade,
  kind            text not null check (kind in ('domain', 'region', 'country')),
  value           text not null,
  primary key (user_id, kind, value)
);

create table staff_roles (
  user_id         uuid not null references auth.users(id) on delete cascade,
  role            staff_role not null,
  granted_by      uuid,
  granted_at      timestamptz not null default now(),
  primary key (user_id, role)
);

create table favorites (
  user_id         uuid not null references profiles(id) on delete cascade,
  subject_type    subject_kind not null,
  subject_id      bigint not null,
  created_at      timestamptz not null default now(),
  primary key (user_id, subject_type, subject_id)
);

-- Historique de lecture : base de la progression et de la diversité des recommandations
create table reading_events (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references profiles(id) on delete cascade,
  subject_type    subject_kind not null,
  subject_id      bigint not null,
  region          region_code,
  domain          news_domain,
  level           smallint check (level between 1 and 6),
  read_at         timestamptz not null default now()
);
create index reading_events_user_idx on reading_events (user_id, read_at desc);

-- ═══ 8. EXPLOITATION ════════════════════════════════════════════════════════
create table job_runs (
  id              bigint generated always as identity primary key,
  job             text not null,
  started_at      timestamptz not null default now(),
  finished_at     timestamptz,
  ok              boolean,
  stats           jsonb not null default '{}'::jsonb,
  error           text
);

create table ai_usage (
  id              bigint generated always as identity primary key,
  user_id         uuid references profiles(id) on delete set null,   -- null pour les tâches éditoriales
  purpose         text not null check (purpose in ('verification_assist', 'variant', 'translation', 'tutor', 'quiz')),
  model           text not null,
  input_tokens    integer not null default 0,
  cached_input_tokens integer not null default 0,
  output_tokens   integer not null default 0,
  batch           boolean not null default false,
  cost_usd        numeric(10, 5) not null default 0,
  created_at      timestamptz not null default now()
);
create index ai_usage_user_day_idx on ai_usage (user_id, created_at);

create table provider_usage (
  provider        text not null,              -- 'gdelt', 'x', 'youtube', 'worldbank'…
  day             date not null,
  calls           integer not null default 0,
  units           integer not null default 0,
  cost_usd        numeric(10, 4) not null default 0,
  primary key (provider, day)
);

-- ─── Déclencheurs ───────────────────────────────────────────────────────────
create trigger outlets_updated before update on outlets for each row execute function set_updated_at();
create trigger stories_updated before update on stories for each row execute function set_updated_at();
create trigger profiles_updated before update on profiles for each row execute function set_updated_at();

-- ─── Sécurité ligne par ligne (RLS) ─────────────────────────────────────────
-- Rôle de l'équipe éditoriale
create or replace function has_role(r staff_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff_roles where user_id = auth.uid() and (role = r or role = 'admin'))
$$;
create or replace function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff_roles where user_id = auth.uid())
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'regions','countries','organizations','country_facts','people','offices',
    'outlets','feeds','outlet_reviews','raw_items','raw_item_countries','event_clusters','cluster_items',
    'stories','story_revisions','story_claims','claim_evidence','story_sources','reviews','corrections','error_reports',
    'content_variants','daily_facts','on_this_day',
    'profiles','interests','staff_roles','favorites','reading_events',
    'job_runs','ai_usage','provider_usage'
  ] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- Référentiel et registre des sources : lecture publique, écriture équipe (les tâches utilisent la clé de service, qui contourne RLS)
create policy read_all on regions for select using (true);
create policy read_all on countries for select using (true);
create policy read_all on organizations for select using (true);
create policy read_all on country_facts for select using (true);
create policy read_all on people for select using (true);
create policy read_all on offices for select using (true);
create policy read_all on outlets for select using (true);          -- transparence : le registre est public
create policy admin_write on outlets for all using (has_role('admin')) with check (has_role('admin'));
create policy staff_read on feeds for select using (is_staff());
create policy admin_write on feeds for all using (has_role('admin')) with check (has_role('admin'));
create policy staff_all on outlet_reviews for all using (is_staff()) with check (is_staff());

-- Collecte et regroupement : équipe uniquement
create policy staff_read on raw_items for select using (is_staff());
create policy staff_read on raw_item_countries for select using (is_staff());
create policy staff_all on event_clusters for all using (is_staff()) with check (is_staff());
create policy staff_all on cluster_items for all using (is_staff()) with check (is_staff());

-- Éditorial : le public ne voit que le publié ; l'équipe voit et modifie tout
create policy public_read on stories for select using (state = 'published' or is_staff());
create policy staff_write on stories for all using (is_staff()) with check (is_staff());
create policy public_read on story_revisions for select using (
  is_staff() or exists (select 1 from stories s where s.id = story_id and s.state = 'published')
);
create policy staff_write on story_revisions for all using (is_staff()) with check (is_staff());
create policy public_read on story_claims for select using (
  is_staff() or exists (select 1 from story_revisions r join stories s on s.id = r.story_id where r.id = revision_id and s.state = 'published')
);
create policy staff_write on story_claims for all using (is_staff()) with check (is_staff());
create policy staff_all on claim_evidence for all using (is_staff()) with check (is_staff());
create policy public_read on story_sources for select using (
  is_staff() or exists (select 1 from stories s where s.id = story_id and s.state = 'published')
);
create policy staff_write on story_sources for all using (is_staff()) with check (is_staff());
create policy verifier_all on reviews for all using (has_role('verifier')) with check (has_role('verifier') and reviewer = auth.uid());
create policy staff_read on reviews for select using (is_staff());
create policy public_read on corrections for select using (true);
create policy verifier_write on corrections for insert with check (has_role('verifier'));
-- Signalements : tout le monde peut signaler (connecté ou non) ; seule l'équipe lit.
-- Important : l'insertion côté visiteur doit se faire SANS « returning » (ni .select() avec supabase-js),
-- car le visiteur n'a pas le droit de relire la ligne (constaté par scripts/validate-schema.mjs).
create policy anyone_insert on error_reports for insert with check (reporter is null or reporter = auth.uid());
create policy staff_all on error_reports for all using (is_staff()) with check (is_staff());

-- Contenus dérivés : public si approuvé
create policy public_read on content_variants for select using (status = 'approved' or is_staff());
create policy staff_write on content_variants for all using (is_staff()) with check (is_staff());
create policy public_read on daily_facts for select using ((status = 'approved' and publish_date <= current_date) or is_staff());
create policy staff_write on daily_facts for all using (is_staff()) with check (is_staff());
create policy read_all on on_this_day for select using (true);

-- Utilisateurs : chacun ses données ; un parent voit le profil de son enfant
create policy own_profile on profiles for select using (id = auth.uid() or guardian_id = auth.uid());
create policy own_profile_insert on profiles for insert with check (id = auth.uid());
create policy own_profile_update on profiles for update using (id = auth.uid() or guardian_id = auth.uid()) with check (id = auth.uid() or guardian_id = auth.uid());
create policy own_rows on interests for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_rows on favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_rows on reading_events for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_role on staff_roles for select using (user_id = auth.uid() or has_role('admin'));
create policy admin_roles on staff_roles for all using (has_role('admin')) with check (has_role('admin'));

-- Exploitation : administrateurs (lecture) ; écriture par la clé de service uniquement
create policy admin_read on job_runs for select using (has_role('admin'));
create policy admin_read on provider_usage for select using (has_role('admin'));
create policy own_or_admin on ai_usage for select using (user_id = auth.uid() or has_role('admin'));

-- ─── Données de référence : les 13 régions ──────────────────────────────────
insert into regions (code, name_fr, name_en, sort_order) values
  ('north_africa', 'Afrique du Nord', 'North Africa', 1),
  ('sub_saharan_africa', 'Afrique subsaharienne', 'Sub-Saharan Africa', 2),
  ('western_europe', 'Europe occidentale', 'Western Europe', 3),
  ('eastern_europe', 'Europe orientale', 'Eastern Europe', 4),
  ('north_america', 'Amérique du Nord', 'North America', 5),
  ('central_america', 'Amérique centrale et Caraïbes', 'Central America and the Caribbean', 6),
  ('south_america', 'Amérique du Sud', 'South America', 7),
  ('middle_east', 'Moyen-Orient', 'Middle East', 8),
  ('east_asia', 'Asie de l''Est', 'East Asia', 9),
  ('south_asia', 'Asie du Sud', 'South Asia', 10),
  ('southeast_asia', 'Asie du Sud-Est', 'Southeast Asia', 11),
  ('central_asia', 'Asie centrale', 'Central Asia', 12),
  ('oceania', 'Océanie', 'Oceania', 13);
