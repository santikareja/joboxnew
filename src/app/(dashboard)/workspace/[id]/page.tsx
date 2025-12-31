'use client'

import { use } from 'react'
import { WorkspaceCanvas } from '@/components/workspace'

export default function WorkspaceDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params)

    return (
        <div className="h-[calc(100vh-8rem)] flex flex-col">
            <div className="mb-4 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Workspace</h1>
                    <p className="text-slate-600 dark:text-slate-400">
                        Visual board for tasks and collaboration
                    </p>
                </div>
            </div>

            {/* Workspace canvas */}
            <div className="flex-1 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg">
                <WorkspaceCanvas workspaceId={id} />
            </div>
        </div>
    )
}
