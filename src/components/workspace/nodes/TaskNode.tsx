'use client'

import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'

interface TaskNodeData {
    title: string
    description?: string
    status: 'todo' | 'in-progress' | 'done'
    priority: 'low' | 'medium' | 'high'
}

const statusColors = {
    'todo': 'border-slate-300 bg-slate-50',
    'in-progress': 'border-blue-300 bg-blue-50',
    'done': 'border-emerald-300 bg-emerald-50',
}

const priorityBadges = {
    low: { label: 'Low', color: 'bg-slate-200 text-slate-700' },
    medium: { label: 'Medium', color: 'bg-amber-200 text-amber-800' },
    high: { label: 'High', color: 'bg-red-200 text-red-800' },
}

export const TaskNode = memo(function TaskNode({ data, selected }: NodeProps) {
    const nodeData = data as unknown as TaskNodeData
    const { title, description, status, priority } = nodeData
    const priorityBadge = priorityBadges[priority]

    return (
        <div
            className={`
        min-w-[200px] rounded-lg border-2 shadow-md transition-all
        ${statusColors[status]}
        ${selected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}
      `}
        >
            <Handle
                type="target"
                position={Position.Left}
                className="w-3 h-3 bg-slate-400 border-2 border-white"
            />

            <div className="p-3 space-y-2">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-slate-900 text-sm leading-tight">{title}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${priorityBadge.color}`}>
                        {priorityBadge.label}
                    </span>
                </div>

                {/* Description */}
                {description && (
                    <p className="text-xs text-slate-600 line-clamp-2">{description}</p>
                )}

                {/* Status */}
                <div className="flex items-center gap-2 pt-1">
                    <span className={`
            w-2 h-2 rounded-full
            ${status === 'todo' ? 'bg-slate-400' : ''}
            ${status === 'in-progress' ? 'bg-blue-500' : ''}
            ${status === 'done' ? 'bg-emerald-500' : ''}
          `} />
                    <span className="text-xs text-slate-500 capitalize">{status.replace('-', ' ')}</span>
                </div>
            </div>

            <Handle
                type="source"
                position={Position.Right}
                className="w-3 h-3 bg-slate-400 border-2 border-white"
            />
        </div>
    )
})
