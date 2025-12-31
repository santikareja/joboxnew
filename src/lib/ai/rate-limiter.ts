/**
 * JOBI AI - Rate Limiter
 * 
 * DB-based rate limiting that survives serverless cold starts.
 * Limits requests per user per org per hour.
 */

import { createClient } from '@/lib/supabase/server'

// Config
const REQUESTS_PER_HOUR = 60
const WINDOW_SIZE_HOURS = 1

export interface RateLimitResult {
    allowed: boolean
    remaining: number
    resetAt: Date
}

/**
 * Check and update rate limit for a user
 * Returns whether the request is allowed
 */
export async function checkRateLimit(
    orgId: string,
    userId: string
): Promise<RateLimitResult> {
    const supabase = await createClient()
    const now = new Date()

    // Calculate window start (truncate to hour)
    const windowStart = new Date(now)
    windowStart.setMinutes(0, 0, 0)

    // Calculate reset time
    const resetAt = new Date(windowStart)
    resetAt.setHours(resetAt.getHours() + WINDOW_SIZE_HOURS)

    try {
        // Try to get or create rate limit record
        // Using upsert with ON CONFLICT to atomically increment
        const { data, error } = await supabase.rpc('increment_rate_limit', {
            p_org_id: orgId,
            p_user_id: userId,
            p_window_start: windowStart.toISOString(),
            p_limit: REQUESTS_PER_HOUR,
        })

        if (error) {
            // If function doesn't exist, fall back to manual check
            console.warn('[RateLimiter] RPC not available, using fallback')
            return await fallbackRateLimit(supabase, orgId, userId, windowStart, resetAt)
        }

        const count = data?.count || 0
        const allowed = count <= REQUESTS_PER_HOUR
        const remaining = Math.max(0, REQUESTS_PER_HOUR - count)

        return { allowed, remaining, resetAt }
    } catch (error) {
        console.error('[RateLimiter] Error:', error)
        // Fail open to not block users on errors
        return { allowed: true, remaining: REQUESTS_PER_HOUR, resetAt }
    }
}

/**
 * Fallback rate limiting when RPC function not available
 */
async function fallbackRateLimit(
    supabase: any,
    orgId: string,
    userId: string,
    windowStart: Date,
    resetAt: Date
): Promise<RateLimitResult> {
    // Get current count
    const { data: existing } = await supabase
        .from('ai_rate_limits')
        .select('request_count')
        .eq('org_id', orgId)
        .eq('user_id', userId)
        .eq('window_start', windowStart.toISOString())
        .single()

    const currentCount = existing?.request_count || 0

    if (currentCount >= REQUESTS_PER_HOUR) {
        return {
            allowed: false,
            remaining: 0,
            resetAt,
        }
    }

    // Increment (non-atomic, but good enough for fallback)
    if (existing) {
        await supabase
            .from('ai_rate_limits')
            .update({ request_count: currentCount + 1 })
            .eq('org_id', orgId)
            .eq('user_id', userId)
            .eq('window_start', windowStart.toISOString())
    } else {
        await supabase
            .from('ai_rate_limits')
            .insert({
                org_id: orgId,
                user_id: userId,
                window_start: windowStart.toISOString(),
                request_count: 1,
            })
    }

    return {
        allowed: true,
        remaining: REQUESTS_PER_HOUR - currentCount - 1,
        resetAt,
    }
}

/**
 * Get remaining requests for a user
 */
export async function getRemainingRequests(
    orgId: string,
    userId: string
): Promise<number> {
    const supabase = await createClient()

    const windowStart = new Date()
    windowStart.setMinutes(0, 0, 0)

    const { data } = await supabase
        .from('ai_rate_limits')
        .select('request_count')
        .eq('org_id', orgId)
        .eq('user_id', userId)
        .eq('window_start', windowStart.toISOString())
        .single()

    const used = data?.request_count || 0
    return Math.max(0, REQUESTS_PER_HOUR - used)
}
