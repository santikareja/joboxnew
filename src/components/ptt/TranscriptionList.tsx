'use client'

import { formatDistanceToNow } from 'date-fns'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

export interface Transcription {
    id: string
    userId: string
    userName: string
    userAvatar?: string
    text: string
    timestamp: Date
    audioUrl?: string
}

interface TranscriptionListProps {
    transcriptions: Transcription[]
    className?: string
}

export function TranscriptionList({ transcriptions, className }: TranscriptionListProps) {
    if (transcriptions.length === 0) {
        return (
            <div className={`text-center py-8 ${className}`}>
                <span className="text-4xl mb-2 block">🎙️</span>
                <p className="text-sm text-slate-500">No messages yet</p>
                <p className="text-xs text-slate-400">Push to talk to send a voice message</p>
            </div>
        )
    }

    return (
        <div className={`space-y-3 ${className}`}>
            {transcriptions.map((transcription) => {
                const initials = transcription.userName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()

                return (
                    <div
                        key={transcription.id}
                        className="flex gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                        <Avatar className="h-8 w-8 flex-shrink-0">
                            <AvatarImage src={transcription.userAvatar} />
                            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-xs">
                                {initials}
                            </AvatarFallback>
                        </Avatar>

                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-sm font-medium text-slate-900 dark:text-white">
                                    {transcription.userName}
                                </span>
                                <span className="text-xs text-slate-400">
                                    {formatDistanceToNow(transcription.timestamp, { addSuffix: true })}
                                </span>
                            </div>
                            <p className="text-sm text-slate-600 dark:text-slate-300">
                                {transcription.text}
                            </p>
                        </div>

                        {transcription.audioUrl && (
                            <button className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors">
                                <span className="text-sm">▶️</span>
                            </button>
                        )}
                    </div>
                )
            })}
        </div>
    )
}
