-- ============================================================
-- EPS BAB-RAY-AN | Migration 002: Row Level Security (RLS)
-- Multi-tenant isolation + role-based access control
-- ============================================================

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

-- Get current user's tenant_id
CREATE OR REPLACE FUNCTION auth.tenant_id()
RETURNS UUID AS $$
  SELECT (auth.jwt() ->> 'tenant_id')::UUID;
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- Get current user's role
CREATE OR REPLACE FUNCTION auth.user_role()
RETURNS user_role AS $$
  SELECT (auth.jwt() ->> 'role')::user_role;
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- Check if user has a role at or above threshold
CREATE OR REPLACE FUNCTION auth.has_role(required_role user_role)
RETURNS BOOLEAN AS $$
  SELECT CASE
    WHEN (auth.jwt() ->> 'role')::user_role = 'admin' THEN TRUE
    WHEN (auth.jwt() ->> 'role')::user_role = 'manager' AND required_role IN ('manager', 'educator', 'social_worker', 'psychologist') THEN TRUE
    WHEN (auth.jwt() ->> 'role')::user_role = required_role THEN TRUE
    ELSE FALSE
  END;
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- Check if educator is assigned to child
CREATE OR REPLACE FUNCTION auth.is_assigned_to_child(p_child_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM children
    WHERE id = p_child_id
    AND (
      primary_educator_id = auth.uid()
      OR social_worker_id = auth.uid()
      OR psychologist_id = auth.uid()
    )
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- ============================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE children ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE sanctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE care_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE action_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE placements ENABLE ROW LEVEL SECURITY;
ALTER TABLE life_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE pvp_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE committees ENABLE ROW LEVEL SECURITY;
ALTER TABLE decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_requests ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- TENANTS POLICIES
-- ============================================================

CREATE POLICY "tenants_select_own" ON tenants
  FOR SELECT USING (id = auth.tenant_id());

CREATE POLICY "tenants_update_admin" ON tenants
  FOR UPDATE USING (id = auth.tenant_id() AND auth.user_role() = 'admin');

-- ============================================================
-- USERS POLICIES
-- ============================================================

CREATE POLICY "users_select_same_tenant" ON users
  FOR SELECT USING (tenant_id = auth.tenant_id());

CREATE POLICY "users_update_own" ON users
  FOR UPDATE USING (id = auth.uid());

CREATE POLICY "users_update_admin" ON users
  FOR UPDATE USING (tenant_id = auth.tenant_id() AND auth.user_role() = 'admin');

CREATE POLICY "users_insert_admin" ON users
  FOR INSERT WITH CHECK (tenant_id = auth.tenant_id() AND auth.user_role() = 'admin');

CREATE POLICY "users_delete_admin" ON users
  FOR DELETE USING (tenant_id = auth.tenant_id() AND auth.user_role() = 'admin');

-- ============================================================
-- CHILDREN POLICIES
-- ============================================================

-- Admins and managers: full access within tenant
CREATE POLICY "children_full_access_admin_manager" ON children
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('admin', 'manager')
  );

-- Social workers: assigned children + read all
CREATE POLICY "children_social_worker" ON children
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'social_worker'
  );

-- Educators: only assigned children
CREATE POLICY "children_educator_select" ON children
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'educator'
    AND primary_educator_id = auth.uid()
  );

-- Psychologists: assigned children
CREATE POLICY "children_psychologist_select" ON children
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'psychologist'
    AND psychologist_id = auth.uid()
  );

-- Committee members: read-only all
CREATE POLICY "children_committee_select" ON children
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'committee_member'
  );

-- ============================================================
-- INCIDENTS POLICIES
-- ============================================================

CREATE POLICY "incidents_admin_manager" ON incidents
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('admin', 'manager')
  );

CREATE POLICY "incidents_social_worker_select" ON incidents
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'social_worker'
  );

-- Educators: create + view for assigned children
CREATE POLICY "incidents_educator_insert" ON incidents
  FOR INSERT WITH CHECK (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'educator'
    AND reported_by = auth.uid()
  );

CREATE POLICY "incidents_educator_select" ON incidents
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'educator'
    AND (reported_by = auth.uid() OR assigned_to = auth.uid())
  );

CREATE POLICY "incidents_committee_select" ON incidents
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'committee_member'
    AND escalated_to_committee = TRUE
  );

-- ============================================================
-- SANCTIONS POLICIES
-- ============================================================

CREATE POLICY "sanctions_admin_manager" ON sanctions
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('admin', 'manager')
  );

CREATE POLICY "sanctions_read_social_educator" ON sanctions
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('educator', 'social_worker', 'psychologist')
  );

-- ============================================================
-- CARE LOGS POLICIES
-- ============================================================

CREATE POLICY "care_logs_admin_manager" ON care_logs
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('admin', 'manager')
  );

CREATE POLICY "care_logs_educator_own_children" ON care_logs
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'educator'
    AND (created_by = auth.uid() OR auth.is_assigned_to_child(child_id))
  );

CREATE POLICY "care_logs_social_psychologist_read" ON care_logs
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('social_worker', 'psychologist')
  );

-- ============================================================
-- PLACEMENTS POLICIES
-- ============================================================

CREATE POLICY "placements_admin_manager" ON placements
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('admin', 'manager')
  );

CREATE POLICY "placements_social_worker" ON placements
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'social_worker'
    AND (case_manager_id = auth.uid() OR social_worker_id = auth.uid())
  );

CREATE POLICY "placements_social_worker_read_all" ON placements
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'social_worker'
  );

CREATE POLICY "placements_committee_select" ON placements
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'committee_member'
  );

-- ============================================================
-- LIFE PROJECTS POLICIES
-- ============================================================

CREATE POLICY "life_projects_admin_manager" ON life_projects
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('admin', 'manager')
  );

CREATE POLICY "life_projects_social_worker" ON life_projects
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'social_worker'
  );

CREATE POLICY "life_projects_mentor" ON life_projects
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND mentor_id = auth.uid()
  );

CREATE POLICY "life_projects_committee" ON life_projects
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'committee_member'
  );

-- ============================================================
-- COMMITTEES POLICIES
-- ============================================================

CREATE POLICY "committees_admin_manager" ON committees
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('admin', 'manager')
  );

CREATE POLICY "committees_members_select" ON committees
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('social_worker', 'psychologist', 'committee_member')
  );

-- ============================================================
-- DECISIONS POLICIES
-- ============================================================

CREATE POLICY "decisions_admin_manager" ON decisions
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('admin', 'manager')
  );

CREATE POLICY "decisions_read_all_staff" ON decisions
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('social_worker', 'psychologist', 'educator', 'committee_member')
  );

-- ============================================================
-- TASKS POLICIES
-- ============================================================

CREATE POLICY "tasks_admin_manager" ON tasks
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('admin', 'manager')
  );

CREATE POLICY "tasks_own_tasks" ON tasks
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND (assigned_to = auth.uid() OR created_by = auth.uid())
  );

-- ============================================================
-- DOCUMENTS POLICIES
-- ============================================================

CREATE POLICY "documents_admin_manager" ON documents
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('admin', 'manager')
  );

CREATE POLICY "documents_non_confidential_read" ON documents
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND is_confidential = FALSE
  );

CREATE POLICY "documents_confidential_role_check" ON documents
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND is_confidential = TRUE
    AND auth.user_role() = ANY(access_roles)
  );

CREATE POLICY "documents_upload_staff" ON documents
  FOR INSERT WITH CHECK (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('admin', 'manager', 'social_worker', 'psychologist')
  );

-- ============================================================
-- NOTIFICATIONS POLICIES
-- ============================================================

CREATE POLICY "notifications_own" ON notifications
  FOR ALL USING (user_id = auth.uid());

-- ============================================================
-- ACTIVITY LOGS POLICIES
-- ============================================================

CREATE POLICY "activity_logs_admin" ON activity_logs
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'admin'
  );

CREATE POLICY "activity_logs_manager" ON activity_logs
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() = 'manager'
  );

-- ============================================================
-- COMMENTS POLICIES
-- ============================================================

CREATE POLICY "comments_tenant_access" ON comments
  FOR SELECT USING (tenant_id = auth.tenant_id());

CREATE POLICY "comments_insert_own" ON comments
  FOR INSERT WITH CHECK (
    tenant_id = auth.tenant_id()
    AND author_id = auth.uid()
  );

CREATE POLICY "comments_update_own" ON comments
  FOR UPDATE USING (author_id = auth.uid());

CREATE POLICY "comments_delete_admin" ON comments
  FOR DELETE USING (
    tenant_id = auth.tenant_id()
    AND (author_id = auth.uid() OR auth.user_role() = 'admin')
  );

-- ============================================================
-- AI REQUESTS POLICIES
-- ============================================================

CREATE POLICY "ai_requests_admin_manager" ON ai_requests
  FOR ALL USING (
    tenant_id = auth.tenant_id()
    AND auth.user_role() IN ('admin', 'manager')
  );

CREATE POLICY "ai_requests_own" ON ai_requests
  FOR SELECT USING (
    tenant_id = auth.tenant_id()
    AND requested_by = auth.uid()
  );
