'use client'

import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'

interface NoteNodeData {
    content: string
    color?: string
}

export const NoteNode = memo(function NoteNode({ data, selected }: NodeProps) {
    const nodeData = data as unknown as NoteNodeData
    const { content, color = '#fef3c7' } = nodeData

    return (
        <div
            className={`
        min-w-[180px] max-w-[250px] rounded-lg shadow-md transition-all
        ${selected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}
      `}
            style={{ backgroundColor: color }}
        >
            <Handle
                type="target"
                position={Position.Left}
                className="w-3 h-3 bg-slate-400 border-2 border-white"
            />

            <div className="p-3">
                <p className="text-sm text-slate-800 whitespace-pre-wrap">{content}</p>
            </div>

            <Handle
                type="source"
                position={Position.Right}
                className="w-3 h-3 bg-slate-400 border-2 border-white"
            />

            {/* Corner fold effect */}
            <div
                className="absolute top-0 right-0 w-4 h-4"
                style={{
                    background: `linear-gradient(135deg, transparent 50%, rgba(0,0,0,0.1) 50%)`,
                }}
            />
        </div>
    )
})
