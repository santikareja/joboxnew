/**
 * JOBI AI - Auth Utilities
 * 
 * Server-side utilities for deriving org_id from session
 * and verifying user permissions.
 */

import { createClient } from '@/lib/supabase/server'

export interface AuthContext {
    userId: string
    orgId: string
    userRole: 'owner' | 'admin' | 'manager' | 'member'
    email: string
    fullName: string
}

export interface AuthError {
    code: 'UNAUTHORIZED' | 'NO_ORG' | 'FORBIDDEN'
    message: string
}

/**
 * Get authenticated user context with org derivation
 * 
 * IMPORTANT: org_id is NEVER accepted from client.
 * It is always derived from session + membership.
 */
export async function getAuthContext(): Promise<AuthContext | AuthError> {
    const supabase = await createClient()

    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
        return {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
        }
    }

    // Get user's organization membership
    const { data: membership, error: memberError } = await supabase
        .from('organization_members')
        .select('org_id, role')
        .eq('user_id', user.id)
        .order('joined_at', { ascending: true })
        .limit(1)
        .single()

    if (memberError || !membership) {
        // User has no org - this is okay for new users
        // They need to create or join an org first
        return {
            code: 'NO_ORG',
            message: 'No organization found. Please create or join an organization.',
        }
    }

    return {
        userId: user.id,
        orgId: membership.org_id,
        userRole: membership.role as AuthContext['userRole'],
        email: user.email || '',
        fullName: user.user_metadata?.full_name || 'Unknown',
    }
}

/**
 * Check if user is authorized for a specific org
 * (used when orgId is passed for filtering among user's orgs)
 */
export async function verifyOrgAccess(
    userId: string,
    orgId: string
): Promise<{ allowed: boolean; role?: string }> {
    const supabase = await createClient()

    const { data: membership } = await supabase
        .from('organization_members')
        .select('role')
        .eq('user_id', userId)
        .eq('org_id', orgId)
        .single()

    if (!membership) {
        return { allowed: false }
    }

    return { allowed: true, role: membership.role }
}

/**
 * Check if user is org owner (CEO)
 */
export async function isOrgOwner(
    userId: string,
    orgId: string
): Promise<boolean> {
    const supabase = await createClient()

    const { data } = await supabase
        .from('organization_members')
        .select('role')
        .eq('user_id', userId)
        .eq('org_id', orgId)
        .eq('role', 'owner')
        .single()

    return !!data
}

/**
 * Check if auth result is an error
 */
export function isAuthError(
    result: AuthContext | AuthError
): result is AuthError {
    return 'code' in result
}
