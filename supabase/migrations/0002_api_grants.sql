-- ============================================================================
-- Droits d'accès de l'API Supabase (rôles « anon » = visiteur, « authenticated » = connecté).
-- Ces droits ne font qu'ouvrir la porte : chaque ligne reste filtrée par les politiques RLS de 0001.
-- Rendus explicites pour ne pas dépendre des réglages par défaut du projet
-- (option « exposer automatiquement les nouvelles tables »).
-- ============================================================================
grant usage on schema public to anon, authenticated;

-- Lecture : tout ce que les politiques RLS autorisent
grant select on all tables in schema public to anon, authenticated;

-- Écriture par un utilisateur connecté (profil, favoris, historique, et travail éditorial pour l'équipe)
grant insert, update, delete on all tables in schema public to authenticated;

-- Un visiteur peut seulement envoyer un signalement d'erreur (sans relire la ligne, voir 0001)
grant insert on error_reports to anon;

-- Fonctions utilisées par les politiques
grant execute on function has_role(staff_role), is_staff() to anon, authenticated;
