'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    Home,
    Building2,
    LayoutGrid,
    Sparkles,
    User as UserIcon,
    Settings,
    ChevronLeft,
    ChevronRight,
    MessageSquare,
    ClipboardList,
    Calendar,
    FolderOpen
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
    TooltipProvider,
} from '@/components/ui/tooltip'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

// Define nav items with Lucide icons
const navItems = [
    { href: '/dashboard', label: 'Overview', icon: Home },
    { href: '/office', label: 'Virtual Office', icon: Building2 },
    { href: '/channels', label: 'Channels', icon: MessageSquare },
    { href: '/updates', label: 'Daily Updates', icon: ClipboardList },
    { href: '/calendar', label: 'Calendar', icon: Calendar },
    { href: '/files', label: 'Files', icon: FolderOpen },
    { href: '/workspace', label: 'My Workspace', icon: LayoutGrid },
    { href: '/ceo', label: 'CEO Insights', icon: Sparkles },
    { href: '/profile', label: 'Profile', icon: UserIcon },
    { href: '/settings', label: 'Settings', icon: Settings },
]

function NavLink({ href, label, icon: Icon, collapsed = false }: { href: string; label: string; icon: any; collapsed?: boolean }) {
    const pathname = usePathname()
    // Exact match for dashboard, startsWith for others to handle sub-routes
    const isActive = href === '/dashboard'
        ? pathname === '/dashboard'
        : pathname.startsWith(href)

    return (
        <Tooltip delayDuration={0}>
            <TooltipTrigger asChild>
                <Link
                    href={href}
                    className={cn(
                        "flex items-center gap-3 px-3 py-2 rounded-md transition-colors relative group",
                        isActive
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        collapsed && "justify-center px-2"
                    )}
                >
                    <Icon className={cn("w-5 h-5 shrink-0", isActive && "animate-pulse-subtle")} />
                    {!collapsed && <span className="text-sm font-medium truncate">{label}</span>}

                    {/* Active Indicator (Left Border) for non-collapsed */}
                    {!collapsed && isActive && (
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 h-8 w-1 bg-foreground rounded-r-full opacity-20" />
                    )}
                </Link>
            </TooltipTrigger>
            {collapsed && (
                <TooltipContent side="right" className="flex items-center gap-2">
                    {label}
                </TooltipContent>
            )}
        </Tooltip>
    )
}

export function Sidebar({ className }: { className?: string }) {
    const [collapsed, setCollapsed] = useState(false)

    return (
        <TooltipProvider delayDuration={0}>
            <aside
                className={cn(
                    "bg-card border-r flex flex-col transition-all duration-300 relative z-20",
                    collapsed ? "w-16" : "w-64",
                    className
                )}
            >
                {/* Header */}
                <div className={cn("h-16 flex items-center border-b px-4", collapsed ? "justify-center" : "justify-between")}>
                    <div className="flex items-center gap-2 overflow-hidden">
                        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
                            <span className="text-primary-foreground font-bold text-lg">J</span>
                        </div>
                        {!collapsed && (
                            <span className="font-bold text-xl tracking-tight">JOBOXS</span>
                        )}
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        className={cn("text-muted-foreground hidden md:flex", collapsed && "absolute -right-3 top-6 h-6 w-6 bg-background border rounded-full shadow-sm")}
                        onClick={() => setCollapsed(!collapsed)}
                    >
                        {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-4 h-4" />}
                    </Button>
                </div>

                {/* User Profile Summary (Mini) */}
                {!collapsed && (
                    <div className="p-4 border-b bg-muted/20">
                        <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9 border-2 border-background">
                                <AvatarImage src="/avatar-placeholder.png" />
                                <AvatarFallback>JD</AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col overflow-hidden">
                                <span className="text-sm font-semibold truncate">John Doe</span>
                                <span className="text-xs text-muted-foreground truncate">Product Manager</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Navigation */}
                <div className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
                    {navItems.map((item) => (
                        <NavLink key={item.href} {...item} collapsed={collapsed} />
                    ))}
                </div>

                {/* Footer */}
                <div className="p-4 border-t text-xs text-muted-foreground text-center">
                    {!collapsed && (
                        <span>v3.0.0 (Beta)</span>
                    )}
                </div>
            </aside>
        </TooltipProvider>
    )
}
