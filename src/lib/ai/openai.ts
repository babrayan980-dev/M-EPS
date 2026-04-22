import OpenAI from 'openai'
import type {
  AIIncidentSummary,
  AIRiskAssessment,
  AIReportOutput,
  AIAction,
  Incident,
  Child,
  LifeProject,
  Placement,
  IncidentSeverity,
} from '@/types'

// Use a placeholder so the constructor doesn't throw at build time when the
// env var is absent; actual API calls will fail at runtime if not configured.
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY ?? 'not-configured',
  baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
})

const MODEL = process.env.OPENAI_MODEL || 'gpt-4o'

const SYSTEM_PROMPT = `You are an expert social work AI assistant for EPS Bab-Ray-An, a children's social care organization.
You analyze cases with professional expertise, always prioritizing child wellbeing and safety.
Respond in JSON format only. Be concise, professional, and actionable.
All output must be in French unless explicitly asked otherwise.`

// ============================================================
// INCIDENT SUMMARIZATION
// ============================================================

export async function summarizeIncident(incident: Incident, child: Child): Promise<AIIncidentSummary> {
  const completion = await openai.chat.completions.create({
    model: MODEL,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Analyse cet incident impliquant un enfant en structure d'accueil:

Enfant: ${child.first_name} ${child.last_name}, ${calculateAge(child.date_of_birth)} ans
Facteurs de risque: ${child.risk_factors?.join(', ') || 'Aucun connu'}
Score de risque actuel: ${child.ai_risk_score}/10

Incident:
- Titre: ${incident.title}
- Catégorie: ${incident.category}
- Date: ${incident.occurred_at}
- Localisation: ${incident.location || 'Non précisée'}
- Description: ${incident.description}
- Récidive: ${incident.is_recurring ? 'Oui' : 'Non'}
- Témoins: ${incident.witnesses?.join(', ') || 'Aucun'}

Fournis une analyse JSON avec:
{
  "summary": "résumé professionnel de 2-3 phrases",
  "key_facts": ["fait clé 1", "fait clé 2"],
  "contributing_factors": ["facteur 1", "facteur 2"],
  "suggested_severity": "level_1|level_2|level_3|level_4",
  "suggested_actions": [
    {"action": "action recommandée", "rationale": "raison", "priority": "high|medium|low", "timeline": "délai"}
  ],
  "requires_committee": true|false
}`,
      },
    ],
  })

  const content = completion.choices[0]?.message?.content
  if (!content) throw new Error('No AI response received')

  return JSON.parse(content) as AIIncidentSummary
}

// ============================================================
// RISK ASSESSMENT
// ============================================================

export async function assessChildRisk(
  child: Child,
  recentIncidents: Incident[],
  options?: { include_protective_factors?: boolean }
): Promise<AIRiskAssessment> {
  const incidentSummary = recentIncidents
    .slice(0, 10)
    .map((i) => `- ${i.category} (${i.severity}) le ${i.occurred_at.split('T')[0]}`)
    .join('\n')

  const completion = await openai.chat.completions.create({
    model: MODEL,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Effectue une évaluation du risque pour cet enfant:

Profil:
- Nom: ${child.first_name} ${child.last_name}
- Âge: ${calculateAge(child.date_of_birth)} ans
- Statut: ${child.status}
- Niveau de risque actuel: ${child.risk_level}
- Facteurs de risque connus: ${child.risk_factors?.join(', ') || 'Aucun'}
- Situation familiale: ${JSON.stringify(child.family_situation)}

Incidents récents (${recentIncidents.length} sur les 90 derniers jours):
${incidentSummary || 'Aucun incident récent'}

Fournis une évaluation JSON:
{
  "risk_level": "low|medium|high|critical",
  "risk_score": 0-10,
  "risk_factors": ["facteur identifié 1"],
  "protective_factors": ["facteur protecteur 1"],
  "recommendations": ["recommandation 1"],
  "summary": "synthèse professionnelle"
}`,
      },
    ],
  })

  const content = completion.choices[0]?.message?.content
  if (!content) throw new Error('No AI response received')

  return JSON.parse(content) as AIRiskAssessment
}

// ============================================================
// REPORT GENERATION
// ============================================================

export async function generateSocialReport(
  child: Child,
  period: { from: string; to: string },
  contextData: {
    incidents?: Incident[]
    evaluations?: unknown[]
    careLogs?: unknown[]
    placements?: Placement[]
  }
): Promise<AIReportOutput> {
  const completion = await openai.chat.completions.create({
    model: MODEL,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Génère un rapport social complet pour:

Enfant: ${child.first_name} ${child.last_name}
Période: ${period.from} au ${period.to}
Âge: ${calculateAge(child.date_of_birth)} ans
Statut: ${child.status}

Données de la période:
- Incidents: ${contextData.incidents?.length || 0}
- Logs de suivi: ${contextData.careLogs?.length || 0}
- Évaluations: ${contextData.evaluations?.length || 0}
- Placements: ${contextData.placements?.length || 0}

Résumé des incidents: ${contextData.incidents
          ?.slice(0, 5)
          .map((i) => `${i.category} (${i.severity})`)
          .join(', ') || 'Aucun'}

Génère un rapport JSON professionnel:
{
  "title": "Rapport Social - Prénom Nom - Période",
  "content": "contenu narratif principal",
  "sections": [
    {"heading": "Situation de l'enfant", "content": "..."},
    {"heading": "Évolution comportementale", "content": "..."},
    {"heading": "Vie sociale et scolaire", "content": "..."},
    {"heading": "Recommandations", "content": "..."}
  ],
  "recommendations": ["recommandation 1", "recommandation 2"],
  "generated_at": "${new Date().toISOString()}"
}`,
      },
    ],
  })

  const content = completion.choices[0]?.message?.content
  if (!content) throw new Error('No AI response received')

  return JSON.parse(content) as AIReportOutput
}

// ============================================================
// PVP ACTION PLAN
// ============================================================

export async function generatePVPActionPlan(
  child: Child,
  lifeProject: LifeProject
): Promise<AIAction[]> {
  const completion = await openai.chat.completions.create({
    model: MODEL,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Crée un plan d'actions pour le Projet de Vie Personnalisé:

Jeune: ${child.first_name} ${child.last_name}, ${calculateAge(child.date_of_birth)} ans
Scénario de sortie visé: ${lifeProject.exit_scenario || 'À définir'}
Intérêts: ${child.age && child.age > 15 ? lifeProject.child_interests?.join(', ') : 'À explorer'}
Compétences: ${lifeProject.child_skills?.join(', ') || 'À évaluer'}
Aspirations: ${lifeProject.child_aspirations || 'À définir'}
Soutien familial: ${lifeProject.family_support_level || 'À évaluer'}
Date de sortie visée: ${lifeProject.target_exit_date || 'Non fixée'}

Génère un plan d'actions JSON:
{
  "actions": [
    {
      "action": "action concrète et mesurable",
      "rationale": "pourquoi cette action",
      "priority": "high|medium|low",
      "timeline": "délai de réalisation"
    }
  ]
}`,
      },
    ],
  })

  const content = completion.choices[0]?.message?.content
  if (!content) throw new Error('No AI response received')

  const parsed = JSON.parse(content)
  return parsed.actions as AIAction[]
}

// ============================================================
// PLACEMENT RECOMMENDATION
// ============================================================

export async function generatePlacementRecommendation(
  child: Child,
  placement: Placement
): Promise<string> {
  const completion = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Analyse ce dossier de placement et formule une recommandation:

Enfant: ${child.first_name} ${child.last_name}, ${calculateAge(child.date_of_birth)} ans
Type de placement demandé: ${placement.placement_type}
Situation familiale: ${JSON.stringify(child.family_situation)}
Besoins spéciaux: ${child.special_needs?.join(', ') || 'Aucun'}
Facteurs de risque: ${child.risk_factors?.join(', ') || 'Aucun'}
Contre-indications identifiées: ${placement.contraindications?.join(', ') || 'Aucune'}

Fournis une recommandation professionnelle en 3-4 phrases sur l'adéquation du type de placement proposé et les conditions nécessaires au succès.`,
      },
    ],
  })

  return completion.choices[0]?.message?.content || ''
}

// ============================================================
// HELPERS
// ============================================================

function calculateAge(dateOfBirth: string): number {
  const birth = new Date(dateOfBirth)
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--
  }
  return age
}

export function estimateSeverityFromCategory(category: string, isRecurring: boolean): IncidentSeverity {
  const severityMap: Record<string, IncidentSeverity> = {
    violence_physical: 'level_3',
    violence_verbal: 'level_2',
    self_harm: 'level_4',
    property_damage: 'level_2',
    absconding: 'level_3',
    substance_use: 'level_3',
    sexual_misconduct: 'level_4',
    rule_violation: 'level_1',
    peer_conflict: 'level_1',
    other: 'level_1',
  }

  const base = severityMap[category] || 'level_1'

  if (isRecurring) {
    const levels: IncidentSeverity[] = ['level_1', 'level_2', 'level_3', 'level_4']
    const idx = levels.indexOf(base)
    return levels[Math.min(idx + 1, 3)]
  }

  return base
}
