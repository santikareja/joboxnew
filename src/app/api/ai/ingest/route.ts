/**
 * JOBI AI - Ingest API
 * 
 * POST /api/ai/ingest
 * 
 * Ingest content into the organization's knowledge base
 * for RAG retrieval.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext, isAuthError } from '@/lib/ai/auth'
import { ingestContent, getKnowledgeStats } from '@/lib/ai/memory/org-memory'

interface IngestRequest {
    source_type: string
    items: Array<{
        source_id?: string
        text: string
        metadata?: Record<string, any>
    }>
}

const MAX_ITEMS_PER_REQUEST = 50

export async function POST(request: NextRequest) {
    try {
        // 1. Authenticate - only admins+ can ingest
        const authResult = await getAuthContext()

        if (isAuthError(authResult)) {
            return NextResponse.json(
                { error: authResult.message, code: authResult.code },
                { status: authResult.code === 'UNAUTHORIZED' ? 401 : 400 }
            )
        }

        const { orgId, userRole } = authResult

        // Only allow owner/admin to ingest knowledge
        if (!['owner', 'admin'].includes(userRole)) {
            return NextResponse.json(
                { error: 'Only organization admins can ingest knowledge', code: 'FORBIDDEN' },
                { status: 403 }
            )
        }

        // 2. Parse request body
        const body: IngestRequest = await request.json()

        if (!body.source_type?.trim()) {
            return NextResponse.json(
                { error: 'source_type is required' },
                { status: 400 }
            )
        }

        if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
            return NextResponse.json(
                { error: 'items array is required' },
                { status: 400 }
            )
        }

        if (body.items.length > MAX_ITEMS_PER_REQUEST) {
            return NextResponse.json(
                { error: `Maximum ${MAX_ITEMS_PER_REQUEST} items per request` },
                { status: 400 }
            )
        }

        // Validate items have text
        const validItems = body.items.filter(i => i.text?.trim())
        if (validItems.length === 0) {
            return NextResponse.json(
                { error: 'At least one item must have non-empty text' },
                { status: 400 }
            )
        }

        // 3. Ingest content
        const result = await ingestContent(orgId, body.source_type, validItems)

        // 4. Get updated stats
        const stats = await getKnowledgeStats(orgId)

        // 5. Return response
        return NextResponse.json({
            ingested: result.ingested,
            errors: result.errors,
            stats,
        })

    } catch (error: any) {
        console.error('[/api/ai/ingest] Error:', error)

        if (error.code === 'AI_BUSY' || error.code === 'ALL_KEYS_COOLDOWN') {
            return NextResponse.json(
                {
                    error: error.message,
                    code: error.code,
                    retryAfterSec: error.retryAfterSec || 30,
                },
                { status: 503 }
            )
        }

        return NextResponse.json(
            { error: 'Failed to ingest content' },
            { status: 500 }
        )
    }
}

/**
 * GET /api/ai/ingest
 * 
 * Get knowledge base stats for the organization
 */
export async function GET(request: NextRequest) {
    try {
        const authResult = await getAuthContext()

        if (isAuthError(authResult)) {
            return NextResponse.json(
                { error: authResult.message, code: authResult.code },
                { status: authResult.code === 'UNAUTHORIZED' ? 401 : 400 }
            )
        }

        const stats = await getKnowledgeStats(authResult.orgId)

        return NextResponse.json({ stats })

    } catch (error: any) {
        console.error('[/api/ai/ingest] GET Error:', error)
        return NextResponse.json(
            { error: 'Failed to get stats' },
            { status: 500 }
        )
    }
}
