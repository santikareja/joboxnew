'use client'

import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '@/lib/utils'

interface RoomNodeData {
    label: string
    emoji: string
    color: string
    width?: number
    height?: number
}

export const RoomNode = memo(function RoomNode({ data }: NodeProps) {
    const nodeData = data as unknown as RoomNodeData
    const { label, emoji, color, width = 180, height = 120 } = nodeData

    // Generate 4 "seats" (2x2 grid)
    const seats = [
        { x: '25%', y: '30%' },
        { x: '75%', y: '30%' },
        { x: '25%', y: '70%' },
        { x: '75%', y: '70%' },
    ]

    return (
        <div
            className="rounded-3xl border-2 border-dashed transition-all hover:shadow-lg relative group"
            style={{
                width,
                height,
                borderColor: color,
                backgroundColor: `${color}08`, // Very subtle tint
            }}
        >
            {/* Room label tag */}
            <div
                className="absolute -top-3 left-4 px-3 py-1 rounded-full text-xs font-bold text-white shadow-md flex items-center gap-1.5 z-10"
                style={{ backgroundColor: color }}
            >
                <span>{emoji}</span>
                <span>{label}</span>
            </div>

            {/* Visual "Seats" */}
            {seats.map((seat, i) => (
                <div
                    key={i}
                    className="absolute w-12 h-12 rounded-full border-2 border-dashed flex items-center justify-center transition-colors"
                    style={{
                        left: seat.x,
                        top: seat.y,
                        transform: 'translate(-50%, -50%)',
                        borderColor: `${color}40`, // 25% opacity
                    }}
                >
                    <div
                        className="w-2 h-2 rounded-full opacity-20"
                        style={{ backgroundColor: color }}
                    />
                </div>
            ))}

            {/* Hover effect backdrop */}
            <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                style={{
                    boxShadow: `inset 0 0 20px ${color}20`
                }}
            />

            <Handle type="source" position={Position.Right} className="opacity-0" />
            <Handle type="target" position={Position.Left} className="opacity-0" />
        </div>
    )
})
