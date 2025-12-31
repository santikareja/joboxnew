import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { GoogleGenAI } from '@google/genai'

// POST /api/ptt/transcribe - Transcribe audio using Gemini
export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient()

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const formData = await request.formData()
        const audioFile = formData.get('audio') as File
        const messageId = formData.get('messageId') as string

        if (!audioFile) {
            return NextResponse.json({ error: 'Audio file is required' }, { status: 400 })
        }

        // Upload to Supabase Storage
        const fileName = `${user.id}/${Date.now()}.webm`
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('ptt-recordings')
            .upload(fileName, audioFile, {
                contentType: audioFile.type || 'audio/webm',
                upsert: false,
            })

        if (uploadError) {
            console.error('Upload error:', uploadError)
            return NextResponse.json({ error: 'Failed to upload audio' }, { status: 500 })
        }

        // Get public URL
        const { data: urlData } = supabase.storage
            .from('ptt-recordings')
            .getPublicUrl(uploadData.path)

        const audioUrl = urlData.publicUrl

        // Create PTT transcript record (pending)
        let transcriptId: string | null = null
        if (messageId) {
            const { data: transcript, error: transcriptError } = await supabase
                .from('ptt_transcripts')
                .insert({
                    message_id: messageId,
                    audio_url: audioUrl,
                    transcription_status: 'processing',
                    duration_sec: null, // Will be updated after transcription
                })
                .select('id')
                .single()

            if (!transcriptError && transcript) {
                transcriptId = transcript.id
            }
        }

        // Transcribe with Gemini
        let transcriptText = ''
        try {
            const apiKey = process.env.GEMINI_API_KEY ||
                JSON.parse(process.env.GEMINI_API_KEYS || '[]')[0]

            if (!apiKey) {
                throw new Error('No Gemini API key configured')
            }

            const ai = new GoogleGenAI({ apiKey })

            // Convert audio to base64
            const audioBuffer = await audioFile.arrayBuffer()
            const base64Audio = Buffer.from(audioBuffer).toString('base64')

            // Use Gemini to transcribe
            const response = await ai.models.generateContent({
                model: 'gemini-2.0-flash-exp',
                contents: [{
                    role: 'user',
                    parts: [
                        {
                            inlineData: {
                                mimeType: audioFile.type || 'audio/webm',
                                data: base64Audio,
                            }
                        },
                        {
                            text: 'Please transcribe this audio recording. Return only the transcribed text, no additional commentary or formatting.'
                        }
                    ]
                }]
            })

            transcriptText = response.text || ''
        } catch (err) {
            console.error('Transcription error:', err)
            // Fallback: mark as failed
            if (transcriptId) {
                await supabase
                    .from('ptt_transcripts')
                    .update({ transcription_status: 'failed' })
                    .eq('id', transcriptId)
            }

            return NextResponse.json({
                audio_url: audioUrl,
                transcript: null,
                error: 'Transcription failed',
            })
        }

        // Update transcript record
        if (transcriptId) {
            await supabase
                .from('ptt_transcripts')
                .update({
                    transcript_text: transcriptText,
                    transcription_status: 'completed',
                })
                .eq('id', transcriptId)
        }

        return NextResponse.json({
            audio_url: audioUrl,
            transcript: transcriptText,
            transcript_id: transcriptId,
        })
    } catch (error) {
        console.error('PTT transcribe error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
