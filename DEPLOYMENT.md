# EPS Bab-Ray-An — Deployment Guide

## Architecture Overview

```
Browser → Cloudflare Pages (Next.js)
              ↓
         Supabase (PostgreSQL + Auth + Realtime)
              ↓
         OpenAI API (AI features)
              ↓
         n8n (Workflow automation)
```

---

## 1. Supabase Setup

### Create project
1. Go to https://supabase.com → New project
2. Save your project URL and anon key

### Run migrations
```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

### Configure Auth
- Dashboard → Auth → Settings
- Disable public signup (staff-only)
- Set Site URL to your Cloudflare Pages URL
- Enable email confirmations

### Create initial users (via Supabase Dashboard)
```sql
-- After creating auth users, insert into users table:
INSERT INTO users (id, tenant_id, email, full_name, role)
VALUES
  ('<auth-user-id>', '<tenant-id>', 'admin@eps.org', 'Admin EPS', 'admin'),
  ('<auth-user-id>', '<tenant-id>', 'manager@eps.org', 'Chef de Service', 'manager');
```

### Storage bucket
```sql
-- Create documents bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', false);
```

---

## 2. Cloudflare Pages Setup

### Deploy
```bash
npm install
npm run build
npx wrangler pages deploy .next --project-name eps-bab-ray-an
```

### Environment variables (Cloudflare Dashboard → Pages → Settings → Variables)
```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o
N8N_WEBHOOK_BASE_URL=https://your-n8n.example.com
N8N_WEBHOOK_SECRET=your-secret-token
NEXT_PUBLIC_APP_URL=https://eps-bab-ray-an.pages.dev
```

---

## 3. n8n Setup

### Deploy n8n (Docker)
```bash
docker run -it --rm \
  --name n8n \
  -p 5678:5678 \
  -e N8N_HOST=your-n8n.example.com \
  -e N8N_PROTOCOL=https \
  -e WEBHOOK_URL=https://your-n8n.example.com \
  -v ~/.n8n:/home/node/.n8n \
  n8nio/n8n
```

### Import workflows
1. Open n8n → Workflows → Import from file
2. Import each JSON from `n8n/workflows/`

### Set n8n environment variables
```
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_KEY=eyJ...
APP_URL=https://eps-bab-ray-an.pages.dev
WEBHOOK_SECRET=your-secret-token
```

### Activate webhooks
1. Open each imported workflow
2. Click "Activate"
3. Copy the webhook URL (replace with your domain)

---

## 4. CI/CD (GitHub Actions)

### Required secrets in GitHub
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
SUPABASE_DB_URL          # postgresql://postgres:[password]@db.[ref].supabase.co:5432/postgres
OPENAI_API_KEY
N8N_WEBHOOK_BASE_URL
N8N_WEBHOOK_SECRET
CLOUDFLARE_API_TOKEN
CLOUDFLARE_ACCOUNT_ID
```

Push to `main` → automatically builds + deploys + runs migrations.

---

## 5. Post-Deployment Checklist

- [ ] Create tenant record in `tenants` table
- [ ] Create admin user via Supabase Auth + `users` table
- [ ] Test login at `/login`
- [ ] Verify RLS by logging in as educator (should only see assigned children)
- [ ] Test incident creation → check n8n workflow fires
- [ ] Test AI summarize endpoint with a real incident
- [ ] Configure n8n webhook URL in `.env` → `N8N_WEBHOOK_BASE_URL`
- [ ] Create Supabase storage bucket for documents
- [ ] Set up Supabase Realtime for notifications

---

## 6. Scaling Considerations

### Multi-tenant expansion
- Each NGO gets its own `tenant_id`
- RLS enforces complete data isolation
- Separate Supabase projects per region if required (GDPR)

### Performance
- Enable Supabase connection pooling (PgBouncer)
- Use Supabase CDN for document storage
- Cache AI responses in `ai_requests` table (avoid duplicate calls)
- Use React Query with `staleTime` for client-side caching

### Security
- All child data encrypted at rest (Supabase default)
- PII fields should be anonymized on exit (`is_anonymized = true`)
- Audit trail in `activity_logs` — never delete, only archive
- AI requests logged for compliance review

---

## 7. KPI Dashboard (Future)

Suggested metrics to track:
- Incidents per child / per period
- Average time to close an incident
- Placement success rate
- PVP completion rate by exit scenario
- At-risk children percentage trend
- Staff task completion rate
- Committee decision turnaround time
