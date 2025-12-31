'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Command } from 'cmdk'
import { motion, AnimatePresence } from 'framer-motion'
import {
    Plus,
    Search,
    MessageSquare,
    Calendar,
    FolderOpen,
    Zap,
    Bot,
    ClipboardList,
    Building2,
    Home,
    Settings,
    User,
    Hash,
    Sparkles,
    X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { commandPaletteVariants } from '@/lib/motion/config'

interface CommandPaletteProps {
    open: boolean
    onOpenChange: (open: boolean) => void
}

interface CommandItem {
    id: string
    label: string
    icon: React.ComponentType<{ className?: string }>
    shortcut?: string
    action: () => void
    group: string
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
    const router = useRouter()
    const inputRef = React.useRef<HTMLInputElement>(null)
    const [search, setSearch] = React.useState('')

    // Focus input when opened
    React.useEffect(() => {
        if (open) {
            setSearch('')
            setTimeout(() => inputRef.current?.focus(), 50)
        }
    }, [open])

    // Close on ESC
    React.useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && open) {
                e.preventDefault()
                e.stopPropagation()
                onOpenChange(false)
            }
        }

        if (open) {
            document.addEventListener('keydown', handleKeyDown, true)
            return () => document.removeEventListener('keydown', handleKeyDown, true)
        }
    }, [open, onOpenChange])

    const handleSelect = React.useCallback((action: () => void) => {
        action()
        onOpenChange(false)
    }, [onOpenChange])

    // Command items
    const commands: CommandItem[] = React.useMemo(() => [
        // Quick Actions
        {
            id: 'create-task',
            label: 'Create Task',
            icon: Plus,
            shortcut: '⌘T',
            action: () => router.push('/workspace?action=create-task'),
            group: 'Quick Actions',
        },
        {
            id: 'new-channel',
            label: 'New Channel',
            icon: Hash,
            action: () => router.push('/channels?action=create'),
            group: 'Quick Actions',
        },
        {
            id: 'ask-jobi',
            label: 'Ask JOBI',
            icon: Bot,
            shortcut: '⌘J',
            action: () => {
                // Trigger JOBI drawer
                document.dispatchEvent(new CustomEvent('open-jobi'))
            },
            group: 'Quick Actions',
        },
        {
            id: 'daily-update',
            label: 'Daily Update',
            icon: ClipboardList,
            action: () => router.push('/updates'),
            group: 'Quick Actions',
        },

        // Navigation
        {
            id: 'nav-dashboard',
            label: 'Go to Dashboard',
            icon: Home,
            action: () => router.push('/dashboard'),
            group: 'Navigation',
        },
        {
            id: 'nav-office',
            label: 'Go to Virtual Office',
            icon: Building2,
            action: () => router.push('/office'),
            group: 'Navigation',
        },
        {
            id: 'nav-channels',
            label: 'Go to Channels',
            icon: MessageSquare,
            action: () => router.push('/channels'),
            group: 'Navigation',
        },
        {
            id: 'nav-calendar',
            label: 'Go to Calendar',
            icon: Calendar,
            action: () => router.push('/calendar'),
            group: 'Navigation',
        },
        {
            id: 'nav-files',
            label: 'Go to Files',
            icon: FolderOpen,
            action: () => router.push('/files'),
            group: 'Navigation',
        },
        {
            id: 'nav-settings',
            label: 'Settings',
            icon: Settings,
            action: () => router.push('/settings'),
            group: 'Navigation',
        },
        {
            id: 'nav-profile',
            label: 'Profile',
            icon: User,
            action: () => router.push('/profile'),
            group: 'Navigation',
        },

        // AI Commands
        {
            id: 'ai-summarize',
            label: 'Summarize Today',
            icon: Sparkles,
            action: () => {
                document.dispatchEvent(new CustomEvent('open-jobi', {
                    detail: { prompt: 'Summarize my day' }
                }))
            },
            group: 'AI Commands',
        },
        {
            id: 'ai-tasks',
            label: 'Show My Tasks',
            icon: ClipboardList,
            action: () => router.push('/workspace'),
            group: 'AI Commands',
        },
        {
            id: 'ai-blockers',
            label: "What's Blocking Us?",
            icon: Zap,
            action: () => {
                document.dispatchEvent(new CustomEvent('open-jobi', {
                    detail: { prompt: "What's blocking our team?" }
                }))
            },
            group: 'AI Commands',
        },
    ], [router])

    const groups = React.useMemo(() => {
        const groupMap = new Map<string, CommandItem[]>()
        commands.forEach(cmd => {
            const items = groupMap.get(cmd.group) || []
            items.push(cmd)
            groupMap.set(cmd.group, items)
        })
        return groupMap
    }, [commands])

    if (!open) return null

    return (
        <AnimatePresence>
            {/* Backdrop */}
            <motion.div
                key="command-palette-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
                onClick={() => onOpenChange(false)}
            />

            {/* Command Dialog */}
            <motion.div
                key="command-palette-dialog"
                variants={commandPaletteVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className={cn(
                    "fixed left-1/2 top-[20%] z-50 -translate-x-1/2",
                    "w-full max-w-[600px] mx-4",
                    "max-sm:top-4 max-sm:max-w-none max-sm:mx-2 max-sm:left-0 max-sm:translate-x-0 max-sm:px-2"
                )}
            >
                <Command
                    className={cn(
                        "w-full rounded-xl border bg-popover text-popover-foreground shadow-2xl",
                        "overflow-hidden"
                    )}
                    loop
                    shouldFilter={true}
                >
                    {/* Search Input */}
                    <div className="flex items-center border-b px-4">
                        <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                        <Command.Input
                            ref={inputRef}
                            value={search}
                            onValueChange={setSearch}
                            placeholder="Type a command or search..."
                            className="flex-1 h-14 px-3 text-sm bg-transparent outline-none placeholder:text-muted-foreground"
                        />
                        <button
                            onClick={() => onOpenChange(false)}
                            className="p-1 rounded hover:bg-muted"
                        >
                            <X className="w-4 h-4 text-muted-foreground" />
                        </button>
                    </div>

                    {/* Command List */}
                    <Command.List className="max-h-[400px] overflow-y-auto p-2">
                        <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
                            No results found.
                        </Command.Empty>

                        {Array.from(groups.entries()).map(([group, items]) => (
                            <Command.Group
                                key={group}
                                heading={group}
                                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
                            >
                                {items.map(item => (
                                    <Command.Item
                                        key={item.id}
                                        value={item.label}
                                        onSelect={() => handleSelect(item.action)}
                                        className={cn(
                                            "flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer",
                                            "text-sm text-foreground",
                                            "aria-selected:bg-accent aria-selected:text-accent-foreground",
                                            "transition-colors"
                                        )}
                                    >
                                        <item.icon className="w-4 h-4 text-muted-foreground" />
                                        <span className="flex-1">{item.label}</span>
                                        {item.shortcut && (
                                            <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                                                {item.shortcut}
                                            </kbd>
                                        )}
                                    </Command.Item>
                                ))}
                            </Command.Group>
                        ))}
                    </Command.List>

                    {/* Footer */}
                    <div className="flex items-center justify-between px-4 py-2 border-t bg-muted/50 text-xs text-muted-foreground">
                        <div className="flex items-center gap-4">
                            <span className="flex items-center gap-1">
                                <kbd className="px-1 py-0.5 rounded border bg-muted">↑↓</kbd>
                                Navigate
                            </span>
                            <span className="flex items-center gap-1">
                                <kbd className="px-1 py-0.5 rounded border bg-muted">↵</kbd>
                                Select
                            </span>
                            <span className="flex items-center gap-1">
                                <kbd className="px-1 py-0.5 rounded border bg-muted">Esc</kbd>
                                Close
                            </span>
                        </div>
                    </div>
                </Command>
            </motion.div>
        </AnimatePresence>
    )
}

// Hook to manage command palette state
export function useCommandPalette() {
    const [open, setOpen] = React.useState(false)

    React.useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                setOpen(prev => !prev)
            }
        }

        document.addEventListener('keydown', down)
        return () => document.removeEventListener('keydown', down)
    }, [])

    return { open, setOpen }
}
