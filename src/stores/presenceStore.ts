import { create } from 'zustand'
import { createClient } from '@/lib/supabase/client'
import type { RealtimeChannel } from '@supabase/supabase-js'

export interface PresenceUser {
    id: string
    name: string
    avatar?: string
    status: 'online' | 'away' | 'busy' | 'offline'
    position: { x: number; y: number }
    currentRoom?: string
    lastSeen: string
}

interface PresenceState {
    // State
    users: Map<string, PresenceUser>
    currentUserId: string | null
    channel: RealtimeChannel | null
    isConnected: boolean

    // Actions
    initialize: (userId: string, userName: string, avatar?: string) => Promise<void>
    updatePosition: (x: number, y: number) => void
    updateStatus: (status: PresenceUser['status']) => void
    disconnect: () => void

    // Getters
    getOnlineUsers: () => PresenceUser[]
    getCurrentUser: () => PresenceUser | null
}

export const usePresenceStore = create<PresenceState>((set, get) => ({
    users: new Map(),
    currentUserId: null,
    channel: null,
    isConnected: false,

    initialize: async (userId: string, userName: string, avatar?: string) => {
        const supabase = createClient()

        // Create presence channel for the organization
        // In production, this would include organization ID
        const channel = supabase.channel('office-presence', {
            config: {
                presence: {
                    key: userId,
                },
            },
        })

        // Handle presence sync
        channel
            .on('presence', { event: 'sync' }, () => {
                const state = channel.presenceState<PresenceUser>()
                const newUsers = new Map<string, PresenceUser>()

                Object.entries(state).forEach(([key, presences]) => {
                    if (presences.length > 0) {
                        const presence = presences[0] as PresenceUser
                        newUsers.set(key, presence)
                    }
                })

                set({ users: newUsers })
            })
            .on('presence', { event: 'join' }, ({ key, newPresences }) => {
                const users = new Map(get().users)
                if (newPresences.length > 0) {
                    users.set(key, newPresences[0] as unknown as PresenceUser)
                }
                set({ users })
            })
            .on('presence', { event: 'leave' }, ({ key }) => {
                const users = new Map(get().users)
                users.delete(key)
                set({ users })
            })

        // Subscribe and track presence
        await channel.subscribe(async (status) => {
            if (status === 'SUBSCRIBED') {
                const presenceData: PresenceUser = {
                    id: userId,
                    name: userName,
                    avatar,
                    status: 'online',
                    position: { x: 80, y: 230 }, // Default position in lobby
                    lastSeen: new Date().toISOString(),
                }

                await channel.track(presenceData)

                set({
                    channel,
                    currentUserId: userId,
                    isConnected: true,
                })
            }
        })
    },

    updatePosition: (x: number, y: number) => {
        const { channel, currentUserId, users } = get()
        if (!channel || !currentUserId) return

        const currentUser = users.get(currentUserId)
        if (!currentUser) return

        const updatedUser: PresenceUser = {
            ...currentUser,
            position: { x, y },
            lastSeen: new Date().toISOString(),
        }

        channel.track(updatedUser)
    },

    updateStatus: (status: PresenceUser['status']) => {
        const { channel, currentUserId, users } = get()
        if (!channel || !currentUserId) return

        const currentUser = users.get(currentUserId)
        if (!currentUser) return

        const updatedUser: PresenceUser = {
            ...currentUser,
            status,
            lastSeen: new Date().toISOString(),
        }

        channel.track(updatedUser)
    },

    disconnect: () => {
        const { channel } = get()
        if (channel) {
            channel.unsubscribe()
        }
        set({
            channel: null,
            currentUserId: null,
            isConnected: false,
            users: new Map(),
        })
    },

    getOnlineUsers: () => {
        return Array.from(get().users.values())
    },

    getCurrentUser: () => {
        const { users, currentUserId } = get()
        if (!currentUserId) return null
        return users.get(currentUserId) || null
    },
}))
