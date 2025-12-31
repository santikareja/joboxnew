-- ============================================
-- JOBI AI Integration - Phase 1: AI Tables
-- ============================================
-- This migration creates AI-specific tables including
-- conversation memory, RAG embeddings, and CEO reports.

-- ============================================
-- Enable pgvector Extension (REQUIRED for RAG)
-- ============================================
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================
-- AI Conversations Table
-- ============================================
CREATE TABLE IF NOT EXISTS ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_ai_conversations_org ON ai_conversations(org_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON ai_conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_updated ON ai_conversations(updated_at DESC);

-- ============================================
-- AI Messages Table
-- ============================================
CREATE TABLE IF NOT EXISTS ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  token_estimate INTEGER,
  metadata JSONB DEFAULT '{}', -- For citations, model info, etc.
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_ai_messages_conversation ON ai_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_ai_messages_created ON ai_messages(conversation_id, created_at);

-- ============================================
-- AI Conversation Summaries Table (Rolling)
-- ============================================
CREATE TABLE IF NOT EXISTS ai_conversation_summaries (
  conversation_id UUID PRIMARY KEY REFERENCES ai_conversations(id) ON DELETE CASCADE,
  summary_text TEXT NOT NULL,
  messages_summarized INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- Knowledge Chunks Table (RAG with pgvector)
-- ============================================
CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL, -- 'transcription', 'task', 'doc', 'calendar', etc.
  source_id TEXT, -- Original record ID
  chunk_text TEXT NOT NULL,
  chunk_metadata JSONB DEFAULT '{}', -- Additional context (timestamp, author, etc.)
  embedding vector(768), -- Gemini embedding dimension
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_org ON knowledge_chunks(org_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_source ON knowledge_chunks(org_id, source_type);

-- Vector similarity index (IVFFlat for approximate nearest neighbor)
-- Note: Requires at least 100 rows to be effective; will work but slower with fewer rows
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_embedding ON knowledge_chunks 
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- ============================================
-- CEO Reports Table
-- ============================================
CREATE TABLE IF NOT EXISTS ceo_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  report_type TEXT NOT NULL DEFAULT 'daily' CHECK (report_type IN ('daily', 'weekly', 'monthly', 'manual')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  report_markdown TEXT NOT NULL,
  data_coverage JSONB NOT NULL DEFAULT '{}', -- What sources were used/missing
  model_used TEXT, -- Which AI model generated this
  generation_latency_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  visibility TEXT NOT NULL DEFAULT 'ceo_only' CHECK (visibility IN ('ceo_only', 'leadership', 'all_members'))
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_ceo_reports_org ON ceo_reports(org_id);
CREATE INDEX IF NOT EXISTS idx_ceo_reports_period ON ceo_reports(org_id, period_end DESC);

-- ============================================
-- Row Level Security Policies
-- ============================================

-- Enable RLS
ALTER TABLE ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_conversation_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE ceo_reports ENABLE ROW LEVEL SECURITY;

-- AI Conversations: Users see only their own
CREATE POLICY "Own conversations" ON ai_conversations
  FOR ALL USING (user_id = auth.uid());

-- AI Messages: Access via conversation ownership
CREATE POLICY "Own messages" ON ai_messages
  FOR ALL USING (
    conversation_id IN (SELECT id FROM ai_conversations WHERE user_id = auth.uid())
  );

-- AI Conversation Summaries: Access via conversation ownership
CREATE POLICY "Own summaries" ON ai_conversation_summaries
  FOR ALL USING (
    conversation_id IN (SELECT id FROM ai_conversations WHERE user_id = auth.uid())
  );

-- Knowledge Chunks: Org members can read (write via service role only)
CREATE POLICY "Org members read knowledge" ON knowledge_chunks
  FOR SELECT USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

-- CEO Reports: Only org owners can view ceo_only reports
CREATE POLICY "CEO only reports" ON ceo_reports
  FOR SELECT USING (
    CASE visibility
      WHEN 'ceo_only' THEN
        org_id IN (
          SELECT org_id FROM organization_members 
          WHERE user_id = auth.uid() AND role = 'owner'
        )
      WHEN 'leadership' THEN
        org_id IN (
          SELECT org_id FROM organization_members 
          WHERE user_id = auth.uid() AND role IN ('owner', 'admin', 'manager')
        )
      ELSE
        org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
    END
  );

-- ============================================
-- Triggers
-- ============================================

-- Update conversation updated_at on new message
CREATE OR REPLACE FUNCTION update_conversation_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE ai_conversations 
  SET updated_at = now() 
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_message_updates_conversation ON ai_messages;
CREATE TRIGGER trg_message_updates_conversation
  AFTER INSERT ON ai_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_timestamp();

-- ============================================
-- Helper Function: Semantic Search
-- ============================================
CREATE OR REPLACE FUNCTION search_knowledge(
  p_org_id UUID,
  p_query_embedding vector(768),
  p_limit INTEGER DEFAULT 8,
  p_source_types TEXT[] DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  source_type TEXT,
  source_id TEXT,
  chunk_text TEXT,
  chunk_metadata JSONB,
  similarity FLOAT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    k.id,
    k.source_type,
    k.source_id,
    k.chunk_text,
    k.chunk_metadata,
    1 - (k.embedding <=> p_query_embedding) AS similarity
  FROM knowledge_chunks k
  WHERE k.org_id = p_org_id
    AND (p_source_types IS NULL OR k.source_type = ANY(p_source_types))
    AND k.embedding IS NOT NULL
  ORDER BY k.embedding <=> p_query_embedding
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;
