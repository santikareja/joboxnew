'use client'

import React, { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '@/lib/utils'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { User, MessageSquare, CheckSquare, Calendar } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { toast } from 'sonner'

interface UserNodeData {
    name: string
    avatar?: string
    status: 'online' | 'away' | 'busy' | 'offline'
    isCurrentUser: boolean
    userId?: string
    currentRoom?: string
}

export const UserNode = memo(function UserNode({ data, selected }: NodeProps) {
    const nodeData = data as unknown as UserNodeData
    const { name, avatar, status, isCurrentUser, userId, currentRoom } = nodeData

    const getStatusColor = (s: string) => {
        switch (s) {
            case 'online': return 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
            case 'busy': return 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'
            case 'away': return 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]'
            default: return 'bg-slate-400'
        }
    }

    const handleViewProfile = () => {
        if (isCurrentUser) {
            window.location.href = '/profile'
        } else {
            toast.info(`Viewing ${name}'s profile`, {
                description: 'Profile view coming soon',
            })
        }
    }

    const handleDirectMessage = () => {
        toast.info('DM coming in Phase 3', {
            description: 'Direct messaging will be available soon!',
            icon: <MessageSquare className="w-4 h-4" />,
        })
    }

    const handleAssignTask = () => {
        toast.info('Task assignment coming in Phase 4', {
            description: "You'll be able to assign tasks directly from here.",
            icon: <CheckSquare className="w-4 h-4" />,
        })
    }

    const handleScheduleMeeting = () => {
        toast.info('Calendar coming in Phase 5', {
            description: 'Google Calendar integration is on the roadmap!',
            icon: <Calendar className="w-4 h-4" />,
        })
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <div role="button" className="relative group outline-none">
                    {/* Selection Ring */}
                    <div className={cn(
                        "absolute -inset-1 rounded-full border-2 border-primary/50 opacity-0 transition-opacity pointer-events-none",
                        selected && "opacity-100"
                    )} />

                    <div className={cn(
                        "relative flex items-center justify-center w-12 h-12 rounded-full border-2 border-white dark:border-slate-800 bg-white dark:bg-slate-800 shadow-md transition-transform hover:scale-110",
                        isCurrentUser ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"
                    )}>
                        <Avatar className="h-10 w-10 pointer-events-none">
                            <AvatarImage src={avatar} alt={name} />
                            <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                                {name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>

                        {/* Status Dot */}
                        <span className={cn(
                            "absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-800",
                            getStatusColor(status)
                        )} />
                    </div>

                    {/* Name Label */}
                    <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-white/90 dark:bg-slate-800/90 shadow-sm border border-slate-200 dark:border-slate-700 whitespace-nowrap z-10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                        <span className="text-[10px] font-medium text-slate-700 dark:text-slate-300">
                            {name} {isCurrentUser && '(You)'}
                        </span>
                    </div>
                </div>
            </DropdownMenuTrigger>

            <DropdownMenuContent className="w-48" align="center">
                <DropdownMenuLabel className="flex flex-col">
                    <span>{name}</span>
                    {currentRoom && (
                        <span className="text-xs font-normal text-muted-foreground">
                            {currentRoom}
                        </span>
                    )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="cursor-pointer" onClick={handleViewProfile}>
                    <User className="mr-2 h-4 w-4" />
                    View Profile
                </DropdownMenuItem>
                {!isCurrentUser && (
                    <>
                        <DropdownMenuItem className="cursor-pointer" onClick={handleDirectMessage}>
                            <MessageSquare className="mr-2 h-4 w-4" />
                            Direct Message
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer" onClick={handleAssignTask}>
                            <CheckSquare className="mr-2 h-4 w-4" />
                            Assign Task
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer" onClick={handleScheduleMeeting}>
                            <Calendar className="mr-2 h-4 w-4" />
                            Schedule Meeting
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>

            {/* Handles for future connections */}
            <Handle type="source" position={Position.Bottom} className="opacity-0" />
            <Handle type="target" position={Position.Top} className="opacity-0" />
        </DropdownMenu>
    )
})
