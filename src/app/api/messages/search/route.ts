import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// GET /api/messages/search - Search messages and transcripts
export async function GET(request: NextRequest) {
    try {
        const supabase = await createClient()

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Get query params
        const { searchParams } = new URL(request.url)
        const query = searchParams.get('q')
        const channelId = searchParams.get('channel_id')
        const userId = searchParams.get('user_id')
        const limit = parseInt(searchParams.get('limit') || '50')

        if (!query || query.trim().length < 2) {
            return NextResponse.json({ error: 'Query must be at least 2 characters' }, { status: 400 })
        }

        // Get user's org
        const { data: membership } = await supabase
            .from('organization_members')
            .select('org_id')
            .eq('user_id', user.id)
            .single()

        if (!membership) {
            return NextResponse.json({ error: 'No organization found' }, { status: 404 })
        }

        // Use the search_messages function
        const { data: results, error } = await supabase.rpc('search_messages', {
            p_org_id: membership.org_id,
            p_query: query.trim(),
            p_channel_id: channelId || null,
            p_user_id: userId || null,
            p_limit: limit,
        })

        if (error) {
            console.error('Search error:', error)

            // Fallback to simple ILIKE search if RPC fails
            let fallbackQuery = supabase
                .from('messages')
                .select(`
          id,
          channel_id,
          dm_id,
          user_id,
          content,
          message_type,
          created_at,
          ptt_transcripts (transcript_text)
        `)
                .ilike('content', `%${query.trim()}%`)
                .order('created_at', { ascending: false })
                .limit(limit)

            if (channelId) {
                fallbackQuery = fallbackQuery.eq('channel_id', channelId)
            }
            if (userId) {
                fallbackQuery = fallbackQuery.eq('user_id', userId)
            }

            const { data: fallbackResults, error: fallbackError } = await fallbackQuery

            if (fallbackError) {
                return NextResponse.json({ error: 'Search failed' }, { status: 500 })
            }

            return NextResponse.json({
                results: fallbackResults || [],
                query: query.trim(),
            })
        }

        // Fetch user details
        const userIds = [...new Set(results?.map((r: any) => r.user_id) || [])]
        const { data: users } = await supabase.auth.admin.listUsers()

        const userMap = new Map(
            users.users
                .filter(u => userIds.includes(u.id))
                .map(u => [u.id, {
                    id: u.id,
                    name: u.user_metadata?.full_name || 'Unknown',
                    avatar: u.user_metadata?.avatar_url,
                }])
        )

        // Attach user info
        const enrichedResults = results?.map((r: any) => ({
            ...r,
            user: userMap.get(r.user_id) || { id: r.user_id, name: 'Unknown', avatar: null }
        })) || []

        return NextResponse.json({
            results: enrichedResults,
            query: query.trim(),
        })
    } catch (error) {
        console.error('Search GET error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
