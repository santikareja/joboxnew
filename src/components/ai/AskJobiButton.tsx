'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AskJobiButtonProps {
    onClick: () => void
    className?: string
}

export function AskJobiButton({ onClick, className }: AskJobiButtonProps) {
    const [isHovered, setIsHovered] = useState(false)

    return (
        <Button
            onClick={onClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className={cn(
                // Position above bottom bar
                'fixed bottom-20 right-6 z-40 h-12 rounded-full transition-all duration-300',
                // Premium gradient with glass effect
                'bg-gradient-to-r from-blue-600/90 to-indigo-600/90 hover:from-blue-600 hover:to-indigo-700',
                'backdrop-blur-sm border border-white/20',
                // Shadow and hover effects
                'shadow-lg shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30',
                'hover:scale-105',
                // Width animation
                isHovered ? 'w-32 px-4' : 'w-12 px-0',
                className
            )}
        >
            <div className="flex items-center gap-2">
                <Sparkles className={cn(
                    'w-5 h-5 shrink-0 transition-transform',
                    isHovered && 'animate-pulse'
                )} />
                <span className={cn(
                    'text-sm font-medium whitespace-nowrap overflow-hidden transition-all duration-300',
                    isHovered ? 'w-auto opacity-100' : 'w-0 opacity-0'
                )}>
                    Ask JOBI
                </span>
            </div>
        </Button>
    )
}
