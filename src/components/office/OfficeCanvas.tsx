'use client'

import { useCallback, useEffect, useState, useMemo, useRef } from 'react'
import {
    ReactFlow,
    Controls,
    MiniMap,
    Background,
    useNodesState,
    useEdgesState,
    BackgroundVariant,
    Panel,
    type Node,
    type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { RoomNode } from './RoomNode'
import { UserNode } from './UserNode'
import { OfficeRightPanel } from './OfficeRightPanel'
import { PresenceSummaryChip } from './PresenceSummaryChip'
import { createClient } from '@/lib/supabase/client'
import { usePresenceStore, type PresenceUser } from '@/stores/presenceStore'
import { useActivityStore } from '@/stores/activityStore'
import type { User } from '@supabase/supabase-js'

// Custom node types
const nodeTypes = {
    room: RoomNode,
    user: UserNode,
}

// Default office layout - Expanded and Spaced out
const initialRooms: Node[] = [
    {
        id: 'lobby',
        type: 'room',
        position: { x: 50, y: 250 },
        data: { label: 'Lobby', emoji: '🚪', color: '#3b82f6', width: 260, height: 200 },
        draggable: false,
    },
    {
        id: 'meeting-1',
        type: 'room',
        position: { x: 400, y: 50 },
        data: { label: 'Meeting Room', emoji: '💼', color: '#10b981', width: 240, height: 180 },
        draggable: false,
    },
    {
        id: 'focus-zone',
        type: 'room',
        position: { x: 400, y: 400 },
        data: { label: 'Focus Zone', emoji: '🎯', color: '#8b5cf6', width: 240, height: 180 },
        draggable: false,
    },
    {
        id: 'lounge',
        type: 'room',
        position: { x: 750, y: 200 },
        data: { label: 'Lounge', emoji: '☕', color: '#f59e0b', width: 220, height: 160 },
        draggable: false,
    },
]

interface OfficeCanvasProps {
    className?: string
}

export function OfficeCanvas({ className }: OfficeCanvasProps) {
    const [nodes, setNodes, onNodesChange] = useNodesState(initialRooms)
    const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
    const [user, setUser] = useState<User | null>(null)
    const [currentRoom, setCurrentRoom] = useState('Lobby')
    const [presenceFilter, setPresenceFilter] = useState<'all' | 'online' | 'busy' | 'away'>('all')
    const [isRightPanelOpen, setIsRightPanelOpen] = useState(true)

    // Track initialization
    const initializedRef = useRef(false)
    const prevUserCountRef = useRef(0)

    // Use stable selectors for Zustand - avoid creating new arrays on each render
    const usersMap = usePresenceStore((state) => state.users)
    const currentUserId = usePresenceStore((state) => state.currentUserId)
    const initialize = usePresenceStore((state) => state.initialize)
    const updatePosition = usePresenceStore((state) => state.updatePosition)

    // Memoize the users array to prevent infinite loops
    const presenceUsers = useMemo(() => {
        return Array.from(usersMap.values())
    }, [usersMap])

    // Get current user from map
    const currentPresenceUser = useMemo(() => {
        return currentUserId ? usersMap.get(currentUserId) : null
    }, [usersMap, currentUserId])

    // Activity store
    const addActivity = useActivityStore((state) => state.addEvent)

    const supabase = useMemo(() => createClient(), [])

    const toggleRightPanel = useCallback(() => {
        setIsRightPanelOpen(prev => !prev)
    }, [])

    // Helper: Calculate room based on position
    const calculateRoom = useCallback((x: number, y: number) => {
        for (const node of initialRooms) {
            if (node.type !== 'room') continue

            const roomX = node.position.x
            const roomY = node.position.y
            const width = (node.data as any).width || 180
            const height = (node.data as any).height || 120

            if (x >= roomX && x <= roomX + width && y >= roomY && y <= roomY + height) {
                return (node.data as any).label
            }
        }
        return 'Corridor'
    }, [])

    // Get current user and initialize presence (only once)
    useEffect(() => {
        if (initializedRef.current) return

        const getUser = async () => {
            const { data: { user: authUser } } = await supabase.auth.getUser()
            if (!authUser) return

            setUser(authUser)
            initializedRef.current = true

            // Initialize presence
            await initialize(
                authUser.id,
                authUser.user_metadata?.full_name || 'Anonymous',
                authUser.user_metadata?.avatar_url
            )

            // Log join event
            addActivity({
                type: 'join',
                userId: authUser.id,
                userName: authUser.user_metadata?.full_name || 'Anonymous',
                userAvatar: authUser.user_metadata?.avatar_url,
                details: 'joined the office',
            })
        }
        getUser()
    }, [supabase, initialize, addActivity])

    // Build nodes from presence users - only when users actually change
    useEffect(() => {
        if (!user) return

        // Only update if user count changed to prevent infinite loops
        if (presenceUsers.length === prevUserCountRef.current) return
        prevUserCountRef.current = presenceUsers.length

        const userNodes: Node[] = presenceUsers.map(pUser => ({
            id: `user-${pUser.id}`,
            type: 'user',
            position: pUser.position,
            data: {
                name: pUser.name,
                avatar: pUser.avatar,
                status: pUser.status,
                isCurrentUser: pUser.id === user.id,
                userId: pUser.id,
                currentRoom: pUser.currentRoom,
            },
            draggable: pUser.id === user.id,
        }))

        setNodes([...initialRooms, ...userNodes])
    }, [user, presenceUsers, setNodes])

    // Handle user node drag stop
    const onNodeDragStop = useCallback((event: React.MouseEvent, node: Node) => {
        if (node.id.startsWith('user-') && node.data.isCurrentUser) {
            const newRoom = calculateRoom(node.position.x, node.position.y)

            // Update position in presence store
            updatePosition(node.position.x, node.position.y)

            // Log room change
            if (newRoom !== currentRoom) {
                setCurrentRoom(newRoom)
                addActivity({
                    type: 'move',
                    userId: currentUserId || '',
                    userName: currentPresenceUser?.name || 'You',
                    userAvatar: currentPresenceUser?.avatar,
                    details: newRoom,
                })
            }
        }
    }, [calculateRoom, currentRoom, updatePosition, addActivity, currentUserId, currentPresenceUser])

    // Handle presence filter
    const handleFilterClick = useCallback((filter: 'all' | 'online' | 'busy' | 'away') => {
        setPresenceFilter(filter)
    }, [])

    return (
        <div className={`relative h-full w-full flex overflow-hidden ${className}`}>
            {/* Main Content Area */}
            <div className="flex-1 flex flex-col relative h-full overflow-hidden">
                <div className="flex-1 relative min-h-0">
                    <ReactFlow
                        nodes={nodes}
                        edges={edges}
                        onNodesChange={onNodesChange}
                        onEdgesChange={onEdgesChange}
                        onNodeDragStop={onNodeDragStop}
                        nodeTypes={nodeTypes}
                        fitView
                        fitViewOptions={{ padding: 0.2 }}
                        minZoom={0.2}
                        maxZoom={3}
                        snapToGrid={true}
                        snapGrid={[20, 20]}
                        proOptions={{ hideAttribution: true }}
                        className="bg-slate-50 dark:bg-slate-950 transition-colors duration-300"
                    >
                        <Controls className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 m-4 shadow-sm" />
                        <MiniMap
                            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 m-4 shadow-sm rounded-lg overflow-hidden"
                            nodeColor={(node) => {
                                if (node.type === 'user') return '#3b82f6'
                                return (node.data as { color?: string })?.color || '#94a3b8'
                            }}
                        />
                        <Background
                            variant={BackgroundVariant.Dots}
                            gap={24}
                            size={1}
                            color="#94a3b8"
                            className="opacity-20"
                        />

                        {/* Top Left Presence Chip - Now using real data */}
                        <Panel position="top-left" className="m-6">
                            <PresenceSummaryChip onFilterClick={handleFilterClick} />
                        </Panel>
                    </ReactFlow>
                </div>
            </div>

            {/* Right Panel */}
            <OfficeRightPanel
                isOpen={isRightPanelOpen}
                onToggle={toggleRightPanel}
                currentRoom={currentRoom}
                className="z-20 shadow-xl border-l border-border/50"
            />
        </div>
    )
}
