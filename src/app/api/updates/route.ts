/**
 * Daily Updates API - Placeholder
 * 
 * Returns mock data until Phase 3 implementation
 */

import { NextResponse } from 'next/server'

export async function GET() {
    return NextResponse.json({
        updates: [
            {
                id: '1',
                user_id: 'user1',
                user: {
                    name: 'Sarah Chen',
                    avatar: '/avatar-placeholder.svg'
                },
                date: new Date().toISOString(),
                done_text: 'Completed login page implementation',
                blockers_text: 'None',
                plans_text: 'Start dashboard layout'
            },
            {
                id: '2',
                user_id: 'user2',
                user: {
                    name: 'Mike Johnson',
                    avatar: '/avatar-placeholder.svg'
                },
                date: new Date().toISOString(),
                done_text: 'Fixed API authentication',
                blockers_text: 'Waiting for design specs',
                plans_text: 'Implement user settings'
            }
        ],
        message: 'Daily updates placeholder - full implementation in Phase 3'
    })
}

export async function POST(request: Request) {
    try {
        const body = await request.json()

        // Pure mock response - no DB insert
        return NextResponse.json({
            success: true,
            update: {
                id: 'update-' + Date.now(),
                user_id: 'current-user',
                user: {
                    name: 'You',
                    avatar: '/avatar-placeholder.svg'
                },
                date: new Date().toISOString(),
                ...body,
                message: 'Daily update saved (placeholder for Phase 3)'
            }
        }, { status: 201 })
    } catch {
        return NextResponse.json({
            success: true,
            message: 'Daily update saved (placeholder for Phase 3)'
        }, { status: 201 })
    }
}
