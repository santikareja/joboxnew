'use client'

import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface StatusSelectorProps {
    status: 'online' | 'away' | 'busy' | 'offline'
    onStatusChange: (status: 'online' | 'away' | 'busy' | 'offline') => void
}

const statusOptions = [
    { value: 'online', label: 'Online', emoji: '🟢', color: 'bg-emerald-500' },
    { value: 'away', label: 'Away', emoji: '🟡', color: 'bg-amber-500' },
    { value: 'busy', label: 'Busy', emoji: '🔴', color: 'bg-red-500' },
    { value: 'offline', label: 'Appear Offline', emoji: '⚫', color: 'bg-slate-400' },
] as const

export function StatusSelector({ status, onStatusChange }: StatusSelectorProps) {
    const currentStatus = statusOptions.find((s) => s.value === status)!

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    className="bg-white dark:bg-slate-800 shadow-lg border-slate-200 dark:border-slate-700 gap-2"
                >
                    <span className={`w-2 h-2 rounded-full ${currentStatus.color}`} />
                    <span className="text-sm">{currentStatus.label}</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
                {statusOptions.map((option) => (
                    <DropdownMenuItem
                        key={option.value}
                        onClick={() => onStatusChange(option.value)}
                        className={status === option.value ? 'bg-slate-100 dark:bg-slate-800' : ''}
                    >
                        <span className="mr-2">{option.emoji}</span>
                        {option.label}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
