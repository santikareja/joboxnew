-- ============================================
-- JOBI AI Integration - Phase 0: Org Foundation
-- ============================================
-- This migration creates the organization model required for
-- tenant isolation and CEO access control.

-- ============================================
-- Organizations Table
-- ============================================
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE, -- Optional URL-friendly identifier
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for owner lookup
CREATE INDEX IF NOT EXISTS idx_organizations_owner ON organizations(owner_id);

-- ============================================
-- Organization Members Table
-- ============================================
CREATE TABLE IF NOT EXISTS organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'manager', 'member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(org_id, user_id)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_org_members_org ON organization_members(org_id);
CREATE INDEX IF NOT EXISTS idx_org_members_user ON organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_org_members_role ON organization_members(org_id, role);

-- ============================================
-- AI Rate Limits Table (DB-based for serverless durability)
-- ============================================
CREATE TABLE IF NOT EXISTS ai_rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  window_start TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(org_id, user_id, window_start)
);

-- Index for rate limit lookups
CREATE INDEX IF NOT EXISTS idx_rate_limits_lookup ON ai_rate_limits(org_id, user_id, window_start);

-- ============================================
-- Row Level Security Policies
-- ============================================

-- Enable RLS on all tables
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_rate_limits ENABLE ROW LEVEL SECURITY;

-- Organizations: Users can only see orgs they belong to
CREATE POLICY "Members can view their org" ON organizations
  FOR SELECT USING (
    id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

-- Organizations: Only owners can update
CREATE POLICY "Owners can update org" ON organizations
  FOR UPDATE USING (owner_id = auth.uid());

-- Organizations: Authenticated users can create (they become owner)
CREATE POLICY "Users can create org" ON organizations
  FOR INSERT WITH CHECK (owner_id = auth.uid());

-- Organization Members: Can view members in same org
CREATE POLICY "View org members" ON organization_members
  FOR SELECT USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

-- Organization Members: Owners/admins can manage members
CREATE POLICY "Admins manage members" ON organization_members
  FOR ALL USING (
    org_id IN (
      SELECT org_id FROM organization_members 
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

-- Rate Limits: Server-side only (no direct user access)
-- These will be accessed via service role key from API routes
CREATE POLICY "Service role only" ON ai_rate_limits
  FOR ALL USING (false); -- No user access, only service role

-- ============================================
-- Helper Function: Get user's primary org
-- ============================================
CREATE OR REPLACE FUNCTION get_user_primary_org(p_user_id UUID)
RETURNS UUID AS $$
  SELECT org_id 
  FROM organization_members 
  WHERE user_id = p_user_id 
  ORDER BY 
    CASE role 
      WHEN 'owner' THEN 1 
      WHEN 'admin' THEN 2 
      WHEN 'manager' THEN 3 
      ELSE 4 
    END,
    joined_at ASC
  LIMIT 1;
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- ============================================
-- Helper Function: Check if user is org owner
-- ============================================
CREATE OR REPLACE FUNCTION is_org_owner(p_user_id UUID, p_org_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM organization_members 
    WHERE user_id = p_user_id 
      AND org_id = p_org_id 
      AND role = 'owner'
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- ============================================
-- Trigger: Auto-add owner as member on org creation
-- ============================================
CREATE OR REPLACE FUNCTION auto_add_owner_as_member()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO organization_members (org_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner')
  ON CONFLICT (org_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_auto_add_owner ON organizations;
CREATE TRIGGER trg_auto_add_owner
  AFTER INSERT ON organizations
  FOR EACH ROW
  EXECUTE FUNCTION auto_add_owner_as_member();

-- ============================================
-- Trigger: Update updated_at on organizations
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_organizations_updated_at ON organizations;
CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();
