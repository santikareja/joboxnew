'use client'

import { create } from 'zustand'

export interface ActivityEvent {
    id: string
    type: 'join' | 'leave' | 'move' | 'status_change'
    userId: string
    userName: string
    userAvatar?: string
    details: string
    timestamp: Date
}

interface ActivityState {
    events: ActivityEvent[]
    addEvent: (event: Omit<ActivityEvent, 'id' | 'timestamp'>) => void
    clearEvents: () => void
}

const MAX_EVENTS = 10

export const useActivityStore = create<ActivityState>((set) => ({
    events: [],

    addEvent: (eventData) => {
        const event: ActivityEvent = {
            ...eventData,
            id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
            timestamp: new Date(),
        }

        set((state) => ({
            events: [event, ...state.events].slice(0, MAX_EVENTS),
        }))
    },

    clearEvents: () => set({ events: [] }),
}))

// Helper to format activity message
export function formatActivityMessage(event: ActivityEvent): string {
    switch (event.type) {
        case 'join':
            return `${event.userName} joined the office`
        case 'leave':
            return `${event.userName} left the office`
        case 'move':
            return `${event.userName} moved to ${event.details}`
        case 'status_change':
            return `${event.userName} is now ${event.details}`
        default:
            return event.details
    }
}
