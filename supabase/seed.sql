-- ============================================================
-- EPS BAB-RAY-AN | Seed Data (Development / Demo)
-- ============================================================

-- Demo tenant
INSERT INTO tenants (id, name, slug, subscription_plan) VALUES
  ('00000000-0000-0000-0000-000000000001', 'EPS Bab-Ray-An', 'eps-bab-ray-an', 'professional');

-- Note: Users are created via Supabase Auth; seed maps auth users here.
-- Run after creating auth users in the dashboard or via admin API.

-- Demo users (auth IDs must be created first)
-- INSERT INTO users (id, tenant_id, email, full_name, role) VALUES
--   ('<auth-user-id>', '00000000-0000-0000-0000-000000000001', 'admin@eps.org', 'Admin User', 'admin'),
--   ('<auth-user-id>', '00000000-0000-0000-0000-000000000001', 'manager@eps.org', 'Chef de Service', 'manager'),
--   ('<auth-user-id>', '00000000-0000-0000-0000-000000000001', 'educator@eps.org', 'Éducateur Référent', 'educator'),
--   ('<auth-user-id>', '00000000-0000-0000-0000-000000000001', 'social@eps.org', 'Assistante Sociale', 'social_worker'),
--   ('<auth-user-id>', '00000000-0000-0000-0000-000000000001', 'psycho@eps.org', 'Psychologue', 'psychologist');

-- Incident categories
COMMENT ON TABLE incidents IS 'Discipline module — incident categories: violence_physical, violence_verbal, self_harm, property_damage, absconding, substance_use, rule_violation, peer_conflict, sexual_misconduct, other';

-- Severity levels guide
COMMENT ON COLUMN incidents.severity IS 'level_1: minor (educator handles) | level_2: moderate (manager+social worker) | level_3: serious (committee) | level_4: critical (emergency committee)';
