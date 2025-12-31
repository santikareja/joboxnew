/**
 * Channel Messages API - Placeholder
 * 
 * Returns mock messages until Phase 3 implementation
 */

import { NextRequest, NextResponse } from 'next/server'

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id: channelId } = await params

    return NextResponse.json({
        messages: [
            {
                id: '1',
                channel_id: channelId,
                content: `Welcome to #${channelId}! This is a placeholder message. Full messaging implementation coming in Phase 3.`,
                message_type: 'system',
                pinned: false,
                created_at: new Date().toISOString(),
                user: {
                    id: 'system',
                    name: 'JOBI System',
                    avatar: '/avatar-placeholder.svg'
                }
            }
        ],
        has_more: false,
        message: 'Messages placeholder - full implementation in Phase 3'
    })
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { content } = body

        return NextResponse.json({
            success: true,
            message: {
                id: 'msg-' + Date.now(),
                content: content || 'Message sent!',
                message_type: 'text',
                pinned: false,
                created_at: new Date().toISOString(),
                user: {
                    id: 'current-user',
                    name: 'You',
                    avatar: '/avatar-placeholder.svg'
                },
                note: 'Message sent (placeholder for Phase 3)'
            }
        }, { status: 201 })
    } catch {
        return NextResponse.json({
            success: true,
            message: {
                id: 'msg-' + Date.now(),
                content: 'Message sent!',
                message_type: 'text',
                pinned: false,
                created_at: new Date().toISOString(),
                user: {
                    id: 'current-user',
                    name: 'You',
                    avatar: '/avatar-placeholder.svg'
                }
            }
        }, { status: 201 })
    }
}
