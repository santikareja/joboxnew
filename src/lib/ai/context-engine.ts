/**
 * JOBI AI - Context Engine
 * 
 * Route-aware context builder that collects relevant data
 * based on the current page/route and reports honest data coverage.
 */

import { createClient } from '@/lib/supabase/server'

export interface DataCoverage {
    sourcesUsed: string[]
    sourcesMissing: string[]
    coverageNote: string
}

export interface ContextResult {
    contextText: string
    dataCoverage: DataCoverage
}

export interface UIContext {
    route: string
    selectedWorkspaceId?: string
    selectedRoomId?: string
    selectedUserIds?: string[]
    timeRange?: 'today' | '7d' | '30d'
}

interface UserProfile {
    id: string
    email: string
    fullName: string
    avatarUrl?: string
}

interface OrgInfo {
    id: string
    name: string
    memberCount: number
    userRole: string
}

/**
 * Build context for AI based on the current route and user context
 */
export async function buildContext(
    orgId: string,
    userId: string,
    uiContext: UIContext
): Promise<ContextResult> {
    const supabase = await createClient()

    const sourcesUsed: string[] = []
    const sourcesMissing: string[] = []
    const contextParts: string[] = []

    // Always try to get user profile
    const userProfile = await getUserProfile(supabase, userId)
    if (userProfile) {
        sourcesUsed.push('user_profile')
        contextParts.push(formatUserContext(userProfile))
    } else {
        sourcesMissing.push('user_profile')
    }

    // Always try to get org info
    const orgInfo = await getOrgInfo(supabase, orgId, userId)
    if (orgInfo) {
        sourcesUsed.push('organization')
        contextParts.push(formatOrgContext(orgInfo))
    } else {
        sourcesMissing.push('organization')
    }

    // Route-specific context
    const route = uiContext.route.toLowerCase()

    if (route.startsWith('/office')) {
        await buildOfficeContext(supabase, orgId, contextParts, sourcesUsed, sourcesMissing)
    } else if (route.startsWith('/workspace')) {
        await buildWorkspaceContext(
            supabase,
            orgId,
            uiContext.selectedWorkspaceId,
            contextParts,
            sourcesUsed,
            sourcesMissing
        )
    } else if (route.startsWith('/dashboard')) {
        await buildDashboardContext(supabase, orgId, contextParts, sourcesUsed, sourcesMissing)
    }

    // Generate coverage note
    const coverageNote = generateCoverageNote(sourcesUsed, sourcesMissing)

    return {
        contextText: contextParts.join('\n\n'),
        dataCoverage: {
            sourcesUsed,
            sourcesMissing,
            coverageNote,
        },
    }
}

/**
 * Get user profile from auth
 */
async function getUserProfile(supabase: any, userId: string): Promise<UserProfile | null> {
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return null

        return {
            id: user.id,
            email: user.email || '',
            fullName: user.user_metadata?.full_name || 'Unknown User',
            avatarUrl: user.user_metadata?.avatar_url,
        }
    } catch {
        return null
    }
}

/**
 * Get organization info
 */
async function getOrgInfo(
    supabase: any,
    orgId: string,
    userId: string
): Promise<OrgInfo | null> {
    try {
        // Try to get org details
        const { data: org, error: orgError } = await supabase
            .from('organizations')
            .select('id, name')
            .eq('id', orgId)
            .single()

        if (orgError || !org) return null

        // Get member count
        const { count: memberCount } = await supabase
            .from('organization_members')
            .select('*', { count: 'exact', head: true })
            .eq('org_id', orgId)

        // Get user's role
        const { data: membership } = await supabase
            .from('organization_members')
            .select('role')
            .eq('org_id', orgId)
            .eq('user_id', userId)
            .single()

        return {
            id: org.id,
            name: org.name,
            memberCount: memberCount || 0,
            userRole: membership?.role || 'member',
        }
    } catch {
        return null
    }
}

/**
 * Build context for /office route
 */
async function buildOfficeContext(
    supabase: any,
    orgId: string,
    contextParts: string[],
    sourcesUsed: string[],
    sourcesMissing: string[]
): Promise<void> {
    // Presence data would come from real-time, not DB
    // For now, mark as missing since we can't query real-time state from here
    sourcesMissing.push('presence')

    // Try transcriptions
    await tryGetTranscriptions(supabase, orgId, contextParts, sourcesUsed, sourcesMissing)
}

/**
 * Build context for /workspace route
 */
async function buildWorkspaceContext(
    supabase: any,
    orgId: string,
    workspaceId: string | undefined,
    contextParts: string[],
    sourcesUsed: string[],
    sourcesMissing: string[]
): Promise<void> {
    // Check if workspace_nodes table exists
    try {
        const { data: nodes, error } = await supabase
            .from('workspace_nodes')
            .select('id, data')
            .eq('org_id', orgId)
            .limit(10)

        if (error) {
            // Table doesn't exist or no access
            sourcesMissing.push('workspace_nodes')
        } else if (nodes && nodes.length > 0) {
            sourcesUsed.push('workspace_nodes')
            contextParts.push(formatWorkspaceNodes(nodes))
        } else {
            sourcesMissing.push('workspace_nodes')
        }
    } catch {
        sourcesMissing.push('workspace_nodes')
    }
}

/**
 * Build context for /dashboard route
 */
async function buildDashboardContext(
    supabase: any,
    orgId: string,
    contextParts: string[],
    sourcesUsed: string[],
    sourcesMissing: string[]
): Promise<void> {
    // Try to get task summary
    try {
        const { data: nodes, error } = await supabase
            .from('workspace_nodes')
            .select('data')
            .eq('org_id', orgId)

        if (!error && nodes) {
            const tasks = nodes.filter((n: any) => n.data?.type === 'task')
            if (tasks.length > 0) {
                sourcesUsed.push('tasks')

                const overdue = tasks.filter((t: any) => {
                    const dueDate = t.data?.dueDate
                    return dueDate && new Date(dueDate) < new Date()
                })

                contextParts.push(`## Task Summary
- Total tasks: ${tasks.length}
- Overdue tasks: ${overdue.length}`)
            } else {
                sourcesMissing.push('tasks')
            }
        } else {
            sourcesMissing.push('tasks')
        }
    } catch {
        sourcesMissing.push('tasks')
    }

    // Calendar data (mock/missing for now)
    sourcesMissing.push('calendar')
}

/**
 * Try to get recent transcriptions
 */
async function tryGetTranscriptions(
    supabase: any,
    orgId: string,
    contextParts: string[],
    sourcesUsed: string[],
    sourcesMissing: string[]
): Promise<void> {
    try {
        const { data: transcriptions, error } = await supabase
            .from('transcriptions')
            .select('id, text, created_at')
            .eq('org_id', orgId)
            .order('created_at', { ascending: false })
            .limit(5)

        if (error) {
            sourcesMissing.push('transcriptions')
        } else if (transcriptions && transcriptions.length > 0) {
            sourcesUsed.push('transcriptions')
            contextParts.push(formatTranscriptions(transcriptions))
        } else {
            sourcesMissing.push('transcriptions')
        }
    } catch {
        sourcesMissing.push('transcriptions')
    }
}

/**
 * Format user context for prompt
 */
function formatUserContext(profile: UserProfile): string {
    return `## Current User
- Name: ${profile.fullName}
- Email: ${profile.email}`
}

/**
 * Format org context for prompt
 */
function formatOrgContext(org: OrgInfo): string {
    return `## Organization
- Name: ${org.name}
- Members: ${org.memberCount}
- Your Role: ${org.userRole}`
}

/**
 * Format workspace nodes for prompt
 */
function formatWorkspaceNodes(nodes: any[]): string {
    const items = nodes.slice(0, 5).map(n => {
        const data = n.data || {}
        return `- ${data.title || data.label || 'Untitled'} (${data.status || 'unknown'})`
    })

    return `## Workspace Items
${items.join('\n')}`
}

/**
 * Format transcriptions for prompt
 */
function formatTranscriptions(transcriptions: any[]): string {
    const items = transcriptions.slice(0, 3).map(t =>
        `- "${t.text?.substring(0, 100)}${t.text?.length > 100 ? '...' : ''}"`
    )

    return `## Recent Transcriptions
${items.join('\n')}`
}

/**
 * Generate coverage note based on available/missing sources
 */
function generateCoverageNote(used: string[], missing: string[]): string {
    if (missing.length === 0) {
        return 'Full data coverage available.'
    }

    if (used.length === 0) {
        return 'No organizational data available. Responses will be based on general knowledge only.'
    }

    const usedStr = used.join(', ')
    const missingStr = missing.join(', ')

    return `Data available: ${usedStr}. Not available: ${missingStr}. Insights are based on available data only.`
}
