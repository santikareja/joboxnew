/**
 * JOBI AI - Chat API with Streaming
 * 
 * POST /api/ai/chat
 * 
 * Uses streamText for real-time streaming responses with AI SDK
 */

import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { google } from '@ai-sdk/google'
import { streamText } from 'ai'

// System prompt for JOBI
const JOBI_SYSTEM_PROMPT = `You are JOBI, an AI assistant for Joboxs - a virtual office collaboration platform.

Be helpful, friendly, and professional. Use markdown formatting when needed.
Answer questions directly and concisely.

Context: Joboxs is a platform with channels for team communication, tasks management, virtual office workspace, and Google integrations.`

export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient()
        const { data: { user }, error: authError } = await supabase.auth.getUser()

        if (authError || !user) {
            return new Response(JSON.stringify({ error: 'Please sign in to use JOBI' }), {
                status: 401,
                headers: { 'Content-Type': 'application/json' }
            })
        }

        const userName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'User'

        // Auto-create organization if none exists
        const { data: membership } = await supabase
            .from('organization_members')
            .select('org_id')
            .eq('user_id', user.id)
            .single()

        if (!membership?.org_id) {
            const { data: newOrg } = await supabase
                .from('organizations')
                .insert({
                    name: 'My Organization',
                    slug: `org-${user.id.slice(0, 8)}-${Date.now().toString(36)}`,
                    owner_id: user.id
                })
                .select('id')
                .single()

            if (newOrg) {
                await supabase.from('organization_members').insert({
                    org_id: newOrg.id,
                    user_id: user.id,
                    role: 'admin'
                })
            }
        }

        // Parse request - support both useChat format and direct message format
        const body = await request.json()
        const messages = body.messages || [{ role: 'user', content: body.message }]
        const taskType = body.task_type || body.body?.task_type || 'ASSISTANT'

        // Select model based on task type
        let modelName = 'gemini-2.5-flash'
        if (taskType === 'CEO_INSIGHT' || taskType === 'MANAGER_REPORT' || taskType === 'DEEP_ANALYSIS') {
            modelName = 'gemini-2.5-pro'
        }

        console.log(`[JOBI] Streaming with ${modelName}, Task: ${taskType}, User: ${userName}`)

        // Use the selected model with streaming
        const model = google(modelName)

        const result = streamText({
            model,
            system: `${JOBI_SYSTEM_PROMPT}\n\nYou are helping ${userName}.`,
            messages,
        })

        // Return streaming response for useChat hook
        return result.toTextStreamResponse()

    } catch (error: any) {
        console.error('[/api/ai/chat] Error:', error)

        // Return error as JSON
        return new Response(JSON.stringify({
            error: error.message || 'AI service error'
        }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        })
    }
}
