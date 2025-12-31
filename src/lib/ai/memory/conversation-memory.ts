/**
 * JOBI AI - Conversation Memory
 * 
 * Manages persistent conversation history with rolling summaries
 * when message count exceeds threshold.
 */

import { createClient } from '@/lib/supabase/server'
import { estimateTokens } from '../gemini-client'

export interface Message {
    id: string
    role: 'user' | 'assistant' | 'system'
    content: string
    createdAt: Date
    tokenEstimate?: number
}

export interface ConversationContext {
    conversationId: string
    summary: string | null
    recentMessages: Message[]
    totalMessages: number
}

// Threshold for triggering summary
const SUMMARY_THRESHOLD = 30

// Keep this many recent messages after summarization
const RECENT_MESSAGES_TO_KEEP = 10

/**
 * Get or create a conversation for the user
 */
export async function getOrCreateConversation(
    orgId: string,
    userId: string,
    conversationId?: string
): Promise<string> {
    const supabase = await createClient()

    if (conversationId) {
        // Verify conversation belongs to user
        const { data: existing } = await supabase
            .from('ai_conversations')
            .select('id')
            .eq('id', conversationId)
            .eq('user_id', userId)
            .eq('org_id', orgId)
            .single()

        if (existing) {
            return conversationId
        }
    }

    // Create new conversation
    const { data: newConvo, error } = await supabase
        .from('ai_conversations')
        .insert({
            org_id: orgId,
            user_id: userId,
            title: 'New Conversation',
        })
        .select('id')
        .single()

    if (error) {
        throw new Error(`Failed to create conversation: ${error.message}`)
    }

    return newConvo.id
}

/**
 * Get conversation context including summary and recent messages
 */
export async function getConversationContext(
    conversationId: string
): Promise<ConversationContext> {
    const supabase = await createClient()

    // Get summary if exists
    const { data: summaryData } = await supabase
        .from('ai_conversation_summaries')
        .select('summary_text')
        .eq('conversation_id', conversationId)
        .single()

    // Get message count
    const { count: totalMessages } = await supabase
        .from('ai_messages')
        .select('*', { count: 'exact', head: true })
        .eq('conversation_id', conversationId)

    // Get recent messages
    const { data: messages, error } = await supabase
        .from('ai_messages')
        .select('id, role, content, created_at, token_estimate')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(RECENT_MESSAGES_TO_KEEP)

    if (error) {
        throw new Error(`Failed to get messages: ${error.message}`)
    }

    // Reverse to get chronological order
    const recentMessages: Message[] = (messages || [])
        .reverse()
        .map(m => ({
            id: m.id,
            role: m.role as Message['role'],
            content: m.content,
            createdAt: new Date(m.created_at),
            tokenEstimate: m.token_estimate,
        }))

    return {
        conversationId,
        summary: summaryData?.summary_text || null,
        recentMessages,
        totalMessages: totalMessages || 0,
    }
}

/**
 * Save a message to the conversation
 */
export async function saveMessage(
    conversationId: string,
    role: 'user' | 'assistant',
    content: string,
    metadata?: Record<string, any>
): Promise<Message> {
    const supabase = await createClient()
    const tokenEstimate = estimateTokens(content)

    const { data, error } = await supabase
        .from('ai_messages')
        .insert({
            conversation_id: conversationId,
            role,
            content,
            token_estimate: tokenEstimate,
            metadata: metadata || {},
        })
        .select('id, role, content, created_at, token_estimate')
        .single()

    if (error) {
        throw new Error(`Failed to save message: ${error.message}`)
    }

    // Check if we need to summarize
    const { count } = await supabase
        .from('ai_messages')
        .select('*', { count: 'exact', head: true })
        .eq('conversation_id', conversationId)

    if ((count || 0) >= SUMMARY_THRESHOLD) {
        // Trigger async summarization (fire and forget for now)
        // In production, this could be a background job
        triggerSummarization(conversationId).catch(console.error)
    }

    return {
        id: data.id,
        role: data.role as Message['role'],
        content: data.content,
        createdAt: new Date(data.created_at),
        tokenEstimate: data.token_estimate,
    }
}

/**
 * Trigger summarization of older messages
 * 
 * Note: In a production system, this would call the AI to generate
 * a summary. For now, we use a simple extraction approach.
 */
async function triggerSummarization(conversationId: string): Promise<void> {
    const supabase = await createClient()

    // Get all messages except the most recent ones
    const { data: allMessages } = await supabase
        .from('ai_messages')
        .select('role, content')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })

    if (!allMessages || allMessages.length < SUMMARY_THRESHOLD) {
        return
    }

    // Messages to summarize (all except recent)
    const toSummarize = allMessages.slice(0, -RECENT_MESSAGES_TO_KEEP)

    // Simple summary: Extract key points (in production, use AI)
    const summaryParts: string[] = []

    // Group by topic/intent (simplified)
    const userMessages = toSummarize.filter(m => m.role === 'user')
    summaryParts.push(`Previous conversation covered ${userMessages.length} user messages.`)

    // Extract first few user questions as topics
    const topics = userMessages
        .slice(0, 3)
        .map(m => m.content.substring(0, 100))

    if (topics.length > 0) {
        summaryParts.push(`Topics discussed: ${topics.join('; ')}...`)
    }

    const summaryText = summaryParts.join(' ')

    // Upsert summary
    await supabase
        .from('ai_conversation_summaries')
        .upsert({
            conversation_id: conversationId,
            summary_text: summaryText,
            messages_summarized: toSummarize.length,
            updated_at: new Date().toISOString(),
        })

    console.log(`[ConversationMemory] Summarized ${toSummarize.length} messages for ${conversationId}`)
}

/**
 * Build prompt context from conversation memory
 */
export function buildPromptFromMemory(context: ConversationContext): string {
    const parts: string[] = []

    if (context.summary) {
        parts.push(`## Previous Conversation Summary\n${context.summary}`)
    }

    if (context.recentMessages.length > 0) {
        parts.push('## Recent Messages')
        for (const msg of context.recentMessages) {
            const role = msg.role === 'user' ? 'User' : 'Assistant'
            parts.push(`${role}: ${msg.content}`)
        }
    }

    return parts.join('\n\n')
}

/**
 * Get user's most recent conversation in an org
 */
export async function getLatestConversation(
    orgId: string,
    userId: string
): Promise<string | null> {
    const supabase = await createClient()

    const { data } = await supabase
        .from('ai_conversations')
        .select('id')
        .eq('org_id', orgId)
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .single()

    return data?.id || null
}

/**
 * Update conversation title based on first message
 */
export async function updateConversationTitle(
    conversationId: string,
    title: string
): Promise<void> {
    const supabase = await createClient()

    await supabase
        .from('ai_conversations')
        .update({ title: title.substring(0, 100) })
        .eq('id', conversationId)
}
