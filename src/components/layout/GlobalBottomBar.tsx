'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { StatusSelector } from '@/components/office/StatusSelector'
import { usePresenceStore } from '@/stores/presenceStore'
import { PTTButton } from '@/components/ptt/PTTButton'
import { MapPin, Building2 } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface GlobalBottomBarProps {
    className?: string
}

export function GlobalBottomBar({ className }: GlobalBottomBarProps) {
    const pathname = usePathname()
    const [mounted, setMounted] = useState(false)

    // Use stable selectors
    const usersMap = usePresenceStore((state) => state.users)
    const currentUserId = usePresenceStore((state) => state.currentUserId)
    const updateStatus = usePresenceStore((state) => state.updateStatus)
    const isConnected = usePresenceStore((state) => state.isConnected)

    // Memoize current user to avoid infinite loops
    const currentUser = useMemo(() => {
        return currentUserId ? usersMap.get(currentUserId) : null
    }, [usersMap, currentUserId])

    const [status, setStatus] = useState<'online' | 'away' | 'busy' | 'offline'>('online')

    // Mount effect - only render after client hydration
    useEffect(() => {
        setMounted(true)
    }, [])

    // Sync status from presence store (only when currentUser.status changes)
    useEffect(() => {
        if (currentUser?.status && currentUser.status !== status) {
            setStatus(currentUser.status)
        }
    }, [currentUser?.status]) // eslint-disable-line react-hooks/exhaustive-deps

    const handleStatusChange = useCallback((newStatus: 'online' | 'away' | 'busy' | 'offline') => {
        setStatus(newStatus)
        updateStatus(newStatus)
    }, [updateStatus])

    // Determine current location text
    const locationText = useMemo(() => {
        if (pathname?.startsWith('/office')) {
            return currentUser?.currentRoom || 'Virtual Office'
        }
        if (pathname?.startsWith('/workspace')) {
            return 'Workspace'
        }
        if (pathname?.startsWith('/dashboard')) {
            return 'Dashboard'
        }
        if (pathname?.startsWith('/ceo')) {
            return 'CEO Insights'
        }
        return 'Joboxs'
    }, [pathname, currentUser?.currentRoom])

    const isOffice = pathname?.startsWith('/office')

    // Prevent hydration mismatch by not rendering until mounted
    if (!mounted) {
        return (
            <div className={cn(
                "h-16 bg-background/80 backdrop-blur-md border-t",
                "flex items-center justify-center px-4 md:px-6",
                className
            )}>
                {/* Skeleton placeholder */}
            </div>
        )
    }

    return (
        <div className={cn(
            "h-16 bg-background/80 backdrop-blur-md border-t",
            "flex items-center justify-between px-4 md:px-6",
            "shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.1)]",
            className
        )}>
            {/* Left: Location */}
            <div className="flex items-center gap-3 min-w-[160px]">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary">
                    {isOffice ? (
                        <MapPin className="w-4 h-4" />
                    ) : (
                        <Building2 className="w-4 h-4" />
                    )}
                </div>
                <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                        Location
                    </span>
                    <span className="text-sm font-semibold truncate max-w-[120px]">
                        {locationText}
                    </span>
                </div>
            </div>

            {/* Center: PTT Button (simplified for global use) */}
            <div className="flex items-center justify-center flex-1">
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className="scale-75">
                                <PTTButton
                                    onTranscriptionReceived={(text) => {
                                        console.log('Transcription:', text)
                                    }}
                                />
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Hold Space to Talk</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>

            {/* Right: Status */}
            <div className="flex items-center justify-end gap-3 min-w-[160px]">
                {isConnected && (
                    <span className="hidden md:flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        Connected
                    </span>
                )}
                <StatusSelector
                    status={status}
                    onStatusChange={handleStatusChange}
                />
            </div>
        </div>
    )
}
