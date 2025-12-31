'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface DriveFile {
    id: string
    name: string
    mimeType: string
    modifiedTime: Date
    webViewLink: string
    iconLink?: string
}

interface DriveWidgetProps {
    className?: string
}

// Get file icon based on MIME type
const getFileIcon = (mimeType: string): string => {
    if (mimeType.includes('document') || mimeType.includes('word')) return '📄'
    if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return '📊'
    if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) return '📽️'
    if (mimeType.includes('image')) return '🖼️'
    if (mimeType.includes('pdf')) return '📕'
    if (mimeType.includes('folder')) return '📁'
    if (mimeType.includes('video')) return '🎬'
    if (mimeType.includes('audio')) return '🎵'
    return '📎'
}

// Mock files for demo
const mockFiles: DriveFile[] = [
    {
        id: '1',
        name: 'Q1 Product Roadmap',
        mimeType: 'application/vnd.google-apps.document',
        modifiedTime: new Date(Date.now() - 1000 * 60 * 30),
        webViewLink: 'https://docs.google.com/',
    },
    {
        id: '2',
        name: 'Sprint Planning.xlsx',
        mimeType: 'application/vnd.google-apps.spreadsheet',
        modifiedTime: new Date(Date.now() - 1000 * 60 * 60 * 2),
        webViewLink: 'https://sheets.google.com/',
    },
    {
        id: '3',
        name: 'Team Presentation',
        mimeType: 'application/vnd.google-apps.presentation',
        modifiedTime: new Date(Date.now() - 1000 * 60 * 60 * 24),
        webViewLink: 'https://slides.google.com/',
    },
    {
        id: '4',
        name: 'Design Assets',
        mimeType: 'application/vnd.google-apps.folder',
        modifiedTime: new Date(Date.now() - 1000 * 60 * 60 * 48),
        webViewLink: 'https://drive.google.com/',
    },
    {
        id: '5',
        name: 'User Research.pdf',
        mimeType: 'application/pdf',
        modifiedTime: new Date(Date.now() - 1000 * 60 * 60 * 72),
        webViewLink: 'https://drive.google.com/',
    },
]

export function DriveWidget({ className }: DriveWidgetProps) {
    const [files, setFiles] = useState<DriveFile[]>([])
    const [isConnected, setIsConnected] = useState(false)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const timer = setTimeout(() => {
            setFiles(mockFiles)
            setIsConnected(true)
            setIsLoading(false)
        }, 500)

        return () => clearTimeout(timer)
    }, [])

    const formatModifiedTime = (date: Date) => {
        const now = new Date()
        const diff = now.getTime() - date.getTime()
        const hours = Math.floor(diff / (1000 * 60 * 60))
        const days = Math.floor(diff / (1000 * 60 * 60 * 24))

        if (hours < 1) return 'Just now'
        if (hours < 24) return `${hours}h ago`
        if (days === 1) return 'Yesterday'
        if (days < 7) return `${days} days ago`
        return date.toLocaleDateString()
    }

    if (isLoading) {
        return (
            <Card className={className}>
                <CardContent className="flex items-center justify-center h-48">
                    <span className="animate-spin text-2xl">⏳</span>
                </CardContent>
            </Card>
        )
    }

    if (!isConnected) {
        return (
            <Card className={className}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <span>📁</span> Drive
                    </CardTitle>
                    <CardDescription>Connect your Google Drive</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700">
                        🔗 Connect Google Drive
                    </Button>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className={className}>
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <span>📁</span> Recent Files
                    </CardTitle>
                    <Button variant="ghost" size="sm" asChild>
                        <a href="https://drive.google.com" target="_blank" rel="noopener noreferrer">
                            ↗️
                        </a>
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="space-y-2">
                {files.map((file) => (
                    <a
                        key={file.id}
                        href={file.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                        <span className="text-xl">{getFileIcon(file.mimeType)}</span>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                {file.name}
                            </p>
                            <p className="text-xs text-slate-500">
                                {formatModifiedTime(file.modifiedTime)}
                            </p>
                        </div>
                    </a>
                ))}

                {files.length === 0 && (
                    <div className="text-center py-4 text-slate-500 text-sm">
                        No recent files
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
