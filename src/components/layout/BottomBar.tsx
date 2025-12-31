'use client'

import { cn } from "@/lib/utils"
import { GlobalBottomBar } from "@/components/layout/GlobalBottomBar"

interface BottomBarProps {
    className?: string
}

export function BottomBar({ className }: BottomBarProps) {
    return (
        <div className={cn("mt-auto", className)}>
            <GlobalBottomBar />
        </div>
    )
}
