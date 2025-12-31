'use client'

import { OfficeCanvas } from '@/components/office'

export default function OfficePage() {
    return (
        <div className="h-[calc(100vh-8rem)] flex flex-col">
            <div className="mb-4">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Virtual Office</h1>
                <p className="text-slate-600 dark:text-slate-400">
                    Your spatial workspace - drag your avatar to move around
                </p>
            </div>

            {/* Office canvas */}
            <div className="flex-1 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg">
                <OfficeCanvas />
            </div>
        </div>
    )
}
