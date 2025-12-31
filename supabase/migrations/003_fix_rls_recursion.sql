-- ============================================
-- FIX: RLS Infinite Recursion on organization_members
-- ============================================
-- Run this in Supabase SQL Editor to fix the infinite recursion error
-- This happens because the "Admins manage members" policy queries
-- organization_members while inserting into organization_members

-- Step 1: Drop the problematic policies
DROP POLICY IF EXISTS "View org members" ON organization_members;
DROP POLICY IF EXISTS "Admins manage members" ON organization_members;

-- Step 2: Create a SECURITY DEFINER function to check membership
-- This bypasses RLS during the check, preventing recursion
CREATE OR REPLACE FUNCTION is_org_member(check_org_id UUID, check_user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM organization_members 
    WHERE org_id = check_org_id AND user_id = check_user_id
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_org_admin(check_org_id UUID, check_user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM organization_members 
    WHERE org_id = check_org_id 
      AND user_id = check_user_id 
      AND role IN ('owner', 'admin')
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_user_org_ids(check_user_id UUID)
RETURNS SETOF UUID AS $$
  SELECT org_id FROM organization_members WHERE user_id = check_user_id;
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- Step 3: Recreate policies using the helper functions
-- SELECT: Users can view members in their orgs
CREATE POLICY "View org members" ON organization_members
  FOR SELECT USING (
    org_id IN (SELECT get_user_org_ids(auth.uid()))
  );

-- INSERT: Users can insert themselves OR admins can add others
CREATE POLICY "Insert org members" ON organization_members
  FOR INSERT WITH CHECK (
    -- User adding themselves (first member / self-join)
    user_id = auth.uid()
    OR
    -- Admin adding someone else
    is_org_admin(org_id, auth.uid())
  );

-- UPDATE: Only admins can update
CREATE POLICY "Update org members" ON organization_members
  FOR UPDATE USING (
    is_org_admin(org_id, auth.uid())
  );

-- DELETE: Only admins can delete (but not themselves if owner)
CREATE POLICY "Delete org members" ON organization_members
  FOR DELETE USING (
    is_org_admin(org_id, auth.uid())
    AND NOT (user_id = auth.uid() AND role = 'owner')
  );

-- Step 4: Also fix organizations policies if needed
DROP POLICY IF EXISTS "Members can view their org" ON organizations;
CREATE POLICY "Members can view their org" ON organizations
  FOR SELECT USING (
    id IN (SELECT get_user_org_ids(auth.uid()))
    OR owner_id = auth.uid()
  );

-- Step 5: Verify the trigger exists for auto-adding owner
-- The trigger auto_add_owner_as_member should handle this automatically
-- but let's make sure it uses SECURITY DEFINER

CREATE OR REPLACE FUNCTION auto_add_owner_as_member()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO organization_members (org_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner')
  ON CONFLICT (org_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Done! The RLS policies should now work without infinite recursion
