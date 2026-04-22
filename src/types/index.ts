// ============================================================
// EPS BAB-RAY-AN | Core TypeScript Types
// ============================================================

export type UserRole =
  | 'admin'
  | 'manager'
  | 'educator'
  | 'social_worker'
  | 'psychologist'
  | 'committee_member'

export type Gender = 'male' | 'female' | 'other'

export type ChildStatus =
  | 'intake'
  | 'active'
  | 'placed'
  | 'pvp_active'
  | 'exited'
  | 'transferred'
  | 'suspended'

export type IncidentSeverity = 'level_1' | 'level_2' | 'level_3' | 'level_4'

export type IncidentStatus =
  | 'open'
  | 'under_review'
  | 'pending_committee'
  | 'sanctioned'
  | 'closed'
  | 'appealed'

export type SanctionType =
  | 'verbal_warning'
  | 'written_warning'
  | 'educational_task'
  | 'privilege_restriction'
  | 'community_service'
  | 'suspension'
  | 'committee_referral'

export type PlacementStatus =
  | 'pending_intake'
  | 'documents_requested'
  | 'under_evaluation'
  | 'pending_committee'
  | 'approved'
  | 'in_placement'
  | 'post_placement'
  | 'closed'

export type PlacementType =
  | 'family_reunification'
  | 'foster_family'
  | 'group_home'
  | 'independent_living'
  | 'institution'
  | 'emergency_shelter'

export type PVPStatus =
  | 'draft'
  | 'active'
  | 'on_track'
  | 'at_risk'
  | 'completed'
  | 'abandoned'

export type ExitScenario =
  | 'employment'
  | 'studies'
  | 'apprenticeship'
  | 'family_reintegration'
  | 'independent_living'
  | 'transfer'
  | 'other'

export type CommitteeType = 'disciplinary' | 'placement' | 'pvp' | 'emergency'

export type CommitteeStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled'

export type DecisionStatus = 'pending' | 'approved' | 'rejected' | 'deferred' | 'appealed'

export type TaskStatus = 'todo' | 'in_progress' | 'blocked' | 'done' | 'cancelled'

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical'

export type DocumentType =
  | 'incident_report'
  | 'sanction_letter'
  | 'evaluation'
  | 'social_report'
  | 'psychological_report'
  | 'placement_dossier'
  | 'committee_pv'
  | 'pvp_document'
  | 'exit_report'
  | 'identity_document'
  | 'medical_record'
  | 'other'

// ============================================================
// ENTITIES
// ============================================================

export interface Tenant {
  id: string
  name: string
  slug: string
  logo_url?: string
  settings: Record<string, unknown>
  subscription_plan: string
  subscription_expires_at?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface User {
  id: string
  tenant_id: string
  email: string
  full_name: string
  role: UserRole
  avatar_url?: string
  phone?: string
  is_active: boolean
  last_login_at?: string
  preferences: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface Child {
  id: string
  tenant_id: string
  reference_number: string
  first_name: string
  last_name: string
  date_of_birth: string
  gender: Gender
  nationality?: string
  status: ChildStatus
  intake_date: string
  exit_date?: string
  family_situation: Record<string, unknown>
  emergency_contacts: EmergencyContact[]
  medical_info: Record<string, unknown>
  allergies?: string[]
  medications?: string[]
  school_level?: string
  school_name?: string
  special_needs?: string[]
  legal_guardian?: string
  legal_guardian_contact?: string
  court_order_reference?: string
  social_services_reference?: string
  primary_educator_id?: string
  social_worker_id?: string
  psychologist_id?: string
  risk_level: RiskLevel
  risk_factors?: string[]
  ai_profile_summary?: string
  ai_risk_score: number
  ai_risk_updated_at?: string
  photo_url?: string
  notes?: string
  is_anonymized: boolean
  created_at: string
  updated_at: string

  // Joined
  primary_educator?: User
  social_worker?: User
  psychologist?: User
  age?: number
}

export interface EmergencyContact {
  name: string
  relationship: string
  phone: string
  email?: string
  is_primary?: boolean
}

export interface Incident {
  id: string
  tenant_id: string
  reference_number: string
  child_id: string
  reported_by: string
  assigned_to?: string
  occurred_at: string
  location?: string
  title: string
  description: string
  witnesses?: string[]
  involved_parties?: string[]
  category: string
  subcategory?: string
  severity: IncidentSeverity
  status: IncidentStatus
  severity_score: number
  severity_factors: string[]
  ai_summary?: string
  ai_suggested_severity?: IncidentSeverity
  ai_suggested_actions: AIAction[]
  ai_risk_assessment?: string
  escalated_to_committee: boolean
  escalated_at?: string
  committee_id?: string
  resolved_at?: string
  resolution_notes?: string
  is_recurring: boolean
  related_incident_ids?: string[]
  metadata: Record<string, unknown>
  created_at: string
  updated_at: string

  // Joined
  child?: Child
  reporter?: User
  assignee?: User
  sanctions?: Sanction[]
}

export interface Sanction {
  id: string
  tenant_id: string
  incident_id: string
  child_id: string
  decided_by: string
  approved_by?: string
  sanction_type: SanctionType
  description: string
  rationale?: string
  start_date: string
  end_date?: string
  duration_days?: number
  follow_up_required: boolean
  follow_up_date?: string
  follow_up_notes?: string
  follow_up_completed: boolean
  is_active: boolean
  appealed: boolean
  appeal_outcome?: string
  created_at: string
  updated_at: string
}

export interface CareLog {
  id: string
  tenant_id: string
  child_id: string
  created_by: string
  log_date: string
  log_type: 'daily' | 'weekly' | 'incident' | 'medical' | 'educational' | 'behavioral' | 'family_contact'
  mood_score?: number
  behavior_score?: number
  school_attendance?: boolean
  activities?: string[]
  notes: string
  highlights?: string
  concerns?: string
  actions_taken?: string
  health_status?: string
  medications_administered?: string[]
  attachments: Attachment[]
  created_at: string

  // Joined
  author?: User
}

export interface Attachment {
  name: string
  url: string
  size?: number
  type?: string
}

export interface Evaluation {
  id: string
  tenant_id: string
  child_id: string
  evaluated_by: string
  evaluation_type: 'initial' | 'periodic' | 'exit' | 'crisis' | 'educational' | 'psychological' | 'social'
  evaluation_date: string
  social_integration_score?: number
  emotional_stability_score?: number
  educational_engagement_score?: number
  family_relations_score?: number
  autonomy_score?: number
  overall_score?: number
  strengths?: string[]
  areas_of_concern?: string[]
  recommendations?: string[]
  narrative?: string
  ai_summary?: string
  ai_recommendations: AIAction[]
  next_evaluation_date?: string
  status: 'draft' | 'submitted' | 'validated'
  created_at: string
  updated_at: string
}

export interface Placement {
  id: string
  tenant_id: string
  reference_number: string
  child_id: string
  case_manager_id: string
  social_worker_id?: string
  placement_type: PlacementType
  status: PlacementStatus
  intake_date: string
  target_placement_date?: string
  actual_placement_date?: string
  expected_duration_months?: number
  actual_end_date?: string
  placement_address?: string
  host_family_name?: string
  host_family_contact: Record<string, unknown>
  institution_name?: string
  institution_contact: Record<string, unknown>
  documents_checklist: DocumentChecklistItem[]
  documents_complete: boolean
  committee_id?: string
  committee_decision?: string
  committee_decision_date?: string
  post_placement_visits: PlacementVisit[]
  last_visit_date?: string
  next_visit_date?: string
  risk_assessment?: string
  contraindications?: string[]
  ai_placement_recommendation?: string
  ai_risk_factors: string[]
  rationale?: string
  notes?: string
  created_at: string
  updated_at: string

  // Joined
  child?: Child
  case_manager?: User
}

export interface DocumentChecklistItem {
  name: string
  required: boolean
  uploaded: boolean
  document_id?: string
  uploaded_at?: string
}

export interface PlacementVisit {
  date: string
  conducted_by: string
  notes: string
  child_wellbeing_score?: number
  concerns?: string[]
  next_visit_date?: string
}

export interface LifeProject {
  id: string
  tenant_id: string
  reference_number: string
  child_id: string
  created_by: string
  mentor_id?: string
  committee_id?: string
  status: PVPStatus
  exit_scenario?: ExitScenario
  title: string
  description?: string
  start_date: string
  target_exit_date?: string
  actual_exit_date?: string
  child_interests?: string[]
  child_skills?: string[]
  child_aspirations?: string
  family_support_level?: 'none' | 'minimal' | 'moderate' | 'strong'
  short_term_goals: Goal[]
  medium_term_goals: Goal[]
  long_term_goals: Goal[]
  housing_plan?: string
  financial_plan?: string
  professional_plan?: string
  social_support_plan?: string
  health_plan?: string
  milestones: PVPMilestoneInline[]
  progress_notes?: string[]
  overall_progress: number
  post_exit_contacts: PostExitContact[]
  last_contact_date?: string
  next_contact_date?: string
  post_exit_status?: string
  ai_profile_summary?: string
  ai_recommended_scenario?: string
  ai_action_plan: AIAction[]
  ai_risk_assessment?: string
  notes?: string
  created_at: string
  updated_at: string

  // Joined
  child?: Child
  mentor?: User
}

export interface Goal {
  id: string
  title: string
  description?: string
  category: string
  target_date?: string
  status: TaskStatus
  completed_at?: string
}

export interface PVPMilestoneInline {
  id: string
  title: string
  category: string
  target_date: string
  status: TaskStatus
}

export interface PostExitContact {
  date: string
  method: 'phone' | 'visit' | 'email' | 'other'
  conducted_by: string
  status_update: string
  concerns?: string[]
}

export interface Committee {
  id: string
  tenant_id: string
  reference_number: string
  committee_type: CommitteeType
  status: CommitteeStatus
  incident_id?: string
  placement_id?: string
  life_project_id?: string
  child_id: string
  scheduled_at: string
  actual_start_at?: string
  actual_end_at?: string
  location?: string
  is_virtual: boolean
  meeting_link?: string
  convened_by: string
  members: CommitteeMember[]
  quorum_required: number
  quorum_met: boolean
  agenda?: string[]
  pre_meeting_notes?: string
  minutes?: string
  pv_document_url?: string
  ai_briefing?: string
  ai_suggested_questions: string[]
  created_at: string
  updated_at: string

  // Joined
  child?: Child
  convener?: User
}

export interface CommitteeMember {
  user_id: string
  full_name: string
  role: UserRole
  confirmed: boolean
  attended?: boolean
  vote?: 'for' | 'against' | 'abstain'
}

export interface Decision {
  id: string
  tenant_id: string
  committee_id?: string
  child_id: string
  decided_by: string
  decision_type: 'sanction' | 'placement' | 'pvp' | 'care' | 'emergency' | 'administrative'
  title: string
  description: string
  rationale?: string
  status: DecisionStatus
  decided_at?: string
  effective_date?: string
  review_date?: string
  votes_for: number
  votes_against: number
  votes_abstain: number
  is_unanimous: boolean
  appeal_deadline?: string
  appeal_submitted: boolean
  appeal_outcome?: string
  ai_analysis?: string
  ai_alternatives: AIAlternative[]
  related_document_ids?: string[]
  notes?: string
  created_at: string
  updated_at: string
}

export interface Task {
  id: string
  tenant_id: string
  created_by: string
  assigned_to?: string
  child_id?: string
  related_incident_id?: string
  related_placement_id?: string
  related_life_project_id?: string
  title: string
  description?: string
  task_type: 'follow_up' | 'document' | 'visit' | 'contact' | 'administrative' | 'evaluation' | 'meeting' | 'other'
  status: TaskStatus
  priority: TaskPriority
  due_date?: string
  completed_at?: string
  reminder_at?: string
  is_recurring: boolean
  recurrence_rule?: string
  notes?: string
  created_at: string
  updated_at: string

  // Joined
  assignee?: User
  child?: Child
}

export interface Document {
  id: string
  tenant_id: string
  uploaded_by: string
  child_id?: string
  related_incident_id?: string
  related_placement_id?: string
  related_life_project_id?: string
  related_committee_id?: string
  document_type: DocumentType
  title: string
  description?: string
  file_name: string
  file_url: string
  file_size?: number
  mime_type?: string
  is_generated: boolean
  template_used?: string
  generation_params: Record<string, unknown>
  is_confidential: boolean
  access_roles: UserRole[]
  version: number
  previous_version_id?: string
  expires_at?: string
  created_at: string
  updated_at: string
}

export interface Notification {
  id: string
  tenant_id: string
  user_id: string
  title: string
  message: string
  notification_type: string
  related_child_id?: string
  related_incident_id?: string
  related_task_id?: string
  action_url?: string
  is_read: boolean
  read_at?: string
  priority: TaskPriority
  created_at: string
}

// ============================================================
// AI TYPES
// ============================================================

export interface AIAction {
  action: string
  rationale: string
  priority: TaskPriority
  timeline?: string
}

export interface AIAlternative {
  title: string
  description: string
  pros: string[]
  cons: string[]
  recommended: boolean
}

export interface AIRiskAssessment {
  risk_level: RiskLevel
  risk_score: number
  risk_factors: string[]
  protective_factors: string[]
  recommendations: string[]
  summary: string
}

export interface AIIncidentSummary {
  summary: string
  key_facts: string[]
  contributing_factors: string[]
  suggested_severity: IncidentSeverity
  suggested_actions: AIAction[]
  requires_committee: boolean
}

export interface AIReportOutput {
  title: string
  content: string
  sections: { heading: string; content: string }[]
  recommendations: string[]
  generated_at: string
}

// ============================================================
// DASHBOARD / UI TYPES
// ============================================================

export interface DashboardStats {
  total_children: number
  active_children: number
  open_incidents: number
  pending_tasks: number
  upcoming_committees: number
  at_risk_children: number
  placements_in_progress: number
  pvp_active: number
}

export interface KanbanColumn<T> {
  id: string
  title: string
  color: string
  items: T[]
}

export interface TimelineEvent {
  id: string
  date: string
  type: string
  title: string
  description?: string
  severity?: string
  actor?: string
  module: 'discipline' | 'childcare' | 'placement' | 'pvp' | 'admin'
  link?: string
}

export interface FilterParams {
  search?: string
  status?: string
  severity?: string
  date_from?: string
  date_to?: string
  assigned_to?: string
  child_id?: string
  page?: number
  per_page?: number
  sort_by?: string
  sort_order?: 'asc' | 'desc'
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  per_page: number
  total_pages: number
}

export interface ApiError {
  error: string
  message: string
  code?: string
  details?: unknown
}
