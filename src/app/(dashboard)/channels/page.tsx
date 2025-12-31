'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ChannelList } from '@/components/communication/ChannelList'
import { MessageThread } from '@/components/communication/MessageThread'
import { MessageInput } from '@/components/communication/MessageInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search, Hash, Settings, Pin, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

interface Channel {
    id: string
    name: string
    description?: string
    type: 'general' | 'team' | 'project'
    is_private: boolean
    created_at: string
}

interface Message {
    id: string
    content: string
    message_type: 'text' | 'ptt' | 'system'
    pinned: boolean
    created_at: string
    edited_at?: string
    user: {
        id: string
        name: string
        avatar?: string
    }
    ptt_transcripts?: Array<{
        id: string
        audio_url: string
        transcript_text?: string
        duration_sec?: number
        transcription_status: string
    }>
}

export default function ChannelsPage() {
    const router = useRouter()
    const supabase = createClient()

    const [channels, setChannels] = useState<Channel[]>([])
    const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null)
    const [messages, setMessages] = useState<Message[]>([])
    const [currentUserId, setCurrentUserId] = useState<string | null>(null)
    const [isLoadingChannels, setIsLoadingChannels] = useState(true)
    const [isLoadingMessages, setIsLoadingMessages] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')

    // Get current user
    useEffect(() => {
        const getUser = async () => {
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                setCurrentUserId(user.id)
            }
        }
        getUser()
    }, [supabase])

    // Fetch channels
    useEffect(() => {
        const fetchChannels = async () => {
            try {
                const res = await fetch('/api/channels')
                if (!res.ok) throw new Error('Failed to fetch channels')

                const { channels: fetchedChannels } = await res.json()
                setChannels(fetchedChannels || [])

                // Auto-select first channel
                if (fetchedChannels?.length > 0 && !selectedChannelId) {
                    setSelectedChannelId(fetchedChannels[0].id)
                }
            } catch (err) {
                console.error(err)
                toast.error('Failed to load channels')
            } finally {
                setIsLoadingChannels(false)
            }
        }

        fetchChannels()
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    // Fetch messages when channel changes
    useEffect(() => {
        if (!selectedChannelId) return

        const fetchMessages = async () => {
            setIsLoadingMessages(true)
            try {
                const res = await fetch(`/api/channels/${selectedChannelId}/messages`)
                if (!res.ok) throw new Error('Failed to fetch messages')

                const { messages: fetchedMessages } = await res.json()
                setMessages(fetchedMessages || [])
            } catch (err) {
                console.error(err)
                toast.error('Failed to load messages')
            } finally {
                setIsLoadingMessages(false)
            }
        }

        fetchMessages()

        // Subscribe to real-time updates
        const channel = supabase
            .channel(`messages:${selectedChannelId}`)
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'messages',
                filter: `channel_id=eq.${selectedChannelId}`,
            }, (payload) => {
                // Add new message (fetch user details would be better)
                setMessages(prev => [...prev, payload.new as Message])
            })
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [selectedChannelId, supabase])

    const handleChannelSelect = (channelId: string) => {
        setSelectedChannelId(channelId)
        setMessages([])
    }

    const handleDmSelect = (dmId: string) => {
        // TODO: Navigate to DM view
        toast.info('DM view coming soon')
    }

    const handleChannelCreated = (channel: Channel) => {
        setChannels(prev => [...prev, channel])
        setSelectedChannelId(channel.id)
    }

    const handleMessageSent = (message: Message) => {
        setMessages(prev => [...prev, message])
    }

    const handleSearch = async () => {
        if (!searchQuery.trim()) return

        try {
            const params = new URLSearchParams({
                q: searchQuery.trim(),
                ...(selectedChannelId && { channel_id: selectedChannelId }),
            })

            const res = await fetch(`/api/messages/search?${params}`)
            if (!res.ok) throw new Error('Search failed')

            const { results } = await res.json()
            toast.info(`Found ${results.length} results`)
            // TODO: Display search results in a modal or sidebar
        } catch (err) {
            console.error(err)
            toast.error('Search failed')
        }
    }

    const selectedChannel = channels.find(c => c.id === selectedChannelId)

    return (
        <div className="h-[calc(100vh-10rem)] flex rounded-xl border overflow-hidden bg-background">
            {/* Channel List Sidebar */}
            <div className="w-64 border-r shrink-0">
                <ChannelList
                    channels={channels}
                    dms={[]} // TODO: Fetch DMs
                    selectedChannelId={selectedChannelId || undefined}
                    onSelectChannel={handleChannelSelect}
                    onSelectDm={handleDmSelect}
                    onChannelCreated={handleChannelCreated}
                />
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Channel Header */}
                {selectedChannel && (
                    <div className="h-14 px-4 flex items-center justify-between border-b shrink-0">
                        <div className="flex items-center gap-2">
                            <Hash className="w-5 h-5 text-muted-foreground" />
                            <h2 className="font-semibold">{selectedChannel.name}</h2>
                            {selectedChannel.description && (
                                <span className="text-sm text-muted-foreground hidden md:block">
                                    — {selectedChannel.description}
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-2">
                            {/* Search */}
                            <div className="relative hidden md:block">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                    className="w-48 h-8 pl-8 text-sm"
                                />
                            </div>

                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                <Pin className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                <Users className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                )}

                {/* Messages */}
                <MessageThread
                    messages={messages}
                    currentUserId={currentUserId || undefined}
                    channelName={selectedChannel?.name}
                    isLoading={isLoadingMessages}
                />

                {/* Input */}
                {selectedChannelId && (
                    <MessageInput
                        channelId={selectedChannelId}
                        onMessageSent={handleMessageSent}
                    />
                )}
            </div>
        </div>
    )
}
