'use client'

import { useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Pin, Play, Pause } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useState } from 'react'

interface Message {
    id: string
    content: string
    message_type: 'text' | 'ptt' | 'system'
    pinned: boolean
    created_at: string
    edited_at?: string
    user: {
        id: string
        name: string
        avatar?: string
    }
    ptt_transcripts?: Array<{
        id: string
        audio_url: string
        transcript_text?: string
        duration_sec?: number
        transcription_status: string
    }>
}

interface MessageThreadProps {
    messages: Message[]
    currentUserId?: string
    channelName?: string
    isLoading?: boolean
}

function AudioPlayer({ src, duration }: { src: string; duration?: number }) {
    const audioRef = useRef<HTMLAudioElement>(null)
    const [isPlaying, setIsPlaying] = useState(false)
    const [progress, setProgress] = useState(0)

    const togglePlay = () => {
        if (!audioRef.current) return

        if (isPlaying) {
            audioRef.current.pause()
        } else {
            audioRef.current.play()
        }
        setIsPlaying(!isPlaying)
    }

    const handleTimeUpdate = () => {
        if (!audioRef.current) return
        const percent = (audioRef.current.currentTime / audioRef.current.duration) * 100
        setProgress(percent)
    }

    const handleEnded = () => {
        setIsPlaying(false)
        setProgress(0)
    }

    return (
        <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-2">
            <audio
                ref={audioRef}
                src={src}
                onTimeUpdate={handleTimeUpdate}
                onEnded={handleEnded}
            />
            <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full"
                onClick={togglePlay}
            >
                {isPlaying ? (
                    <Pause className="w-4 h-4" />
                ) : (
                    <Play className="w-4 h-4" />
                )}
            </Button>
            <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${progress}%` }}
                />
            </div>
            {duration && (
                <span className="text-xs text-muted-foreground">
                    {Math.round(duration)}s
                </span>
            )}
        </div>
    )
}

function MessageItem({ message, isCurrentUser }: { message: Message; isCurrentUser: boolean }) {
    const formatTime = (dateStr: string) => {
        const date = new Date(dateStr)
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    if (message.message_type === 'system') {
        return (
            <div className="flex justify-center py-2">
                <span className="text-xs text-muted-foreground bg-muted px-3 py-1 rounded-full">
                    {message.content}
                </span>
            </div>
        )
    }

    const pttTranscript = message.ptt_transcripts?.[0]

    return (
        <div className={cn(
            "flex gap-3 px-4 py-2 hover:bg-muted/50 transition-colors group",
            message.pinned && "bg-amber-50 dark:bg-amber-950/20"
        )}>
            <Avatar className="w-9 h-9 shrink-0">
                <AvatarImage src={message.user.avatar} />
                <AvatarFallback>{message.user.name[0]}</AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                    <span className={cn(
                        "font-semibold text-sm",
                        isCurrentUser && "text-primary"
                    )}>
                        {message.user.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                        {formatTime(message.created_at)}
                    </span>
                    {message.edited_at && (
                        <span className="text-xs text-muted-foreground">(edited)</span>
                    )}
                    {message.pinned && (
                        <Pin className="w-3 h-3 text-amber-500" />
                    )}
                </div>

                {/* Message content */}
                {message.message_type === 'text' && (
                    <p className="text-sm mt-0.5 whitespace-pre-wrap break-words">
                        {message.content}
                    </p>
                )}

                {/* PTT Audio + Transcript */}
                {message.message_type === 'ptt' && pttTranscript && (
                    <div className="mt-2 space-y-2 max-w-md">
                        <AudioPlayer
                            src={pttTranscript.audio_url}
                            duration={pttTranscript.duration_sec}
                        />
                        {pttTranscript.transcript_text && (
                            <p className="text-sm text-muted-foreground italic pl-2 border-l-2 border-muted">
                                {pttTranscript.transcript_text}
                            </p>
                        )}
                        {pttTranscript.transcription_status === 'processing' && (
                            <p className="text-xs text-muted-foreground">
                                ⏳ Transcribing...
                            </p>
                        )}
                        {pttTranscript.transcription_status === 'failed' && (
                            <p className="text-xs text-red-500">
                                ⚠️ Transcription failed
                            </p>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

export function MessageThread({
    messages,
    currentUserId,
    channelName,
    isLoading,
}: MessageThreadProps) {
    const scrollRef = useRef<HTMLDivElement>(null)

    // Auto-scroll to bottom on new messages
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight
        }
    }, [messages])

    if (isLoading) {
        return (
            <div className="flex-1 flex items-center justify-center">
                <div className="text-muted-foreground">Loading messages...</div>
            </div>
        )
    }

    if (messages.length === 0) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <span className="text-2xl">💬</span>
                </div>
                <h3 className="font-semibold text-lg">
                    {channelName ? `Welcome to #${channelName}!` : 'Start a conversation'}
                </h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    This is the beginning of your message history. Send a message to get started.
                </p>
            </div>
        )
    }

    return (
        <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto"
        >
            <div className="py-4">
                {messages.map(message => (
                    <MessageItem
                        key={message.id}
                        message={message}
                        isCurrentUser={message.user.id === currentUserId}
                    />
                ))}
            </div>
        </div>
    )
}
