'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

interface ClockWidgetProps {
    className?: string
}

export function ClockWidget({ className }: ClockWidgetProps) {
    const [date, setDate] = useState<Date | null>(null)

    useEffect(() => {
        setDate(new Date())
        const timer = setInterval(() => {
            setDate(new Date())
        }, 1000)
        return () => clearInterval(timer)
    }, [])

    if (!date) return <div className={cn("h-10 w-32 animate-pulse bg-muted/20 rounded-md", className)} />

    // Format: "Mon, 12 Oct"
    const dateStr = date.toLocaleDateString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short'
    })

    // Format: "10:45 AM"
    const timeStr = date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    })

    return (
        <div className={cn("flex flex-col items-end justify-center leading-tight", className)}>
            <span className="text-xl font-bold font-mono tracking-tight text-foreground/90">
                {timeStr}
            </span>
            <span className="text-xs font-medium text-muted-foreground/80 uppercase tracking-widest">
                {dateStr}
            </span>
        </div>
    )
}
