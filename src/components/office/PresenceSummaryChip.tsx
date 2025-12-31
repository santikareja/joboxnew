'use client'

import { useMemo } from 'react'
import { cn } from '@/lib/utils'
import { usePresenceStore } from '@/stores/presenceStore'
import { Circle } from 'lucide-react'

interface PresenceSummaryChipProps {
    className?: string
    onFilterClick?: (filter: 'all' | 'online' | 'busy' | 'away') => void
}

export function PresenceSummaryChip({
    className,
    onFilterClick
}: PresenceSummaryChipProps) {
    // Use stable selector - get the Map directly, then memoize the array
    const usersMap = usePresenceStore((state) => state.users)

    // Memoize the users array to prevent re-renders
    const users = useMemo(() => {
        return Array.from(usersMap.values())
    }, [usersMap])

    const counts = useMemo(() => {
        return users.reduce(
            (acc, user) => {
                acc.total++
                switch (user.status) {
                    case 'online':
                        acc.online++
                        break
                    case 'busy':
                        acc.busy++
                        break
                    case 'away':
                        acc.away++
                        break
                    case 'offline':
                        acc.offline++
                        break
                }
                return acc
            },
            { total: 0, online: 0, busy: 0, away: 0, offline: 0 }
        )
    }, [users])

    // Check if anyone is "in meeting" (we can infer from room name or add specific status)
    const inMeeting = useMemo(() => {
        return users.filter(u =>
            u.currentRoom?.toLowerCase().includes('meeting')
        ).length
    }, [users])

    return (
        <div
            className={cn(
                "flex items-center gap-3 px-4 py-2.5 rounded-full",
                "bg-white/90 dark:bg-slate-900/90 backdrop-blur-md",
                "border border-border/50 shadow-lg",
                "transition-all hover:scale-[1.02] cursor-pointer",
                "select-none",
                className
            )}
            onClick={() => onFilterClick?.('all')}
        >
            {/* User avatars stack */}
            <div className="flex -space-x-2">
                {users.slice(0, 3).map((user, i) => (
                    <div
                        key={user.id}
                        className={cn(
                            "w-6 h-6 rounded-full border-2 border-white dark:border-slate-900",
                            "flex items-center justify-center text-[10px] font-bold text-white",
                            user.status === 'online' ? 'bg-emerald-500' :
                                user.status === 'busy' ? 'bg-red-500' :
                                    user.status === 'away' ? 'bg-amber-500' : 'bg-slate-400'
                        )}
                        style={{ zIndex: 3 - i }}
                    >
                        {user.avatar ? (
                            <img src={user.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                        ) : (
                            user.name[0]
                        )}
                    </div>
                ))}
                {users.length > 3 && (
                    <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 border-2 border-white dark:border-slate-900 flex items-center justify-center text-[10px] font-bold text-slate-600 dark:text-slate-300">
                        +{users.length - 3}
                    </div>
                )}
            </div>

            <div className="h-4 w-px bg-border" />

            {/* Status counts */}
            <div className="flex items-center gap-3 text-xs font-medium">
                <button
                    className="flex items-center gap-1.5 hover:opacity-70 transition-opacity"
                    onClick={(e) => { e.stopPropagation(); onFilterClick?.('online') }}
                >
                    <Circle className="w-2 h-2 fill-emerald-500 text-emerald-500" />
                    <span>{counts.online} online</span>
                </button>

                {counts.busy > 0 && (
                    <button
                        className="flex items-center gap-1.5 hover:opacity-70 transition-opacity"
                        onClick={(e) => { e.stopPropagation(); onFilterClick?.('busy') }}
                    >
                        <Circle className="w-2 h-2 fill-red-500 text-red-500" />
                        <span>{counts.busy} busy</span>
                    </button>
                )}

                {inMeeting > 0 && (
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                        <Circle className="w-2 h-2 fill-blue-500 text-blue-500" />
                        <span>{inMeeting} in meeting</span>
                    </span>
                )}

                {counts.away > 0 && (
                    <button
                        className="flex items-center gap-1.5 hover:opacity-70 transition-opacity"
                        onClick={(e) => { e.stopPropagation(); onFilterClick?.('away') }}
                    >
                        <Circle className="w-2 h-2 fill-amber-500 text-amber-500" />
                        <span>{counts.away} away</span>
                    </button>
                )}
            </div>
        </div>
    )
}
