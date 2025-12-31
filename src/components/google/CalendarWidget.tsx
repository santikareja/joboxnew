'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface CalendarEvent {
    id: string
    title: string
    start: Date
    end: Date
    description?: string
    meetingLink?: string
}

interface CalendarWidgetProps {
    className?: string
}

// Mock events for demo (will be replaced with real Google Calendar API)
const mockEvents: CalendarEvent[] = [
    {
        id: '1',
        title: 'Team Standup',
        start: new Date(Date.now() + 1000 * 60 * 30), // 30 min from now
        end: new Date(Date.now() + 1000 * 60 * 45),
        description: 'Daily standup meeting',
        meetingLink: 'https://meet.google.com/abc-defg-hij',
    },
    {
        id: '2',
        title: 'Product Review',
        start: new Date(Date.now() + 1000 * 60 * 60 * 2), // 2 hours from now
        end: new Date(Date.now() + 1000 * 60 * 60 * 3),
        description: 'Review Q1 product roadmap',
    },
    {
        id: '3',
        title: 'Client Call',
        start: new Date(Date.now() + 1000 * 60 * 60 * 24), // Tomorrow
        end: new Date(Date.now() + 1000 * 60 * 60 * 25),
        description: 'Quarterly business review',
    },
]

export function CalendarWidget({ className }: CalendarWidgetProps) {
    const [events, setEvents] = useState<CalendarEvent[]>([])
    const [isConnected, setIsConnected] = useState(false)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        // Simulate loading delay
        const timer = setTimeout(() => {
            setEvents(mockEvents)
            setIsConnected(true) // Set to false to show "Connect" UI
            setIsLoading(false)
        }, 500)

        return () => clearTimeout(timer)
    }, [])

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        })
    }

    const formatDate = (date: Date) => {
        const today = new Date()
        const tomorrow = new Date(today)
        tomorrow.setDate(tomorrow.getDate() + 1)

        if (date.toDateString() === today.toDateString()) {
            return 'Today'
        } else if (date.toDateString() === tomorrow.toDateString()) {
            return 'Tomorrow'
        }
        return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    }

    const getTimeUntil = (date: Date) => {
        const now = new Date()
        const diff = date.getTime() - now.getTime()
        const minutes = Math.floor(diff / (1000 * 60))
        const hours = Math.floor(diff / (1000 * 60 * 60))

        if (minutes < 60) {
            return `in ${minutes} min`
        } else if (hours < 24) {
            return `in ${hours}h`
        }
        return ''
    }

    if (isLoading) {
        return (
            <Card className={className}>
                <CardContent className="flex items-center justify-center h-48">
                    <span className="animate-spin text-2xl">⏳</span>
                </CardContent>
            </Card>
        )
    }

    if (!isConnected) {
        return (
            <Card className={className}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <span>📅</span> Calendar
                    </CardTitle>
                    <CardDescription>Connect your Google Calendar</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700">
                        🔗 Connect Google Calendar
                    </Button>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className={className}>
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <span>📅</span> Upcoming Events
                    </CardTitle>
                    <Button variant="ghost" size="sm">
                        ➕
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="space-y-3">
                {events.map((event) => (
                    <div
                        key={event.id}
                        className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-slate-900 dark:text-white text-sm truncate">
                                    {event.title}
                                </h4>
                                <p className="text-xs text-slate-500 mt-1">
                                    {formatDate(event.start)} • {formatTime(event.start)} - {formatTime(event.end)}
                                </p>
                            </div>
                            <span className="text-xs text-blue-600 dark:text-blue-400 font-medium whitespace-nowrap">
                                {getTimeUntil(event.start)}
                            </span>
                        </div>
                        {event.meetingLink && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="mt-2 text-xs text-blue-600 hover:text-blue-700 p-0 h-auto"
                            >
                                🔗 Join Meeting
                            </Button>
                        )}
                    </div>
                ))}

                {events.length === 0 && (
                    <div className="text-center py-4 text-slate-500 text-sm">
                        No upcoming events
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
