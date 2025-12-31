/**
 * JOBI AI - Organization Memory (RAG)
 * 
 * Retrieval-Augmented Generation using pgvector for
 * semantic search across org knowledge base.
 */

import { createClient } from '@/lib/supabase/server'
import { generateEmbeddings } from '../gemini-client'

export interface KnowledgeChunk {
    id: string
    sourceType: string
    sourceId: string | null
    chunkText: string
    metadata: Record<string, any>
    similarity: number
}

export interface Citation {
    source: string
    id: string
    snippet: string
    similarity: number
}

export interface RAGResult {
    chunks: KnowledgeChunk[]
    citations: Citation[]
}

/**
 * Search knowledge base using semantic similarity
 */
export async function searchKnowledge(
    orgId: string,
    query: string,
    options: {
        limit?: number
        sourceTypes?: string[]
        minSimilarity?: number
    } = {}
): Promise<RAGResult> {
    const { limit = 8, sourceTypes, minSimilarity = 0.5 } = options

    try {
        // Generate query embedding
        const embeddingResult = await generateEmbeddings([query], 'RETRIEVAL_QUERY')
        const queryEmbedding = embeddingResult.vectors[0]

        if (!queryEmbedding || queryEmbedding.length === 0) {
            console.warn('[OrgMemory] Failed to generate query embedding')
            return { chunks: [], citations: [] }
        }

        const supabase = await createClient()

        // Use the search_knowledge function we created in migration
        const { data: results, error } = await supabase.rpc('search_knowledge', {
            p_org_id: orgId,
            p_query_embedding: queryEmbedding,
            p_limit: limit,
            p_source_types: sourceTypes || null,
        })

        if (error) {
            console.error('[OrgMemory] Search error:', error)
            return { chunks: [], citations: [] }
        }

        if (!results || results.length === 0) {
            return { chunks: [], citations: [] }
        }

        // Filter by minimum similarity and map to our types
        const chunks: KnowledgeChunk[] = results
            .filter((r: any) => r.similarity >= minSimilarity)
            .map((r: any) => ({
                id: r.id,
                sourceType: r.source_type,
                sourceId: r.source_id,
                chunkText: r.chunk_text,
                metadata: r.chunk_metadata || {},
                similarity: r.similarity,
            }))

        // Build citations
        const citations: Citation[] = chunks.map(chunk => ({
            source: chunk.sourceType,
            id: chunk.sourceId || chunk.id,
            snippet: chunk.chunkText.substring(0, 150) + (chunk.chunkText.length > 150 ? '...' : ''),
            similarity: chunk.similarity,
        }))

        return { chunks, citations }
    } catch (error) {
        console.error('[OrgMemory] Search failed:', error)
        return { chunks: [], citations: [] }
    }
}

/**
 * Ingest content into the knowledge base
 */
export async function ingestContent(
    orgId: string,
    sourceType: string,
    items: Array<{
        sourceId?: string
        text: string
        metadata?: Record<string, any>
    }>
): Promise<{ ingested: number; errors: number }> {
    if (items.length === 0) {
        return { ingested: 0, errors: 0 }
    }

    const supabase = await createClient()
    let ingested = 0
    let errors = 0

    // Process in batches
    const batchSize = 10
    for (let i = 0; i < items.length; i += batchSize) {
        const batch = items.slice(i, i + batchSize)

        try {
            // Generate embeddings for batch
            const texts = batch.map(item => item.text)
            const embeddingResult = await generateEmbeddings(texts, 'RETRIEVAL_DOCUMENT')

            // Prepare records
            const records = batch.map((item, idx) => ({
                org_id: orgId,
                source_type: sourceType,
                source_id: item.sourceId || null,
                chunk_text: item.text,
                chunk_metadata: item.metadata || {},
                embedding: embeddingResult.vectors[idx],
            }))

            // Insert into knowledge_chunks
            const { error } = await supabase
                .from('knowledge_chunks')
                .insert(records)

            if (error) {
                console.error('[OrgMemory] Batch insert error:', error)
                errors += batch.length
            } else {
                ingested += batch.length
            }
        } catch (error) {
            console.error('[OrgMemory] Batch processing error:', error)
            errors += batch.length
        }
    }

    console.log(`[OrgMemory] Ingested ${ingested} chunks, ${errors} errors`)
    return { ingested, errors }
}

/**
 * Delete knowledge chunks by source
 */
export async function deleteBySource(
    orgId: string,
    sourceType: string,
    sourceId?: string
): Promise<number> {
    const supabase = await createClient()

    let query = supabase
        .from('knowledge_chunks')
        .delete()
        .eq('org_id', orgId)
        .eq('source_type', sourceType)

    if (sourceId) {
        query = query.eq('source_id', sourceId)
    }

    const { count, error } = await query

    if (error) {
        console.error('[OrgMemory] Delete error:', error)
        return 0
    }

    return count || 0
}

/**
 * Build context from RAG results for prompt
 */
export function buildRAGContext(chunks: KnowledgeChunk[]): string {
    if (chunks.length === 0) {
        return ''
    }

    const parts = ['## Relevant Knowledge Base Content']

    for (const chunk of chunks) {
        parts.push(`### ${chunk.sourceType} (similarity: ${(chunk.similarity * 100).toFixed(0)}%)`)
        parts.push(chunk.chunkText)
    }

    return parts.join('\n\n')
}

/**
 * Get stats about org's knowledge base
 */
export async function getKnowledgeStats(
    orgId: string
): Promise<{ totalChunks: number; bySource: Record<string, number> }> {
    const supabase = await createClient()

    // Get total count
    const { count: totalChunks } = await supabase
        .from('knowledge_chunks')
        .select('*', { count: 'exact', head: true })
        .eq('org_id', orgId)

    // Get counts by source type
    const { data: sourceData } = await supabase
        .from('knowledge_chunks')
        .select('source_type')
        .eq('org_id', orgId)

    const bySource: Record<string, number> = {}
    if (sourceData) {
        for (const row of sourceData) {
            bySource[row.source_type] = (bySource[row.source_type] || 0) + 1
        }
    }

    return {
        totalChunks: totalChunks || 0,
        bySource,
    }
}
