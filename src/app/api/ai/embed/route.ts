/**
 * JOBI AI - Embed API
 * 
 * POST /api/ai/embed
 * 
 * Generate embeddings for texts using Gemini API.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext, isAuthError } from '@/lib/ai/auth'
import { generateEmbeddings } from '@/lib/ai/gemini-client'

interface EmbedRequest {
    texts: string[]
    namespace?: string
}

const MAX_TEXTS_PER_REQUEST = 20

export async function POST(request: NextRequest) {
    try {
        // 1. Authenticate
        const authResult = await getAuthContext()

        if (isAuthError(authResult)) {
            return NextResponse.json(
                { error: authResult.message, code: authResult.code },
                { status: authResult.code === 'UNAUTHORIZED' ? 401 : 400 }
            )
        }

        // 2. Parse request body
        const body: EmbedRequest = await request.json()

        if (!body.texts || !Array.isArray(body.texts) || body.texts.length === 0) {
            return NextResponse.json(
                { error: 'texts array is required' },
                { status: 400 }
            )
        }

        if (body.texts.length > MAX_TEXTS_PER_REQUEST) {
            return NextResponse.json(
                { error: `Maximum ${MAX_TEXTS_PER_REQUEST} texts per request` },
                { status: 400 }
            )
        }

        // 3. Generate embeddings
        const result = await generateEmbeddings(body.texts, 'RETRIEVAL_DOCUMENT')

        // 4. Return response
        return NextResponse.json({
            vectors: result.vectors,
            dim: result.dimension,
            meta: result.metadata,
        })

    } catch (error: any) {
        console.error('[/api/ai/embed] Error:', error)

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
            { error: 'Failed to generate embeddings' },
            { status: 500 }
        )
    }
}
