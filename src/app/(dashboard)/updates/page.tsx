'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
    CalendarDays,
    CheckCircle2,
    AlertCircle,
    ArrowRight,
    Mic,
    MicOff,
    Send,
    Loader2
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

interface AsyncUpdate {
    id: string
    user_id: string
    done_text?: string
    blockers_text?: string
    plans_text?: string
    update_type: 'text' | 'voice'
    update_date: string
    created_at: string
    user: {
        id: string
        name: string
        avatar?: string
    }
}

export default function UpdatesPage() {
    const supabase = createClient()

    const [updates, setUpdates] = useState<AsyncUpdate[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [currentUserId, setCurrentUserId] = useState<string | null>(null)

    // Form state
    const [doneText, setDoneText] = useState('')
    const [blockersText, setBlockersText] = useState('')
    const [plansText, setPlansText] = useState('')
    const [hasSubmittedToday, setHasSubmittedToday] = useState(false)

    // Get current user
    useEffect(() => {
        const getUser = async () => {
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                setCurrentUserId(user.id)
            }
        }
        getUser()
    }, [supabase])

    // Fetch updates
    useEffect(() => {
        const fetchUpdates = async () => {
            try {
                const res = await fetch('/api/updates')
                if (!res.ok) throw new Error('Failed to fetch updates')

                const { updates: fetchedUpdates } = await res.json()
                setUpdates(fetchedUpdates || [])

                // Check if user has submitted today
                const today = new Date().toISOString().split('T')[0]
                const todayUpdate = fetchedUpdates?.find(
                    (u: AsyncUpdate) => u.user_id === currentUserId && u.update_date === today
                )

                if (todayUpdate) {
                    setHasSubmittedToday(true)
                    setDoneText(todayUpdate.done_text || '')
                    setBlockersText(todayUpdate.blockers_text || '')
                    setPlansText(todayUpdate.plans_text || '')
                }
            } catch (err) {
                console.error(err)
                toast.error('Failed to load updates')
            } finally {
                setIsLoading(false)
            }
        }

        fetchUpdates()
    }, [currentUserId])

    const handleSubmit = async () => {
        if (!doneText.trim() && !blockersText.trim() && !plansText.trim()) {
            toast.error('Please fill in at least one field')
            return
        }

        setIsSaving(true)
        try {
            const res = await fetch('/api/updates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    done_text: doneText.trim(),
                    blockers_text: blockersText.trim(),
                    plans_text: plansText.trim(),
                }),
            })

            if (!res.ok) throw new Error('Failed to save update')

            toast.success('Daily update submitted!')
            setHasSubmittedToday(true)

            // Refresh updates
            const { updates: refreshed } = await (await fetch('/api/updates')).json()
            setUpdates(refreshed || [])
        } catch (err) {
            console.error(err)
            toast.error('Failed to submit update')
        } finally {
            setIsSaving(false)
        }
    }

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr)
        const today = new Date()
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)

        if (dateStr === today.toISOString().split('T')[0]) {
            return 'Today'
        }
        if (dateStr === yesterday.toISOString().split('T')[0]) {
            return 'Yesterday'
        }
        return date.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric'
        })
    }

    // Group updates by date
    const groupedUpdates = updates.reduce((acc, update) => {
        const date = update.update_date
        if (!acc[date]) {
            acc[date] = []
        }
        acc[date].push(update)
        return acc
    }, {} as Record<string, AsyncUpdate[]>)

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">Daily Updates</h1>
                <p className="text-muted-foreground">
                    Share your progress with the team — no meetings required
                </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Submit Form */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <CalendarDays className="w-5 h-5" />
                            {hasSubmittedToday ? 'Update Your Status' : "Today's Update"}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                What did you accomplish?
                            </label>
                            <Textarea
                                placeholder="I finished the login page redesign..."
                                value={doneText}
                                onChange={(e) => setDoneText(e.target.value)}
                                rows={3}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-amber-500" />
                                Any blockers?
                            </label>
                            <Textarea
                                placeholder="Waiting on API documentation..."
                                value={blockersText}
                                onChange={(e) => setBlockersText(e.target.value)}
                                rows={2}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium flex items-center gap-2">
                                <ArrowRight className="w-4 h-4 text-blue-500" />
                                Plans for tomorrow?
                            </label>
                            <Textarea
                                placeholder="Start working on the dashboard..."
                                value={plansText}
                                onChange={(e) => setPlansText(e.target.value)}
                                rows={2}
                            />
                        </div>

                        <div className="flex items-center justify-between pt-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => toast.info('Voice updates coming soon!')}
                            >
                                <Mic className="w-4 h-4 mr-2" />
                                Record Voice
                            </Button>

                            <Button onClick={handleSubmit} disabled={isSaving}>
                                {isSaving ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <Send className="w-4 h-4 mr-2" />
                                )}
                                {hasSubmittedToday ? 'Update' : 'Submit'}
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Team Updates */}
                <Card className="max-h-[600px] overflow-hidden flex flex-col">
                    <CardHeader className="shrink-0">
                        <CardTitle>Team Updates</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 overflow-y-auto">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-8">
                                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                            </div>
                        ) : updates.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <CalendarDays className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                <p className="text-sm">No updates yet</p>
                                <p className="text-xs">Be the first to share!</p>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {Object.entries(groupedUpdates).map(([date, dayUpdates]) => (
                                    <div key={date}>
                                        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                                            {formatDate(date)}
                                        </h3>
                                        <div className="space-y-4">
                                            {dayUpdates.map(update => (
                                                <div
                                                    key={update.id}
                                                    className={cn(
                                                        "p-3 rounded-lg border",
                                                        update.user_id === currentUserId
                                                            ? "bg-primary/5 border-primary/20"
                                                            : "bg-muted/30"
                                                    )}
                                                >
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <Avatar className="w-6 h-6">
                                                            <AvatarImage src={update.user.avatar} />
                                                            <AvatarFallback className="text-xs">
                                                                {update.user.name[0]}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <span className="text-sm font-medium">
                                                            {update.user.name}
                                                            {update.user_id === currentUserId && (
                                                                <span className="text-muted-foreground"> (you)</span>
                                                            )}
                                                        </span>
                                                    </div>

                                                    {update.done_text && (
                                                        <div className="text-sm mb-1">
                                                            <span className="text-emerald-600">✓</span>{' '}
                                                            {update.done_text}
                                                        </div>
                                                    )}
                                                    {update.blockers_text && (
                                                        <div className="text-sm mb-1 text-amber-600">
                                                            ⚠️ {update.blockers_text}
                                                        </div>
                                                    )}
                                                    {update.plans_text && (
                                                        <div className="text-sm text-muted-foreground">
                                                            → {update.plans_text}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
