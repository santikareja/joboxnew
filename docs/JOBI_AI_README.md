# JOBI AI Integration - README

## Setup

### 1. Environment Variables

Add to your `.env.local`:

```bash
# Gemini API Keys (JSON array with 20+ keys)
GEMINI_API_KEYS='["AIzaSy...", "AIzaSy...", "AIzaSy..."]'

# Or single key for development
GEMINI_API_KEY=AIzaSy...

# Cron secret for CEO report endpoint
CRON_SECRET=your-secure-random-string
```

### 2. Database Migrations

Apply the SQL migrations to your Supabase database:

```bash
# Using Supabase CLI
supabase db push

# Or manually run in SQL Editor:
# 1. supabase/migrations/000_org_foundation.sql
# 2. supabase/migrations/001_ai_tables.sql
```

**Important:** The migrations require the pgvector extension. Enable it in Supabase Dashboard → Database → Extensions → vector.

### 3. Create Your Organization

Before using AI features, create an organization:

```sql
-- Run in Supabase SQL Editor
INSERT INTO organizations (name, owner_id)
VALUES ('My Company', 'YOUR_USER_ID');
```

The owner will automatically become a member with 'owner' role.

---

## Testing

### Test Chat Endpoint

```bash
curl -X POST http://localhost:3000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Cookie: <your-auth-cookie>" \
  -d '{"message":"Hello JOBI","task_type":"ASSISTANT","ui_context":{"route":"/dashboard"}}'
```

### Test Embedding Endpoint

```bash
curl -X POST http://localhost:3000/api/ai/embed \
  -H "Content-Type: application/json" \
  -H "Cookie: <your-auth-cookie>" \
  -d '{"texts":["test text"],"namespace":"test"}'
```

### Trigger CEO Report (Manual)

```bash
curl -X POST http://localhost:3000/api/cron/ceo-report \
  -H "x-cron-secret: your-cron-secret" \
  -H "Content-Type: application/json" \
  -d '{"report_type":"manual"}'
```

---

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/ai/chat` | POST | Main chat with context and memory |
| `/api/ai/embed` | POST | Generate embeddings for texts |
| `/api/ai/ingest` | POST | Ingest content into knowledge base |
| `/api/ai/ingest` | GET | Get knowledge base stats |
| `/api/cron/ceo-report` | POST | Generate CEO reports (secured) |

---

## Features

### Global AI Assistant (JOBI)
- Floating button on all dashboard pages
- Right-side drawer chat interface
- Task type selector (Assistant, CEO Insight, Manager Report, Ops)
- Citations from RAG knowledge base
- Data coverage transparency

### CEO Reports
- /ceo page (owner-only access)
- Daily/Weekly/Monthly reports
- Manual generation
- Data coverage section
- Ethical, outcome-based insights

### Model Routing
| Task Type | Primary Model | Fallback |
|-----------|--------------|----------|
| ASSISTANT | gemini-2.5-flash | gemini-2.0-flash |
| CEO_INSIGHT | gemini-2.5-pro | gemini-2.5-pro (older) |
| MANAGER_REPORT | gemini-2.5-pro | gemini-2.5-pro (older) |
| OPS_AUTOMATION | gemini-2.5-flash | gemini-2.0-flash |

---

## Architecture

```
src/
├── app/api/ai/          # API routes
│   ├── chat/route.ts
│   ├── embed/route.ts
│   └── ingest/route.ts
├── app/api/cron/        # Cron endpoints
│   └── ceo-report/route.ts
├── app/(dashboard)/ceo/ # CEO reports page
├── components/ai/       # UI components
│   ├── AskJobiButton.tsx
│   ├── JobiDrawer.tsx
│   └── index.tsx
└── lib/ai/              # Core AI logic
    ├── auth.ts          # Org derivation
    ├── context-engine.ts
    ├── gemini-client.ts
    ├── key-pool.ts
    ├── model-router.ts
    ├── rate-limiter.ts
    └── memory/
        ├── conversation-memory.ts
        └── org-memory.ts
```

---

## Security

1. **org_id derived server-side** - Never trusted from client
2. **DB-based rate limiting** - Survives serverless cold starts
3. **RLS policies** - Tenant isolation at database level
4. **CEO access control** - Reports only visible to org owners
5. **Safe key logging** - Only key index logged, never full keys
