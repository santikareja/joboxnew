'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface PTTButtonProps {
    onRecordingStart?: () => void
    onRecordingEnd?: (audioBlob: Blob) => void
    onTranscriptionReceived?: (text: string) => void
    className?: string
}

export function PTTButton({
    onRecordingStart,
    onRecordingEnd,
    onTranscriptionReceived,
    className,
}: PTTButtonProps) {
    const [isRecording, setIsRecording] = useState(false)
    const [isProcessing, setIsProcessing] = useState(false)
    const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null)
    const [recordingDuration, setRecordingDuration] = useState(0)

    const mediaRecorderRef = useRef<MediaRecorder | null>(null)
    const chunksRef = useRef<Blob[]>([])
    const durationIntervalRef = useRef<NodeJS.Timeout | null>(null)
    const streamRef = useRef<MediaStream | null>(null)

    // Check for microphone permission on mount
    useEffect(() => {
        const checkPermission = async () => {
            try {
                const result = await navigator.permissions.query({ name: 'microphone' as PermissionName })
                setPermissionGranted(result.state === 'granted')
                result.onchange = () => {
                    setPermissionGranted(result.state === 'granted')
                }
            } catch {
                // Permissions API not supported, we'll check when they try to record
                setPermissionGranted(null)
            }
        }
        checkPermission()
    }, [])

    const startRecording = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            streamRef.current = stream
            setPermissionGranted(true)

            const mediaRecorder = new MediaRecorder(stream)
            mediaRecorderRef.current = mediaRecorder
            chunksRef.current = []

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunksRef.current.push(e.data)
                }
            }

            mediaRecorder.onstop = async () => {
                const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' })

                // Stop all tracks
                stream.getTracks().forEach(track => track.stop())
                streamRef.current = null

                // Notify parent
                onRecordingEnd?.(audioBlob)

                // Simulate transcription (stub for Phase 3)
                setIsProcessing(true)
                await new Promise(resolve => setTimeout(resolve, 1000))

                // Mock transcription response
                const mockTranscriptions = [
                    "Hey team, quick update on the project status.",
                    "Can we schedule a meeting for tomorrow?",
                    "I've finished the design review, looks good!",
                    "Need help with the API integration.",
                    "Great work on the latest sprint!",
                ]
                const randomText = mockTranscriptions[Math.floor(Math.random() * mockTranscriptions.length)]
                onTranscriptionReceived?.(randomText)

                setIsProcessing(false)
            }

            mediaRecorder.start()
            setIsRecording(true)
            setRecordingDuration(0)
            onRecordingStart?.()

            // Start duration counter
            durationIntervalRef.current = setInterval(() => {
                setRecordingDuration(d => d + 100)
            }, 100)

        } catch (err) {
            console.error('Failed to start recording:', err)
            setPermissionGranted(false)
        }
    }, [onRecordingStart, onRecordingEnd, onTranscriptionReceived])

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

    // Handle keyboard shortcut (Space key)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Space' && !e.repeat && !isRecording && !isProcessing) {
                // Prevent default only if not in an input field
                if (document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
                    e.preventDefault()
                    startRecording()
                }
            }
        }

        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.code === 'Space' && isRecording) {
                e.preventDefault()
                stopRecording()
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        window.addEventListener('keyup', handleKeyUp)

        return () => {
            window.removeEventListener('keydown', handleKeyDown)
            window.removeEventListener('keyup', handleKeyUp)
        }
    }, [isRecording, isProcessing, startRecording, stopRecording])

    const formatDuration = (ms: number) => {
        const seconds = Math.floor(ms / 1000)
        const tenths = Math.floor((ms % 1000) / 100)
        return `${seconds}.${tenths}s`
    }

    return (
        <div className={cn('flex flex-col items-center gap-2', className)}>
            <Button
                variant={isRecording ? 'destructive' : 'default'}
                size="lg"
                className={cn(
                    'relative w-16 h-16 rounded-full p-0 transition-all duration-200',
                    isRecording && 'animate-pulse scale-110 bg-red-500 hover:bg-red-600',
                    isProcessing && 'opacity-50 cursor-not-allowed',
                    !isRecording && !isProcessing && 'bg-gradient-to-br from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700'
                )}
                onMouseDown={!isProcessing ? startRecording : undefined}
                onMouseUp={stopRecording}
                onMouseLeave={isRecording ? stopRecording : undefined}
                onTouchStart={!isProcessing ? startRecording : undefined}
                onTouchEnd={stopRecording}
                disabled={isProcessing}
            >
                {isRecording ? (
                    <span className="text-2xl">🎙️</span>
                ) : isProcessing ? (
                    <span className="text-2xl animate-spin">⏳</span>
                ) : (
                    <span className="text-2xl">🎤</span>
                )}

                {/* Recording ring animation */}
                {isRecording && (
                    <span className="absolute inset-0 rounded-full border-4 border-red-400 animate-ping" />
                )}
            </Button>

            {/* Status text */}
            <div className="text-center">
                {isRecording ? (
                    <div className="flex flex-col items-center">
                        <span className="text-sm font-medium text-red-600 dark:text-red-400">
                            Recording... {formatDuration(recordingDuration)}
                        </span>
                        <span className="text-xs text-slate-500">Release to send</span>
                    </div>
                ) : isProcessing ? (
                    <span className="text-sm text-slate-500">Processing...</span>
                ) : (
                    <div className="flex flex-col items-center">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            Push to Talk
                        </span>
                        <span className="text-xs text-slate-500">Hold or press Space</span>
                    </div>
                )}
            </div>

            {/* Permission warning */}
            {permissionGranted === false && (
                <div className="text-xs text-red-500 text-center max-w-[200px]">
                    ⚠️ Microphone access denied. Please enable it in your browser settings.
                </div>
            )}
        </div>
    )
}
