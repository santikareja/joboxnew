'use client'

import { useState, useCallback, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { PTTButton } from './PTTButton'
import { TranscriptionList, type Transcription } from './TranscriptionList'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'

interface PTTWidgetProps {
    className?: string
}

export function PTTWidget({ className }: PTTWidgetProps) {
    const [transcriptions, setTranscriptions] = useState<Transcription[]>([])
    const [user, setUser] = useState<User | null>(null)
    const [isExpanded, setIsExpanded] = useState(true)

    const supabase = createClient()

    // Get current user
    useEffect(() => {
        const getUser = async () => {
            const { data: { user } } = await supabase.auth.getUser()
            setUser(user)
        }
        getUser()
    }, [supabase])

    const handleTranscriptionReceived = useCallback((text: string) => {
        if (!user) return

        const newTranscription: Transcription = {
            id: `transcription-${Date.now()}`,
            userId: user.id,
            userName: user.user_metadata?.full_name || 'You',
            userAvatar: user.user_metadata?.avatar_url,
            text,
            timestamp: new Date(),
        }

        setTranscriptions(prev => [newTranscription, ...prev])
    }, [user])

    return (
        <Card className={`border-slate-200 dark:border-slate-800 ${className}`}>
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <span>🎙️</span> Push to Talk
                    </CardTitle>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsExpanded(!isExpanded)}
                    >
                        {isExpanded ? '−' : '+'}
                    </Button>
                </div>
            </CardHeader>

            {isExpanded && (
                <CardContent className="space-y-4">
                    {/* PTT Button */}
                    <div className="flex justify-center py-2">
                        <PTTButton onTranscriptionReceived={handleTranscriptionReceived} />
                    </div>

                    {/* Transcription History */}
                    <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                        <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                            Recent Messages
                        </h4>
                        <div className="max-h-[300px] overflow-y-auto">
                            <TranscriptionList transcriptions={transcriptions.slice(0, 10)} />
                        </div>
                    </div>
                </CardContent>
            )}
        </Card>
    )
}
