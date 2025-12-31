'use client'

import { useState, useEffect, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
    Hash,
    Plus,
    MessageSquare,
    ChevronDown,
    Lock,
    Users
} from 'lucide-react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

interface Channel {
    id: string
    name: string
    description?: string
    type: 'general' | 'team' | 'project'
    is_private: boolean
    created_at: string
}

interface DM {
    id: string
    user: {
        id: string
        name: string
        avatar?: string
    }
}

interface ChannelListProps {
    channels: Channel[]
    dms: DM[]
    selectedChannelId?: string
    selectedDmId?: string
    onSelectChannel: (channelId: string) => void
    onSelectDm: (dmId: string) => void
    onChannelCreated?: (channel: Channel) => void
}

export function ChannelList({
    channels,
    dms,
    selectedChannelId,
    selectedDmId,
    onSelectChannel,
    onSelectDm,
    onChannelCreated,
}: ChannelListProps) {
    const [isCreateOpen, setIsCreateOpen] = useState(false)
    const [newChannelName, setNewChannelName] = useState('')
    const [isCreating, setIsCreating] = useState(false)
    const [channelsExpanded, setChannelsExpanded] = useState(true)
    const [dmsExpanded, setDmsExpanded] = useState(true)

    const handleCreateChannel = async () => {
        if (!newChannelName.trim()) {
            toast.error('Channel name is required')
            return
        }

        setIsCreating(true)
        try {
            const res = await fetch('/api/channels', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newChannelName.trim() }),
            })

            const data = await res.json()

            if (!res.ok) {
                throw new Error(data.error || 'Failed to create channel')
            }

            toast.success(`#${data.channel.name} created!`)
            onChannelCreated?.(data.channel)
            setNewChannelName('')
            setIsCreateOpen(false)
        } catch (err: any) {
            console.error('Create channel error:', err)
            toast.error(err.message || 'Failed to create channel')
        } finally {
            setIsCreating(false)
        }
    }

    return (
        <div className="h-full flex flex-col bg-muted/30">
            {/* Header */}
            <div className="p-4 border-b">
                <h2 className="font-semibold text-lg">Messages</h2>
            </div>

            {/* Channels Section */}
            <div className="flex-1 overflow-y-auto">
                {/* Channels */}
                <div className="p-2">
                    <button
                        onClick={() => setChannelsExpanded(!channelsExpanded)}
                        className="flex items-center gap-1 px-2 py-1 w-full text-left text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <ChevronDown className={cn(
                            "w-4 h-4 transition-transform",
                            !channelsExpanded && "-rotate-90"
                        )} />
                        Channels
                    </button>

                    {channelsExpanded && (
                        <div className="mt-1 space-y-0.5">
                            {channels.map(channel => (
                                <button
                                    key={channel.id}
                                    onClick={() => onSelectChannel(channel.id)}
                                    className={cn(
                                        "flex items-center gap-2 w-full px-3 py-1.5 rounded-md text-sm transition-colors",
                                        selectedChannelId === channel.id
                                            ? "bg-primary/10 text-primary font-medium"
                                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                    )}
                                >
                                    {channel.is_private ? (
                                        <Lock className="w-4 h-4 shrink-0" />
                                    ) : (
                                        <Hash className="w-4 h-4 shrink-0" />
                                    )}
                                    <span className="truncate">{channel.name}</span>
                                </button>
                            ))}

                            {/* Create Channel */}
                            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                                <DialogTrigger asChild>
                                    <button className="flex items-center gap-2 w-full px-3 py-1.5 rounded-md text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
                                        <Plus className="w-4 h-4" />
                                        <span>Add Channel</span>
                                    </button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Create Channel</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4 pt-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="channel-name">Channel Name</Label>
                                            <Input
                                                id="channel-name"
                                                placeholder="e.g. design-team"
                                                value={newChannelName}
                                                onChange={(e) => setNewChannelName(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') handleCreateChannel()
                                                }}
                                            />
                                        </div>
                                        <Button
                                            onClick={handleCreateChannel}
                                            disabled={isCreating}
                                            className="w-full"
                                        >
                                            {isCreating ? 'Creating...' : 'Create Channel'}
                                        </Button>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        </div>
                    )}
                </div>

                {/* DMs Section */}
                <div className="p-2 border-t">
                    <button
                        onClick={() => setDmsExpanded(!dmsExpanded)}
                        className="flex items-center gap-1 px-2 py-1 w-full text-left text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <ChevronDown className={cn(
                            "w-4 h-4 transition-transform",
                            !dmsExpanded && "-rotate-90"
                        )} />
                        Direct Messages
                    </button>

                    {dmsExpanded && (
                        <div className="mt-1 space-y-0.5">
                            {dms.length === 0 ? (
                                <p className="px-3 py-2 text-xs text-muted-foreground">
                                    No conversations yet
                                </p>
                            ) : (
                                dms.map(dm => (
                                    <button
                                        key={dm.id}
                                        onClick={() => onSelectDm(dm.id)}
                                        className={cn(
                                            "flex items-center gap-2 w-full px-3 py-1.5 rounded-md text-sm transition-colors",
                                            selectedDmId === dm.id
                                                ? "bg-primary/10 text-primary font-medium"
                                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                        )}
                                    >
                                        <Avatar className="w-5 h-5">
                                            <AvatarImage src={dm.user.avatar} />
                                            <AvatarFallback className="text-[10px]">
                                                {dm.user.name[0]}
                                            </AvatarFallback>
                                        </Avatar>
                                        <span className="truncate">{dm.user.name}</span>
                                    </button>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
