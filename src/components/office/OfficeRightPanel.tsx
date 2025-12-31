'use client'

import { useState, useMemo, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { usePresenceStore } from '@/stores/presenceStore'
import { useActivityStore, formatActivityMessage } from '@/stores/activityStore'
import { JobiDrawer } from '@/components/ai/JobiDrawer'
import { AvatarContextMenu } from './AvatarContextMenu'
import {
    Users,
    ListTodo,
    Activity,
    Bot,
    Search,
    ChevronRight,
    ChevronLeft,
    Clock,
    Filter
} from 'lucide-react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface OfficeRightPanelProps {
    className?: string
    isOpen: boolean
    onToggle: () => void
    currentRoom?: string
}

type Tab = 'people' | 'tasks' | 'activity' | 'ai'
type PeopleFilter = 'all' | 'same_room' | 'my_team'

export function OfficeRightPanel({
    className,
    isOpen,
    onToggle,
    currentRoom = 'Lobby'
}: OfficeRightPanelProps) {
    const [activeTab, setActiveTab] = useState<Tab>('people')
    const [peopleFilter, setPeopleFilter] = useState<PeopleFilter>('all')
    const [searchQuery, setSearchQuery] = useState('')
    const [jobiOpen, setJobiOpen] = useState(false)

    // Use stable selectors for Zustand
    const usersMap = usePresenceStore((state) => state.users)
    const currentUserId = usePresenceStore((state) => state.currentUserId)

    // Memoize users array
    const presenceUsers = useMemo(() => {
        return Array.from(usersMap.values())
    }, [usersMap])

    // Activity events
    const activityEvents = useActivityStore((state) => state.events)

    // Filter users
    const filteredUsers = useMemo(() => {
        let users = presenceUsers

        // Apply filter
        if (peopleFilter === 'same_room') {
            users = users.filter(u => u.currentRoom === currentRoom)
        }
        // 'my_team' would need team data - placeholder for now

        // Apply search
        if (searchQuery) {
            const query = searchQuery.toLowerCase()
            users = users.filter(u =>
                u.name.toLowerCase().includes(query) ||
                u.currentRoom?.toLowerCase().includes(query)
            )
        }

        return users
    }, [presenceUsers, peopleFilter, currentRoom, searchQuery])

    const tabs: { id: Tab; icon: any; label: string }[] = [
        { id: 'people', icon: Users, label: 'People' },
        { id: 'tasks', icon: ListTodo, label: 'Tasks' },
        { id: 'activity', icon: Activity, label: 'Activity' },
        { id: 'ai', icon: Bot, label: 'AI' }
    ]

    const handleTabClick = useCallback((tabId: Tab) => {
        setActiveTab(tabId)
    }, [])

    const handleTabClickAndOpen = useCallback((tabId: Tab) => {
        setActiveTab(tabId)
        onToggle()
    }, [onToggle])

    const openJoBI = useCallback(() => {
        setJobiOpen(true)
    }, [])

    // Collapsed state
    if (!isOpen) {
        return (
            <div className={cn("h-full border-l bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 w-12 flex flex-col items-center py-4 gap-4 transition-all duration-300", className)}>
                <Button variant="ghost" size="icon" onClick={onToggle} className="mb-2">
                    <ChevronLeft className="h-4 w-4" />
                </Button>
                {tabs.map(tab => (
                    <Button
                        key={tab.id}
                        variant={activeTab === tab.id ? "secondary" : "ghost"}
                        size="icon"
                        onClick={() => handleTabClickAndOpen(tab.id)}
                        className="rounded-full h-10 w-10 text-muted-foreground hover:text-foreground"
                    >
                        <tab.icon className="h-5 w-5" />
                    </Button>
                ))}
            </div>
        )
    }

    return (
        <div className={cn("h-full border-l bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 w-80 flex flex-col transition-all duration-300", className)}>
            {/* Header / Tabs */}
            <div className="flex items-center justify-between p-2 border-b">
                <div className="flex bg-muted/50 p-1 rounded-lg gap-1 flex-1 mr-2">
                    {tabs.map(tab => (
                        <Button
                            key={tab.id}
                            variant={activeTab === tab.id ? "secondary" : "ghost"}
                            className={cn(
                                "flex-1 h-8 px-0 rounded-md transition-all text-muted-foreground hover:text-foreground",
                                activeTab === tab.id && "bg-background text-foreground shadow-sm"
                            )}
                            onClick={() => handleTabClick(tab.id)}
                        >
                            <tab.icon className="h-4 w-4" />
                        </Button>
                    ))}
                </div>
                <Button variant="ghost" size="icon" onClick={onToggle} className="h-8 w-8">
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4">
                {/* People Tab */}
                {activeTab === 'people' && (
                    <div className="space-y-4">
                        {/* Search + Filter */}
                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <input
                                    placeholder="Filter people..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full bg-muted/40 border border-transparent focus:border-border rounded-md pl-9 pr-3 py-2 text-sm outline-none transition-all"
                                />
                            </div>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="icon" className="h-9 w-9">
                                        <Filter className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => setPeopleFilter('all')}>
                                        All ({presenceUsers.length})
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setPeopleFilter('same_room')}>
                                        Same Room
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setPeopleFilter('my_team')}>
                                        My Team
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>

                        {/* User List */}
                        <div className="space-y-3">
                            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                                {peopleFilter === 'all' ? 'Online' : peopleFilter === 'same_room' ? `In ${currentRoom}` : 'My Team'} ({filteredUsers.length})
                            </h3>
                            {filteredUsers.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4">
                                    No users found
                                </p>
                            ) : (
                                filteredUsers.map(user => (
                                    <AvatarContextMenu
                                        key={user.id}
                                        user={{
                                            id: user.id,
                                            name: user.name,
                                            avatar: user.avatar,
                                            status: user.status,
                                            currentRoom: user.currentRoom
                                        }}
                                        isCurrentUser={user.id === currentUserId}
                                    >
                                        <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors group cursor-pointer">
                                            <div className="relative">
                                                <Avatar className="h-9 w-9 border border-border">
                                                    <AvatarImage src={user.avatar} />
                                                    <AvatarFallback>{user.name[0]}</AvatarFallback>
                                                </Avatar>
                                                <span className={cn(
                                                    "absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-background",
                                                    user.status === 'online' ? "bg-emerald-500" :
                                                        user.status === 'busy' ? "bg-red-500" :
                                                            user.status === 'away' ? "bg-amber-500" : "bg-slate-500"
                                                )} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium leading-none truncate">
                                                    {user.name}
                                                    {user.id === currentUserId && (
                                                        <span className="ml-1 text-xs text-muted-foreground">(you)</span>
                                                    )}
                                                </p>
                                                <p className="text-xs text-muted-foreground mt-1 truncate">
                                                    {user.currentRoom || 'Moving...'}
                                                </p>
                                            </div>
                                        </div>
                                    </AvatarContextMenu>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {/* Tasks Tab - Placeholder */}
                {activeTab === 'tasks' && (
                    <div className="flex flex-col items-center justify-center h-64 text-center space-y-4">
                        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                            <ListTodo className="h-8 w-8 text-primary" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold">Tasks View</p>
                            <p className="text-xs text-muted-foreground mt-1">
                                Coming in Phase 4
                            </p>
                        </div>
                        <div className="px-4 py-2 bg-muted/50 rounded-full">
                            <span className="text-sm font-medium">5 tasks assigned to you</span>
                        </div>
                    </div>
                )}

                {/* Activity Tab */}
                {activeTab === 'activity' && (
                    <div className="space-y-4">
                        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                            Recent Activity
                        </h3>
                        {activityEvents.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                <p className="text-sm">No recent activity</p>
                                <p className="text-xs mt-1">Events will appear as people move around</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {activityEvents.map(event => (
                                    <div key={event.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/30">
                                        <Avatar className="h-7 w-7">
                                            <AvatarImage src={event.userAvatar} />
                                            <AvatarFallback className="text-xs">
                                                {event.userName[0]}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm leading-tight">
                                                {formatActivityMessage(event)}
                                            </p>
                                            <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                                                <Clock className="w-3 h-3" />
                                                {new Date(event.timestamp).toLocaleTimeString([], {
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* AI Tab - Embed JOBI */}
                {activeTab === 'ai' && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                                AI Assistant
                            </h3>
                        </div>
                        <div className="flex flex-col items-center justify-center py-6 text-center space-y-4">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center">
                                <Bot className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold">Ask JOBI</p>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Your AI assistant for office insights
                                </p>
                            </div>
                            <Button
                                onClick={openJoBI}
                                className="gap-2"
                            >
                                <Bot className="w-4 h-4" />
                                Open Chat
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* JOBI Drawer */}
            <JobiDrawer open={jobiOpen} onOpenChange={setJobiOpen} />
        </div>
    )
}
