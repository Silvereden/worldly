-- ============================================================================
-- Droits du rôle « service_role » (utilisé par la clé secrète, côté serveur uniquement :
-- tâches de collecte, vérification, mises à jour des données).
-- Nécessaire quand le projet n'expose pas automatiquement les nouvelles tables
-- (constaté le 30/11/2026 : « permission denied for table feeds », code 42501).
-- ============================================================================
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Les tables créées plus tard (prochaines migrations) recevront automatiquement les mêmes droits.
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
alter default privileges in schema public grant select on tables to anon, authenticated;
alter default privileges in schema public grant insert, update, delete on tables to authenticated;
