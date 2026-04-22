-- ============================================================
-- EPS BAB-RAY-AN | NGO Children Care SaaS
-- Migration 001: Core Schema
-- ============================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE user_role AS ENUM (
  'admin',
  'manager',
  'educator',
  'social_worker',
  'psychologist',
  'committee_member'
);

CREATE TYPE gender AS ENUM ('male', 'female', 'other');

CREATE TYPE child_status AS ENUM (
  'intake',
  'active',
  'placed',
  'pvp_active',
  'exited',
  'transferred',
  'suspended'
);

CREATE TYPE incident_severity AS ENUM ('level_1', 'level_2', 'level_3', 'level_4');

CREATE TYPE incident_status AS ENUM (
  'open',
  'under_review',
  'pending_committee',
  'sanctioned',
  'closed',
  'appealed'
);

CREATE TYPE sanction_type AS ENUM (
  'verbal_warning',
  'written_warning',
  'educational_task',
  'privilege_restriction',
  'community_service',
  'suspension',
  'committee_referral'
);

CREATE TYPE placement_status AS ENUM (
  'pending_intake',
  'documents_requested',
  'under_evaluation',
  'pending_committee',
  'approved',
  'in_placement',
  'post_placement',
  'closed'
);

CREATE TYPE placement_type AS ENUM (
  'family_reunification',
  'foster_family',
  'group_home',
  'independent_living',
  'institution',
  'emergency_shelter'
);

CREATE TYPE pvp_status AS ENUM (
  'draft',
  'active',
  'on_track',
  'at_risk',
  'completed',
  'abandoned'
);

CREATE TYPE exit_scenario AS ENUM (
  'employment',
  'studies',
  'apprenticeship',
  'family_reintegration',
  'independent_living',
  'transfer',
  'other'
);

CREATE TYPE committee_type AS ENUM (
  'disciplinary',
  'placement',
  'pvp',
  'emergency'
);

CREATE TYPE committee_status AS ENUM (
  'scheduled',
  'in_progress',
  'completed',
  'cancelled'
);

CREATE TYPE decision_status AS ENUM (
  'pending',
  'approved',
  'rejected',
  'deferred',
  'appealed'
);

CREATE TYPE task_status AS ENUM (
  'todo',
  'in_progress',
  'blocked',
  'done',
  'cancelled'
);

CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high', 'urgent');

CREATE TYPE document_type AS ENUM (
  'incident_report',
  'sanction_letter',
  'evaluation',
  'social_report',
  'psychological_report',
  'placement_dossier',
  'committee_pv',
  'pvp_document',
  'exit_report',
  'identity_document',
  'medical_record',
  'other'
);

CREATE TYPE log_action AS ENUM (
  'create',
  'update',
  'delete',
  'view',
  'export',
  'approve',
  'reject',
  'escalate',
  'assign',
  'comment',
  'generate_document',
  'status_change'
);

CREATE TYPE risk_level AS ENUM ('low', 'medium', 'high', 'critical');

-- ============================================================
-- TENANTS (Multi-tenant SaaS)
-- ============================================================

CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  settings JSONB DEFAULT '{}',
  subscription_plan TEXT DEFAULT 'basic',
  subscription_expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- USERS (extends Supabase Auth)
-- ============================================================

CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'educator',
  avatar_url TEXT,
  phone TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_tenant ON users(tenant_id);
CREATE INDEX idx_users_role ON users(role);

-- ============================================================
-- CHILDREN
-- ============================================================

CREATE TABLE children (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  reference_number TEXT UNIQUE NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  gender gender NOT NULL,
  nationality TEXT,
  status child_status NOT NULL DEFAULT 'intake',
  intake_date DATE NOT NULL DEFAULT CURRENT_DATE,
  exit_date DATE,

  -- Family info
  family_situation JSONB DEFAULT '{}',
  emergency_contacts JSONB DEFAULT '[]',

  -- Medical
  medical_info JSONB DEFAULT '{}',
  allergies TEXT[],
  medications TEXT[],

  -- Educational
  school_level TEXT,
  school_name TEXT,
  special_needs TEXT[],

  -- Administrative
  legal_guardian TEXT,
  legal_guardian_contact TEXT,
  court_order_reference TEXT,
  social_services_reference TEXT,

  -- Assignment
  primary_educator_id UUID REFERENCES users(id) ON DELETE SET NULL,
  social_worker_id UUID REFERENCES users(id) ON DELETE SET NULL,
  psychologist_id UUID REFERENCES users(id) ON DELETE SET NULL,

  -- Risk
  risk_level risk_level DEFAULT 'low',
  risk_factors TEXT[],

  -- AI-generated fields
  ai_profile_summary TEXT,
  ai_risk_score NUMERIC(4,2) DEFAULT 0,
  ai_risk_updated_at TIMESTAMPTZ,

  photo_url TEXT,
  notes TEXT,
  is_anonymized BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_children_tenant ON children(tenant_id);
CREATE INDEX idx_children_status ON children(status);
CREATE INDEX idx_children_educator ON children(primary_educator_id);
CREATE INDEX idx_children_social_worker ON children(social_worker_id);
CREATE INDEX idx_children_reference ON children(reference_number);

-- ============================================================
-- INCIDENTS (Discipline Module)
-- ============================================================

CREATE TABLE incidents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  reference_number TEXT UNIQUE NOT NULL,
  child_id UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  reported_by UUID NOT NULL REFERENCES users(id),
  assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,

  -- Incident details
  occurred_at TIMESTAMPTZ NOT NULL,
  location TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  witnesses TEXT[],
  involved_parties TEXT[],

  -- Classification
  category TEXT NOT NULL,
  subcategory TEXT,
  severity incident_severity NOT NULL,
  status incident_status NOT NULL DEFAULT 'open',

  -- Scoring
  severity_score NUMERIC(5,2) DEFAULT 0,
  severity_factors JSONB DEFAULT '[]',

  -- AI fields
  ai_summary TEXT,
  ai_suggested_severity incident_severity,
  ai_suggested_actions JSONB DEFAULT '[]',
  ai_risk_assessment TEXT,

  -- Routing
  escalated_to_committee BOOLEAN DEFAULT FALSE,
  escalated_at TIMESTAMPTZ,
  committee_id UUID,

  -- Resolution
  resolved_at TIMESTAMPTZ,
  resolution_notes TEXT,

  -- Flags
  is_recurring BOOLEAN DEFAULT FALSE,
  related_incident_ids UUID[],

  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_incidents_tenant ON incidents(tenant_id);
CREATE INDEX idx_incidents_child ON incidents(child_id);
CREATE INDEX idx_incidents_status ON incidents(status);
CREATE INDEX idx_incidents_severity ON incidents(severity);
CREATE INDEX idx_incidents_reported_by ON incidents(reported_by);
CREATE INDEX idx_incidents_occurred_at ON incidents(occurred_at);

-- ============================================================
-- SANCTIONS
-- ============================================================

CREATE TABLE sanctions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  child_id UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  decided_by UUID NOT NULL REFERENCES users(id),
  approved_by UUID REFERENCES users(id),

  sanction_type sanction_type NOT NULL,
  description TEXT NOT NULL,
  rationale TEXT,

  -- Duration
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE,
  duration_days INTEGER,

  -- Follow-up
  follow_up_required BOOLEAN DEFAULT FALSE,
  follow_up_date DATE,
  follow_up_notes TEXT,
  follow_up_completed BOOLEAN DEFAULT FALSE,

  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  appealed BOOLEAN DEFAULT FALSE,
  appeal_outcome TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sanctions_incident ON sanctions(incident_id);
CREATE INDEX idx_sanctions_child ON sanctions(child_id);
CREATE INDEX idx_sanctions_active ON sanctions(is_active);

-- ============================================================
-- CHILD CARE LOGS
-- ============================================================

CREATE TABLE care_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  child_id UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES users(id),

  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  log_type TEXT NOT NULL CHECK (log_type IN ('daily', 'weekly', 'incident', 'medical', 'educational', 'behavioral', 'family_contact')),

  -- Content
  mood_score INTEGER CHECK (mood_score BETWEEN 1 AND 10),
  behavior_score INTEGER CHECK (behavior_score BETWEEN 1 AND 10),
  school_attendance BOOLEAN,
  activities TEXT[],

  notes TEXT NOT NULL,
  highlights TEXT,
  concerns TEXT,
  actions_taken TEXT,

  -- Medical
  health_status TEXT,
  medications_administered TEXT[],

  attachments JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_care_logs_child ON care_logs(child_id);
CREATE INDEX idx_care_logs_date ON care_logs(log_date);
CREATE INDEX idx_care_logs_type ON care_logs(log_type);

-- ============================================================
-- EVALUATIONS
-- ============================================================

CREATE TABLE evaluations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  child_id UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  evaluated_by UUID NOT NULL REFERENCES users(id),

  evaluation_type TEXT NOT NULL CHECK (evaluation_type IN ('initial', 'periodic', 'exit', 'crisis', 'educational', 'psychological', 'social')),
  evaluation_date DATE NOT NULL DEFAULT CURRENT_DATE,

  -- Scores (1-10)
  social_integration_score INTEGER CHECK (social_integration_score BETWEEN 1 AND 10),
  emotional_stability_score INTEGER CHECK (emotional_stability_score BETWEEN 1 AND 10),
  educational_engagement_score INTEGER CHECK (educational_engagement_score BETWEEN 1 AND 10),
  family_relations_score INTEGER CHECK (family_relations_score BETWEEN 1 AND 10),
  autonomy_score INTEGER CHECK (autonomy_score BETWEEN 1 AND 10),
  overall_score NUMERIC(4,2),

  -- Findings
  strengths TEXT[],
  areas_of_concern TEXT[],
  recommendations TEXT[],
  narrative TEXT,

  -- AI assistance
  ai_summary TEXT,
  ai_recommendations JSONB DEFAULT '[]',

  next_evaluation_date DATE,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'validated')),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_evaluations_child ON evaluations(child_id);
CREATE INDEX idx_evaluations_type ON evaluations(evaluation_type);

-- ============================================================
-- ACTION PLANS
-- ============================================================

CREATE TABLE action_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  child_id UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES users(id),
  assigned_to UUID REFERENCES users(id),

  title TEXT NOT NULL,
  description TEXT,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('educational', 'social', 'behavioral', 'medical', 'family', 'professional')),
  status task_status DEFAULT 'todo',
  priority task_priority DEFAULT 'medium',

  start_date DATE NOT NULL,
  target_date DATE,
  completed_date DATE,

  objectives JSONB DEFAULT '[]',
  progress_notes TEXT[],
  completion_percentage INTEGER DEFAULT 0 CHECK (completion_percentage BETWEEN 0 AND 100),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_action_plans_child ON action_plans(child_id);
CREATE INDEX idx_action_plans_status ON action_plans(status);

-- ============================================================
-- PLACEMENTS
-- ============================================================

CREATE TABLE placements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  reference_number TEXT UNIQUE NOT NULL,
  child_id UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  case_manager_id UUID NOT NULL REFERENCES users(id),
  social_worker_id UUID REFERENCES users(id),

  placement_type placement_type NOT NULL,
  status placement_status NOT NULL DEFAULT 'pending_intake',

  -- Timeline
  intake_date DATE NOT NULL DEFAULT CURRENT_DATE,
  target_placement_date DATE,
  actual_placement_date DATE,
  expected_duration_months INTEGER,
  actual_end_date DATE,

  -- Placement details
  placement_address TEXT,
  host_family_name TEXT,
  host_family_contact JSONB DEFAULT '{}',
  institution_name TEXT,
  institution_contact JSONB DEFAULT '{}',

  -- Process tracking
  documents_checklist JSONB DEFAULT '[]',
  documents_complete BOOLEAN DEFAULT FALSE,
  committee_id UUID,
  committee_decision TEXT,
  committee_decision_date DATE,

  -- Post-placement
  post_placement_visits JSONB DEFAULT '[]',
  last_visit_date DATE,
  next_visit_date DATE,

  -- Risk
  risk_assessment TEXT,
  contraindications TEXT[],

  -- AI fields
  ai_placement_recommendation TEXT,
  ai_risk_factors JSONB DEFAULT '[]',

  rationale TEXT,
  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_placements_tenant ON placements(tenant_id);
CREATE INDEX idx_placements_child ON placements(child_id);
CREATE INDEX idx_placements_status ON placements(status);
CREATE INDEX idx_placements_case_manager ON placements(case_manager_id);

-- ============================================================
-- LIFE PROJECTS (PVP - Projet de Vie Personnalisé)
-- ============================================================

CREATE TABLE life_projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  reference_number TEXT UNIQUE NOT NULL,
  child_id UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES users(id),
  mentor_id UUID REFERENCES users(id),
  committee_id UUID,

  status pvp_status NOT NULL DEFAULT 'draft',
  exit_scenario exit_scenario,

  -- Project details
  title TEXT NOT NULL,
  description TEXT,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  target_exit_date DATE,
  actual_exit_date DATE,

  -- Child profile (360°)
  child_interests TEXT[],
  child_skills TEXT[],
  child_aspirations TEXT,
  family_support_level TEXT CHECK (family_support_level IN ('none', 'minimal', 'moderate', 'strong')),

  -- Planning
  short_term_goals JSONB DEFAULT '[]',
  medium_term_goals JSONB DEFAULT '[]',
  long_term_goals JSONB DEFAULT '[]',

  -- Post-exit support plan
  housing_plan TEXT,
  financial_plan TEXT,
  professional_plan TEXT,
  social_support_plan TEXT,
  health_plan TEXT,

  -- Tracking
  milestones JSONB DEFAULT '[]',
  progress_notes TEXT[],
  overall_progress INTEGER DEFAULT 0 CHECK (overall_progress BETWEEN 0 AND 100),

  -- Post-exit follow-up
  post_exit_contacts JSONB DEFAULT '[]',
  last_contact_date DATE,
  next_contact_date DATE,
  post_exit_status TEXT,

  -- AI fields
  ai_profile_summary TEXT,
  ai_recommended_scenario TEXT,
  ai_action_plan JSONB DEFAULT '[]',
  ai_risk_assessment TEXT,

  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_life_projects_tenant ON life_projects(tenant_id);
CREATE INDEX idx_life_projects_child ON life_projects(child_id);
CREATE INDEX idx_life_projects_status ON life_projects(status);
CREATE INDEX idx_life_projects_mentor ON life_projects(mentor_id);

-- ============================================================
-- PVP MILESTONES
-- ============================================================

CREATE TABLE pvp_milestones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  life_project_id UUID NOT NULL REFERENCES life_projects(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES users(id),

  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN ('education', 'employment', 'housing', 'social', 'health', 'family', 'financial', 'other')),
  target_date DATE NOT NULL,
  completed_date DATE,
  status task_status DEFAULT 'todo',
  priority task_priority DEFAULT 'medium',

  evidence TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_pvp_milestones_project ON pvp_milestones(life_project_id);
CREATE INDEX idx_pvp_milestones_status ON pvp_milestones(status);

-- ============================================================
-- COMMITTEES
-- ============================================================

CREATE TABLE committees (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  reference_number TEXT UNIQUE NOT NULL,
  committee_type committee_type NOT NULL,
  status committee_status NOT NULL DEFAULT 'scheduled',

  -- Related entities
  incident_id UUID REFERENCES incidents(id),
  placement_id UUID REFERENCES placements(id),
  life_project_id UUID REFERENCES life_projects(id),
  child_id UUID NOT NULL REFERENCES children(id),

  -- Scheduling
  scheduled_at TIMESTAMPTZ NOT NULL,
  actual_start_at TIMESTAMPTZ,
  actual_end_at TIMESTAMPTZ,
  location TEXT,
  is_virtual BOOLEAN DEFAULT FALSE,
  meeting_link TEXT,

  -- Members
  convened_by UUID NOT NULL REFERENCES users(id),
  members JSONB DEFAULT '[]',
  quorum_required INTEGER DEFAULT 3,
  quorum_met BOOLEAN DEFAULT FALSE,

  -- Agenda & Minutes
  agenda TEXT[],
  pre_meeting_notes TEXT,
  minutes TEXT,
  pv_document_url TEXT,

  -- AI preparation
  ai_briefing TEXT,
  ai_suggested_questions JSONB DEFAULT '[]',

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_committees_tenant ON committees(tenant_id);
CREATE INDEX idx_committees_type ON committees(committee_type);
CREATE INDEX idx_committees_status ON committees(status);
CREATE INDEX idx_committees_child ON committees(child_id);

-- ============================================================
-- DECISIONS
-- ============================================================

CREATE TABLE decisions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  committee_id UUID REFERENCES committees(id),
  child_id UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  decided_by UUID NOT NULL REFERENCES users(id),

  -- Context
  decision_type TEXT NOT NULL CHECK (decision_type IN ('sanction', 'placement', 'pvp', 'care', 'emergency', 'administrative')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  rationale TEXT,

  status decision_status NOT NULL DEFAULT 'pending',
  decided_at TIMESTAMPTZ,
  effective_date DATE,
  review_date DATE,

  -- Voting (committee decisions)
  votes_for INTEGER DEFAULT 0,
  votes_against INTEGER DEFAULT 0,
  votes_abstain INTEGER DEFAULT 0,
  is_unanimous BOOLEAN DEFAULT FALSE,

  -- Appeal
  appeal_deadline DATE,
  appeal_submitted BOOLEAN DEFAULT FALSE,
  appeal_outcome TEXT,

  -- AI fields
  ai_analysis TEXT,
  ai_alternatives JSONB DEFAULT '[]',

  related_document_ids UUID[],
  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_decisions_tenant ON decisions(tenant_id);
CREATE INDEX idx_decisions_child ON decisions(child_id);
CREATE INDEX idx_decisions_committee ON decisions(committee_id);
CREATE INDEX idx_decisions_status ON decisions(status);

-- ============================================================
-- TASKS
-- ============================================================

CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES users(id),
  assigned_to UUID REFERENCES users(id),
  child_id UUID REFERENCES children(id),

  -- Relations (optional polymorphic)
  related_incident_id UUID REFERENCES incidents(id),
  related_placement_id UUID REFERENCES placements(id),
  related_life_project_id UUID REFERENCES life_projects(id),

  title TEXT NOT NULL,
  description TEXT,
  task_type TEXT NOT NULL CHECK (task_type IN ('follow_up', 'document', 'visit', 'contact', 'administrative', 'evaluation', 'meeting', 'other')),

  status task_status NOT NULL DEFAULT 'todo',
  priority task_priority NOT NULL DEFAULT 'medium',

  due_date TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,

  reminder_at TIMESTAMPTZ,
  is_recurring BOOLEAN DEFAULT FALSE,
  recurrence_rule TEXT,

  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tasks_tenant ON tasks(tenant_id);
CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX idx_tasks_child ON tasks(child_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);

-- ============================================================
-- DOCUMENTS
-- ============================================================

CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES users(id),
  child_id UUID REFERENCES children(id),

  -- Polymorphic relations
  related_incident_id UUID REFERENCES incidents(id),
  related_placement_id UUID REFERENCES placements(id),
  related_life_project_id UUID REFERENCES life_projects(id),
  related_committee_id UUID REFERENCES committees(id),

  document_type document_type NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,

  -- Metadata
  is_generated BOOLEAN DEFAULT FALSE,
  template_used TEXT,
  generation_params JSONB DEFAULT '{}',

  -- Access control
  is_confidential BOOLEAN DEFAULT FALSE,
  access_roles user_role[] DEFAULT '{}',

  -- Versioning
  version INTEGER DEFAULT 1,
  previous_version_id UUID REFERENCES documents(id),

  expires_at DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_documents_tenant ON documents(tenant_id);
CREATE INDEX idx_documents_child ON documents(child_id);
CREATE INDEX idx_documents_type ON documents(document_type);

-- ============================================================
-- COMMENTS / NOTES
-- ============================================================

CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES users(id),

  -- Polymorphic
  incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE,
  placement_id UUID REFERENCES placements(id) ON DELETE CASCADE,
  life_project_id UUID REFERENCES life_projects(id) ON DELETE CASCADE,
  committee_id UUID REFERENCES committees(id) ON DELETE CASCADE,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,

  content TEXT NOT NULL,
  is_internal BOOLEAN DEFAULT TRUE,
  is_pinned BOOLEAN DEFAULT FALSE,
  parent_id UUID REFERENCES comments(id),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_comments_incident ON comments(incident_id);
CREATE INDEX idx_comments_placement ON comments(placement_id);
CREATE INDEX idx_comments_author ON comments(author_id);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  title TEXT NOT NULL,
  message TEXT NOT NULL,
  notification_type TEXT NOT NULL CHECK (notification_type IN (
    'incident_assigned', 'incident_escalated', 'task_due', 'committee_scheduled',
    'decision_made', 'document_uploaded', 'placement_update', 'pvp_milestone',
    'system', 'ai_alert', 'follow_up_due'
  )),

  -- Relations
  related_child_id UUID REFERENCES children(id),
  related_incident_id UUID REFERENCES incidents(id),
  related_task_id UUID REFERENCES tasks(id),
  action_url TEXT,

  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  priority task_priority DEFAULT 'medium',

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(is_read);
CREATE INDEX idx_notifications_created ON notifications(created_at);

-- ============================================================
-- ACTIVITY LOGS (Audit Trail)
-- ============================================================

CREATE TABLE activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,

  action log_action NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id UUID NOT NULL,

  -- Change tracking
  old_values JSONB,
  new_values JSONB,
  changed_fields TEXT[],

  -- Context
  ip_address INET,
  user_agent TEXT,
  session_id TEXT,

  -- Relations
  child_id UUID REFERENCES children(id),
  description TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_activity_logs_tenant ON activity_logs(tenant_id);
CREATE INDEX idx_activity_logs_user ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_resource ON activity_logs(resource_type, resource_id);
CREATE INDEX idx_activity_logs_child ON activity_logs(child_id);
CREATE INDEX idx_activity_logs_created ON activity_logs(created_at);

-- ============================================================
-- N8N WORKFLOW STATE (track automation runs)
-- ============================================================

CREATE TABLE workflow_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  workflow_name TEXT NOT NULL,
  workflow_id TEXT,

  trigger_type TEXT NOT NULL,
  trigger_payload JSONB DEFAULT '{}',

  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'success', 'failed', 'partial')),
  error_message TEXT,
  output JSONB DEFAULT '{}',

  child_id UUID REFERENCES children(id),
  related_resource_type TEXT,
  related_resource_id UUID,

  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_workflow_runs_tenant ON workflow_runs(tenant_id);
CREATE INDEX idx_workflow_runs_status ON workflow_runs(status);
CREATE INDEX idx_workflow_runs_workflow ON workflow_runs(workflow_name);

-- ============================================================
-- AI REQUESTS (track AI API calls)
-- ============================================================

CREATE TABLE ai_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  requested_by UUID REFERENCES users(id),

  feature TEXT NOT NULL CHECK (feature IN (
    'incident_summary', 'risk_assessment', 'report_generation',
    'decision_suggestion', 'action_plan', 'pvp_recommendation',
    'behavior_analysis', 'document_extraction'
  )),

  input_context JSONB NOT NULL,
  prompt_tokens INTEGER,
  completion_tokens INTEGER,
  model_used TEXT,
  response JSONB,

  child_id UUID REFERENCES children(id),
  related_resource_type TEXT,
  related_resource_id UUID,

  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed')),
  error_message TEXT,
  latency_ms INTEGER,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_requests_tenant ON ai_requests(tenant_id);
CREATE INDEX idx_ai_requests_feature ON ai_requests(feature);
CREATE INDEX idx_ai_requests_child ON ai_requests(child_id);

-- ============================================================
-- UPDATED_AT TRIGGERS
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tenants_updated_at BEFORE UPDATE ON tenants FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_children_updated_at BEFORE UPDATE ON children FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_incidents_updated_at BEFORE UPDATE ON incidents FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_sanctions_updated_at BEFORE UPDATE ON sanctions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_placements_updated_at BEFORE UPDATE ON placements FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_life_projects_updated_at BEFORE UPDATE ON life_projects FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_committees_updated_at BEFORE UPDATE ON committees FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_decisions_updated_at BEFORE UPDATE ON decisions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_tasks_updated_at BEFORE UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_documents_updated_at BEFORE UPDATE ON documents FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_comments_updated_at BEFORE UPDATE ON comments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_evaluations_updated_at BEFORE UPDATE ON evaluations FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_action_plans_updated_at BEFORE UPDATE ON action_plans FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_pvp_milestones_updated_at BEFORE UPDATE ON pvp_milestones FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- AUDIT LOG TRIGGER (auto-log all changes)
-- ============================================================

CREATE OR REPLACE FUNCTION audit_trigger_func()
RETURNS TRIGGER AS $$
DECLARE
  old_data JSONB;
  new_data JSONB;
  action_type log_action;
BEGIN
  IF TG_OP = 'INSERT' THEN
    action_type := 'create';
    old_data := NULL;
    new_data := to_jsonb(NEW);
  ELSIF TG_OP = 'UPDATE' THEN
    action_type := 'update';
    old_data := to_jsonb(OLD);
    new_data := to_jsonb(NEW);
  ELSIF TG_OP = 'DELETE' THEN
    action_type := 'delete';
    old_data := to_jsonb(OLD);
    new_data := NULL;
  END IF;

  INSERT INTO activity_logs (
    tenant_id,
    action,
    resource_type,
    resource_id,
    old_values,
    new_values,
    child_id
  )
  VALUES (
    COALESCE(NEW.tenant_id, OLD.tenant_id),
    action_type,
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    old_data,
    new_data,
    CASE WHEN TG_TABLE_NAME IN ('incidents', 'sanctions', 'placements', 'life_projects', 'care_logs', 'evaluations')
         THEN COALESCE(NEW.child_id, OLD.child_id)
         ELSE NULL
    END
  );

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply audit trigger to key tables
CREATE TRIGGER audit_incidents AFTER INSERT OR UPDATE OR DELETE ON incidents FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_sanctions AFTER INSERT OR UPDATE OR DELETE ON sanctions FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_placements AFTER INSERT OR UPDATE OR DELETE ON placements FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_life_projects AFTER INSERT OR UPDATE OR DELETE ON life_projects FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_decisions AFTER INSERT OR UPDATE OR DELETE ON decisions FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_committees AFTER INSERT OR UPDATE OR DELETE ON committees FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

-- ============================================================
-- AUTO REFERENCE NUMBER GENERATION
-- ============================================================

CREATE OR REPLACE FUNCTION generate_reference(prefix TEXT)
RETURNS TEXT AS $$
BEGIN
  RETURN prefix || '-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(FLOOR(RANDOM() * 99999)::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- SEVERITY SCORING FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION calculate_incident_severity(
  category TEXT,
  description TEXT,
  is_recurring BOOLEAN,
  child_age INTEGER DEFAULT NULL
) RETURNS TABLE(severity incident_severity, score NUMERIC, factors JSONB) AS $$
DECLARE
  base_score NUMERIC := 0;
  factors JSONB := '[]'::JSONB;
BEGIN
  -- Category scoring
  CASE category
    WHEN 'violence_physical' THEN base_score := base_score + 40;
    WHEN 'violence_verbal' THEN base_score := base_score + 20;
    WHEN 'self_harm' THEN base_score := base_score + 50;
    WHEN 'property_damage' THEN base_score := base_score + 15;
    WHEN 'absconding' THEN base_score := base_score + 25;
    WHEN 'substance_use' THEN base_score := base_score + 30;
    WHEN 'rule_violation' THEN base_score := base_score + 5;
    WHEN 'peer_conflict' THEN base_score := base_score + 10;
    ELSE base_score := base_score + 5;
  END CASE;

  -- Recurring bonus
  IF is_recurring THEN
    base_score := base_score + 15;
    factors := factors || '["recurring_behavior"]'::JSONB;
  END IF;

  -- Return severity level
  RETURN QUERY SELECT
    CASE
      WHEN base_score < 20 THEN 'level_1'::incident_severity
      WHEN base_score < 40 THEN 'level_2'::incident_severity
      WHEN base_score < 60 THEN 'level_3'::incident_severity
      ELSE 'level_4'::incident_severity
    END,
    base_score,
    factors;
END;
$$ LANGUAGE plpgsql;
