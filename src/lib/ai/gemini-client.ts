/**
 * JOBI AI - Gemini Client
 * 
 * Server-side wrapper for Google Gemini API with model routing,
 * key pool integration, and observability.
 */

import { GoogleGenAI } from '@google/genai'
import { keyPool } from './key-pool'
import {
    routeToModel,
    getFallbackModel,
    createRoutingMetadata,
    getEmbeddingModel,
    type TaskType,
    type RoutingMetadata,
} from './model-router'

// Request ID generator
function generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}

export interface ChatMessage {
    role: 'user' | 'assistant' | 'system'
    content: string
}

export interface GenerateContentOptions {
    taskType: TaskType
    messages: ChatMessage[]
    systemPrompt?: string
    maxTokens?: number
    temperature?: number
}

export interface GenerateContentResult {
    content: string
    metadata: RoutingMetadata
}

export interface EmbeddingResult {
    vectors: number[][]
    dimension: number
    metadata: {
        model: string
        latencyMs: number
        requestId: string
    }
}

/**
 * Generate content using Gemini API with automatic model routing and fallback
 */
export async function generateContent(
    options: GenerateContentOptions
): Promise<GenerateContentResult> {
    const requestId = generateRequestId()
    const startTime = Date.now()

    const routing = routeToModel(options.taskType, options.messages[options.messages.length - 1]?.content || '')
    let chosenModel = routing.model
    let fallbackUsed = false

    console.log(`[GeminiClient] Request ${requestId}: taskType=${options.taskType}, model=${chosenModel}`)

    try {
        const result = await executeGeneration(
            chosenModel,
            options,
            requestId
        )

        return {
            content: result,
            metadata: createRoutingMetadata(
                chosenModel,
                fallbackUsed,
                options.taskType,
                startTime,
                requestId
            ),
        }
    } catch (primaryError: any) {
        // Try fallback model if available
        const fallbackModel = getFallbackModel(options.taskType)

        if (fallbackModel && !isRateLimitExhausted(primaryError)) {
            console.warn(
                `[GeminiClient] Request ${requestId}: Primary model failed, trying fallback ${fallbackModel}`
            )

            try {
                chosenModel = fallbackModel
                fallbackUsed = true

                const result = await executeGeneration(
                    fallbackModel,
                    options,
                    requestId
                )

                return {
                    content: result,
                    metadata: createRoutingMetadata(
                        chosenModel,
                        fallbackUsed,
                        options.taskType,
                        startTime,
                        requestId
                    ),
                }
            } catch (fallbackError) {
                console.error(`[GeminiClient] Request ${requestId}: Fallback also failed`)
                throw fallbackError
            }
        }

        throw primaryError
    }
}

/**
 * Execute the actual generation with key pool
 */
async function executeGeneration(
    model: string,
    options: GenerateContentOptions,
    requestId: string
): Promise<string> {
    return await keyPool.executeWithRetry(async (apiKey) => {
        const genAI = new GoogleGenAI({ apiKey })

        // Build messages for the API
        const contents = options.messages.map(msg => ({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }],
        }))

        // Generate content
        const response = await genAI.models.generateContent({
            model,
            contents,
            config: {
                systemInstruction: options.systemPrompt,
                maxOutputTokens: options.maxTokens,
                temperature: options.temperature,
            },
        })

        const text = response.text
        if (!text) {
            throw new Error('Empty response from Gemini API')
        }

        return text
    })
}

/**
 * Generate embeddings using Gemini API
 */
export async function generateEmbeddings(
    texts: string[],
    taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY' = 'RETRIEVAL_DOCUMENT'
): Promise<EmbeddingResult> {
    const requestId = generateRequestId()
    const startTime = Date.now()
    const model = getEmbeddingModel() // gemini-embedding-001

    console.log(`[GeminiClient] Embedding ${requestId}: ${texts.length} texts`)

    const vectors = await keyPool.executeWithRetry(async (apiKey) => {
        const genAI = new GoogleGenAI({ apiKey })

        const embeddings: number[][] = []

        // Process in batches to avoid rate limits
        const batchSize = 5
        for (let i = 0; i < texts.length; i += batchSize) {
            const batch = texts.slice(i, i + batchSize)

            const batchResults = await Promise.all(
                batch.map(async (text) => {
                    const response = await genAI.models.embedContent({
                        model,
                        contents: [{ parts: [{ text }] }],
                        config: { taskType },
                    })
                    return response.embeddings?.[0]?.values || []
                })
            )

            embeddings.push(...batchResults)
        }

        return embeddings
    })

    return {
        vectors,
        dimension: vectors[0]?.length || 768,
        metadata: {
            model,
            latencyMs: Date.now() - startTime,
            requestId,
        },
    }
}

/**
 * Check if error indicates all rate limits are exhausted
 */
function isRateLimitExhausted(error: any): boolean {
    return error?.code === 'ALL_KEYS_COOLDOWN' || error?.code === 'AI_BUSY'
}

/**
 * Estimate token count for a text (rough approximation)
 */
export function estimateTokens(text: string): number {
    // Rough estimate: ~4 characters per token for English
    return Math.ceil(text.length / 4)
}
