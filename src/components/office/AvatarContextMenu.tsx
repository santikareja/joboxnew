'use client'

import { useState } from 'react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
    User,
    MessageSquare,
    ListTodo,
    Calendar,
    ExternalLink
} from 'lucide-react'
import { toast } from 'sonner'

interface AvatarContextMenuProps {
    children: React.ReactNode
    user: {
        id: string
        name: string
        avatar?: string
        status: string
        currentRoom?: string
    }
    isCurrentUser?: boolean
}

export function AvatarContextMenu({
    children,
    user,
    isCurrentUser = false
}: AvatarContextMenuProps) {
    const [open, setOpen] = useState(false)

    const handleViewProfile = () => {
        if (isCurrentUser) {
            window.location.href = '/profile'
        } else {
            // For now, show a toast - in future, this would open profile modal or navigate
            toast.info(`Viewing ${user.name}'s profile`, {
                description: 'Profile view coming soon',
            })
        }
        setOpen(false)
    }

    const handleSendMessage = () => {
        toast.info('DM coming in Phase 3', {
            description: 'Direct messaging will be available soon!',
            icon: <MessageSquare className="w-4 h-4" />,
        })
        setOpen(false)
    }

    const handleAssignTask = () => {
        toast.info('Task assignment coming in Phase 4', {
            description: 'You\'ll be able to assign tasks directly from here.',
            icon: <ListTodo className="w-4 h-4" />,
        })
        setOpen(false)
    }

    const handleScheduleMeeting = () => {
        toast.info('Calendar coming in Phase 5', {
            description: 'Google Calendar integration is on the roadmap!',
            icon: <Calendar className="w-4 h-4" />,
        })
        setOpen(false)
    }

    return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger asChild>
                {children}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
                {/* User info header */}
                <div className="px-2 py-2 border-b border-border mb-1">
                    <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                            <AvatarImage src={user.avatar} />
                            <AvatarFallback>{user.name[0]}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{user.name}</p>
                            <p className="text-xs text-muted-foreground truncate">
                                {user.currentRoom || 'In the office'}
                            </p>
                        </div>
                    </div>
                </div>

                <DropdownMenuItem onClick={handleViewProfile}>
                    <User className="mr-2 h-4 w-4" />
                    View Profile
                    {!isCurrentUser && <ExternalLink className="ml-auto h-3 w-3 opacity-50" />}
                </DropdownMenuItem>

                {!isCurrentUser && (
                    <>
                        <DropdownMenuItem onClick={handleSendMessage}>
                            <MessageSquare className="mr-2 h-4 w-4" />
                            Send Message
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        <DropdownMenuItem onClick={handleAssignTask}>
                            <ListTodo className="mr-2 h-4 w-4" />
                            Assign Task
                        </DropdownMenuItem>

                        <DropdownMenuItem onClick={handleScheduleMeeting}>
                            <Calendar className="mr-2 h-4 w-4" />
                            Schedule Meeting
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
