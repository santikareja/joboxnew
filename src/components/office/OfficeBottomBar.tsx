'use client'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { StatusSelector } from './StatusSelector'
import { Mic, MapPin, MicOff } from 'lucide-react'
import { useState } from 'react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface OfficeBottomBarProps {
    className?: string
    status: 'online' | 'away' | 'busy' | 'offline'
    onStatusChange: (status: 'online' | 'away' | 'busy' | 'offline') => void
    currentRoom: string
}

export function OfficeBottomBar({
    className,
    status,
    onStatusChange,
    currentRoom
}: OfficeBottomBarProps) {
    const [isMuted, setIsMuted] = useState(true)

    return (
        <div className={cn(
            "h-16 bg-background/80 backdrop-blur-md border-t flex items-center justify-between px-6 shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.1)]",
            className
        )}>
            {/* Left: Location */}
            <div className="flex items-center gap-3 min-w-[200px]">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary">
                    <MapPin className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                        Location
                    </span>
                    <span className="text-sm font-semibold truncate max-w-[150px]">
                        {currentRoom}
                    </span>
                </div>
            </div>

            {/* Center: PTT Controls */}
            <div className="flex items-center justify-center gap-4 flex-1">
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                size="lg"
                                variant={isMuted ? "outline" : "destructive"} // Muted = outline, Active = red? Or Active = Primary? usually PTT is Hold to Talk.
                                className={cn(
                                    "rounded-full w-14 h-14 shadow-lg border-2 transition-all active:scale-95",
                                    isMuted
                                        ? "border-muted-foreground/20 hover:border-primary/50 hover:bg-primary/5"
                                        : "bg-red-500 hover:bg-red-600 border-red-400 text-white animate-pulse"
                                )}
                                onMouseDown={() => setIsMuted(false)}
                                onMouseUp={() => setIsMuted(true)}
                                onMouseLeave={() => setIsMuted(true)}
                                onKeyDown={(e) => { if (e.code === 'Space') setIsMuted(false) }}
                                onKeyUp={(e) => { if (e.code === 'Space') setIsMuted(true) }}
                            >
                                {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Hold Space to Talk</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>

            {/* Right: Status */}
            <div className="flex items-center justify-end min-w-[200px]">
                <StatusSelector status={status} onStatusChange={onStatusChange} />
            </div>
        </div>
    )
}
