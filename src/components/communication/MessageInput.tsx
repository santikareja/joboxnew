'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Mic, Send, AtSign, Smile, Paperclip } from 'lucide-react'
import { toast } from 'sonner'

interface MessageInputProps {
    channelId?: string
    dmId?: string
    onMessageSent?: (message: any) => void
    disabled?: boolean
}

export function MessageInput({
    channelId,
    dmId,
    onMessageSent,
    disabled,
}: MessageInputProps) {
    const [content, setContent] = useState('')
    const [isSending, setIsSending] = useState(false)
    const [isRecording, setIsRecording] = useState(false)
    const [recordingDuration, setRecordingDuration] = useState(0)

    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const mediaRecorderRef = useRef<MediaRecorder | null>(null)
    const chunksRef = useRef<Blob[]>([])
    const durationIntervalRef = useRef<NodeJS.Timeout | null>(null)

    // Auto-resize textarea
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto'
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`
        }
    }, [content])

    const handleSendText = async () => {
        if (!content.trim() || !channelId || isSending) return

        setIsSending(true)
        try {
            const res = await fetch(`/api/channels/${channelId}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: content.trim() }),
            })

            if (!res.ok) throw new Error('Failed to send message')

            const { message } = await res.json()
            onMessageSent?.(message)
            setContent('')
        } catch (err) {
            console.error(err)
            toast.error('Failed to send message')
        } finally {
            setIsSending(false)
        }
    }

    const startRecording = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })

            const mediaRecorder = new MediaRecorder(stream)
            mediaRecorderRef.current = mediaRecorder
            chunksRef.current = []

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunksRef.current.push(e.data)
                }
            }

            mediaRecorder.onstop = async () => {
                stream.getTracks().forEach(track => track.stop())

                const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' })

                // Send PTT message
                if (channelId && audioBlob.size > 0) {
                    try {
                        // First create message
                        const msgRes = await fetch(`/api/channels/${channelId}/messages`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                content: '🎤 Voice message',
                                message_type: 'ptt'
                            }),
                        })

                        if (!msgRes.ok) throw new Error('Failed to create message')

                        const { message } = await msgRes.json()

                        // Upload and transcribe
                        const formData = new FormData()
                        formData.append('audio', audioBlob)
                        formData.append('messageId', message.id)

                        const transcribeRes = await fetch('/api/ptt/transcribe', {
                            method: 'POST',
                            body: formData,
                        })

                        if (transcribeRes.ok) {
                            const { transcript } = await transcribeRes.json()
                            toast.success('Voice message sent!', {
                                description: transcript ? `"${transcript.slice(0, 50)}..."` : undefined,
                            })
                        }

                        onMessageSent?.(message)
                    } catch (err) {
                        console.error(err)
                        toast.error('Failed to send voice message')
                    }
                }
            }

            mediaRecorder.start()
            setIsRecording(true)
            setRecordingDuration(0)

            durationIntervalRef.current = setInterval(() => {
                setRecordingDuration(d => d + 100)
            }, 100)
        } catch (err) {
            console.error('Failed to start recording:', err)
            toast.error('Microphone access denied')
        }
    }, [channelId, onMessageSent])

    const stopRecording = useCallback(() => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop()
            setIsRecording(false)

            if (durationIntervalRef.current) {
                clearInterval(durationIntervalRef.current)
                durationIntervalRef.current = null
            }
        }
    }, [isRecording])

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSendText()
        }
    }

    const formatDuration = (ms: number) => {
        const seconds = Math.floor(ms / 1000)
        const tenths = Math.floor((ms % 1000) / 100)
        return `${seconds}.${tenths}s`
    }

    return (
        <div className="p-4 border-t bg-background">
            <div className={cn(
                "flex items-end gap-2 p-2 rounded-lg border bg-muted/30",
                "focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20",
                isRecording && "border-red-500 bg-red-50 dark:bg-red-950/20"
            )}>
                {/* Text input */}
                {!isRecording && (
                    <>
                        <textarea
                            ref={textareaRef}
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Type a message..."
                            disabled={disabled || isSending}
                            rows={1}
                            className="flex-1 resize-none bg-transparent border-none outline-none text-sm min-h-[36px] max-h-[150px] py-2"
                        />

                        {/* Action buttons */}
                        <div className="flex items-center gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                onClick={() => toast.info('File attachments coming in Phase 5')}
                            >
                                <Paperclip className="w-4 h-4" />
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                onMouseDown={startRecording}
                                onMouseUp={stopRecording}
                                onMouseLeave={isRecording ? stopRecording : undefined}
                            >
                                <Mic className="w-4 h-4" />
                            </Button>

                            <Button
                                size="icon"
                                className="h-8 w-8"
                                onClick={handleSendText}
                                disabled={!content.trim() || isSending}
                            >
                                <Send className="w-4 h-4" />
                            </Button>
                        </div>
                    </>
                )}

                {/* Recording state */}
                {isRecording && (
                    <div className="flex-1 flex items-center justify-between py-2">
                        <div className="flex items-center gap-3">
                            <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                            <span className="text-sm font-medium text-red-600 dark:text-red-400">
                                Recording... {formatDuration(recordingDuration)}
                            </span>
                        </div>
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={stopRecording}
                        >
                            Stop & Send
                        </Button>
                    </div>
                )}
            </div>

            {/* Hint */}
            <p className="text-xs text-muted-foreground mt-2 text-center">
                Press Enter to send • Hold mic button for voice
            </p>
        </div>
    )
}
