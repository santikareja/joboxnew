'use client'

import { useCallback, useState } from 'react'
import {
    ReactFlow,
    Controls,
    MiniMap,
    Background,
    useNodesState,
    useEdgesState,
    addEdge,
    BackgroundVariant,
    Panel,
    type Node,
    type Edge,
    type Connection,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { TaskNode } from './nodes/TaskNode'
import { NoteNode } from './nodes/NoteNode'
import { Button } from '@/components/ui/button'

// Custom node types
const nodeTypes = {
    task: TaskNode,
    note: NoteNode,
}

// Default workspace nodes
const initialNodes: Node[] = [
    {
        id: 'welcome',
        type: 'note',
        position: { x: 50, y: 50 },
        data: {
            content: '👋 Welcome to your workspace!\n\nAdd tasks and notes to organize your work.',
            color: '#fef3c7',
        },
    },
    {
        id: 'task-1',
        type: 'task',
        position: { x: 300, y: 50 },
        data: {
            title: 'Example Task',
            description: 'This is a sample task',
            status: 'todo',
            priority: 'medium',
        },
    },
]

const initialEdges: Edge[] = []

interface WorkspaceCanvasProps {
    workspaceId?: string
    className?: string
}

export function WorkspaceCanvas({ workspaceId, className }: WorkspaceCanvasProps) {
    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)
    const [nodeIdCounter, setNodeIdCounter] = useState(2)

    const onConnect = useCallback(
        (params: Connection) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
        [setEdges]
    )

    const addTask = () => {
        const newNode: Node = {
            id: `task-${nodeIdCounter}`,
            type: 'task',
            position: { x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 },
            data: {
                title: 'New Task',
                description: 'Click to edit',
                status: 'todo',
                priority: 'medium',
            },
        }
        setNodes((nds) => [...nds, newNode])
        setNodeIdCounter((c) => c + 1)
    }

    const addNote = () => {
        const newNode: Node = {
            id: `note-${nodeIdCounter}`,
            type: 'note',
            position: { x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 },
            data: {
                content: 'New note...',
                color: '#e0e7ff',
            },
        }
        setNodes((nds) => [...nds, newNode])
        setNodeIdCounter((c) => c + 1)
    }

    return (
        <div className={`h-full w-full ${className}`}>
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                nodeTypes={nodeTypes}
                fitView
                minZoom={0.3}
                maxZoom={2}
                proOptions={{ hideAttribution: true }}
                className="bg-white dark:bg-slate-900"
            >
                <Controls className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700" />
                <MiniMap
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    nodeColor={(node) => {
                        if (node.type === 'task') return '#3b82f6'
                        if (node.type === 'note') return '#f59e0b'
                        return '#94a3b8'
                    }}
                />
                <Background
                    variant={BackgroundVariant.Dots}
                    gap={16}
                    size={1}
                    color="#94a3b8"
                    className="opacity-20"
                />

                {/* Toolbar */}
                <Panel position="top-left" className="m-2 flex gap-2">
                    <Button onClick={addTask} size="sm" className="bg-blue-500 hover:bg-blue-600 shadow-md">
                        ➕ Add Task
                    </Button>
                    <Button onClick={addNote} size="sm" variant="outline" className="bg-white dark:bg-slate-800 shadow-md">
                        📝 Add Note
                    </Button>
                </Panel>

                {/* Workspace info */}
                <Panel position="top-right" className="m-2">
                    <div className="px-4 py-2 rounded-lg bg-white dark:bg-slate-800 shadow-lg border border-slate-200 dark:border-slate-700">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {nodes.length} items
                        </span>
                    </div>
                </Panel>
            </ReactFlow>
        </div>
    )
}
