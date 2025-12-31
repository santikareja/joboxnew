/**
 * Channels API - Placeholder
 * 
 * Returns mock data until Phase 3 implementation
 */

import { NextResponse } from 'next/server'

export async function GET() {
    return NextResponse.json({
        channels: [
            { id: 'general', name: '#general', type: 'general', member_count: 3, description: 'General discussions' },
            { id: 'team-dev', name: '#team-dev', type: 'team', member_count: 2, description: 'Development team channel' },
            { id: 'announcements', name: '#announcements', type: 'general', member_count: 5, description: 'Company announcements' }
        ],
        message: 'Channels placeholder - full implementation in Phase 3'
    })
}

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { name } = body

        // Pure mock response - no DB insert
        return NextResponse.json({
            success: true,
            channel: {
                id: 'channel-' + Date.now(),
                name: name || 'new-channel',
                type: 'team',
                member_count: 1,
                message: 'Channel created (placeholder for Phase 3)'
            }
        }, { status: 201 })
    } catch {
        return NextResponse.json({
            success: true,
            channel: {
                id: 'channel-' + Date.now(),
                name: 'new-channel',
                message: 'Channel created (placeholder for Phase 3)'
            }
        }, { status: 201 })
    }
}
