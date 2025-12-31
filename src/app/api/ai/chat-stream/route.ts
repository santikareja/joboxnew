/**
 * JOBI AI - Chat API v2 (Streaming)
 * 
 * POST /api/ai/chat-stream
 * 
 * Streaming endpoint using Vercel AI SDK
 */

import { NextRequest } from 'next/server'
import { google } from '@ai-sdk/google'
import { streamText } from 'ai'
import { createClient } from '@/lib/supabase/server'

// Simple JOBI system prompt
const JOBI_SYSTEM_PROMPT = `You are JOBI, an AI assistant for Joboxs - a virtual office and collaboration platform.

Your role:
- Help users with their work, tasks, and collaboration needs
- Provide insights based on available organizational data
- Be helpful, concise, and professional
- Acknowledge when you don't have enough information

Important guidelines:
- Keep responses concise and actionable
- Use markdown formatting for code and lists
- Be friendly and encouraging`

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

        // Get user profile with org
        const { data: profile } = await supabase
            .from('profiles')
            .select('id, full_name, organization_id')
            .eq('id', user.id)
            .single()

        // Get org or create default
        let orgId = profile?.organization_id

        if (!orgId) {
            // Try to find or create a default org
            const { data: existingOrg } = await supabase
                .from('organizations')
                .select('id')
                .limit(1)
                .single()

            if (existingOrg) {
                orgId = existingOrg.id
                // Update user profile with org
                await supabase
                    .from('profiles')
                    .update({ organization_id: existingOrg.id })
                    .eq('id', user.id)
            } else {
                // Create a default org
                const { data: newOrg, error: orgError } = await supabase
                    .from('organizations')
                    .insert({
                        name: 'My Organization',
                        slug: `org-${user.id.slice(0, 8)}`,
                        owner_id: user.id, // Required field!
                    })
                    .select('id')
                    .single()

                if (orgError) {
                    console.error('Failed to create org:', orgError)
                    // Continue without org - AI can still work
                } else if (newOrg) {
                    orgId = newOrg.id
                    await supabase
                        .from('profiles')
                        .update({ organization_id: newOrg.id })
                        .eq('id', user.id)
                }
            }
        }

        const { messages } = await request.json()

        if (!messages || !Array.isArray(messages)) {
            return new Response(JSON.stringify({ error: 'Messages array required' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            })
        }

        // Check for API key
        const apiKey = process.env.GEMINI_API_KEY ||
            JSON.parse(process.env.GEMINI_API_KEYS || '[]')[0]

        if (!apiKey) {
            return new Response(JSON.stringify({ error: 'AI service not configured. Please add GEMINI_API_KEY.' }), {
                status: 503,
                headers: { 'Content-Type': 'application/json' }
            })
        }

        // Build enhanced system prompt
        const userName = profile?.full_name || user.email?.split('@')[0] || 'User'
        const enhancedPrompt = `${JOBI_SYSTEM_PROMPT}\n\nYou are currently helping ${userName}.`

        // Create streaming response
        const result = streamText({
            model: google('gemini-2.0-flash-exp'),
            system: enhancedPrompt,
            messages,
        })

        return result.toTextStreamResponse()
    } catch (error) {
        console.error('[/api/ai/chat-stream] Error:', error)
        return new Response(JSON.stringify({ error: 'Something went wrong. Please try again.' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        })
    }
}
