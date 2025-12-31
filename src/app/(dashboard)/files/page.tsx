'use client'

import { useState, useMemo } from 'react'
import {
    FolderOpen,
    File,
    FileText,
    FileImage,
    FileVideo,
    Upload,
    Search,
    Grid3X3,
    List,
    MoreVertical,
    Download,
    Trash2,
    Share2,
    Star
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

// Mock files data
const mockFiles = [
    {
        id: '1',
        name: 'Q4 Financial Report.pdf',
        type: 'pdf',
        size: 2450000,
        modified: new Date(2024, 11, 28),
        starred: true,
        folder: null
    },
    {
        id: '2',
        name: 'Product Roadmap 2025.xlsx',
        type: 'spreadsheet',
        size: 1280000,
        modified: new Date(2024, 11, 30),
        starred: false,
        folder: null
    },
    {
        id: '3',
        name: 'Brand Guidelines.png',
        type: 'image',
        size: 5120000,
        modified: new Date(2024, 11, 25),
        starred: true,
        folder: null
    },
    {
        id: '4',
        name: 'Team Intro Video.mp4',
        type: 'video',
        size: 156000000,
        modified: new Date(2024, 11, 20),
        starred: false,
        folder: null
    },
    {
        id: '5',
        name: 'Meeting Notes.docx',
        type: 'document',
        size: 45000,
        modified: new Date(2024, 11, 31),
        starred: false,
        folder: null
    },
    {
        id: '6',
        name: 'Design Assets',
        type: 'folder',
        size: 0,
        modified: new Date(2024, 11, 15),
        starred: false,
        folder: null,
        itemCount: 24
    },
    {
        id: '7',
        name: 'Marketing Materials',
        type: 'folder',
        size: 0,
        modified: new Date(2024, 11, 22),
        starred: true,
        folder: null,
        itemCount: 12
    }
]

function getFileIcon(type: string) {
    switch (type) {
        case 'folder':
            return FolderOpen
        case 'pdf':
        case 'document':
            return FileText
        case 'image':
            return FileImage
        case 'video':
            return FileVideo
        default:
            return File
    }
}

function formatFileSize(bytes: number) {
    if (bytes === 0) return '--'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

function formatDate(date: Date) {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))

    if (days === 0) return 'Today'
    if (days === 1) return 'Yesterday'
    if (days < 7) return `${days} days ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function FilesPage() {
    const [searchQuery, setSearchQuery] = useState('')
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
    const [filter, setFilter] = useState<'all' | 'starred' | 'recent'>('all')

    const filteredFiles = useMemo(() => {
        let files = [...mockFiles]

        // Apply search
        if (searchQuery) {
            const query = searchQuery.toLowerCase()
            files = files.filter(f => f.name.toLowerCase().includes(query))
        }

        // Apply filter
        if (filter === 'starred') {
            files = files.filter(f => f.starred)
        }

        // Sort: folders first, then by modified date
        files.sort((a, b) => {
            if (a.type === 'folder' && b.type !== 'folder') return -1
            if (a.type !== 'folder' && b.type === 'folder') return 1
            return b.modified.getTime() - a.modified.getTime()
        })

        return files
    }, [searchQuery, filter])

    const handleFileAction = (action: string, fileName: string) => {
        toast.info(`${action}: ${fileName}`)
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Files</h1>
                    <p className="text-muted-foreground">
                        Manage your team documents and assets
                    </p>
                </div>
                <Button>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload
                </Button>
            </div>

            {/* Toolbar */}
            <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        placeholder="Search files..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9"
                    />
                </div>

                <div className="flex items-center gap-2 border rounded-lg p-1">
                    <Button
                        variant={filter === 'all' ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => setFilter('all')}
                    >
                        All
                    </Button>
                    <Button
                        variant={filter === 'starred' ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => setFilter('starred')}
                    >
                        <Star className="w-3 h-3 mr-1" />
                        Starred
                    </Button>
                </div>

                <div className="flex items-center border rounded-lg">
                    <Button
                        variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setViewMode('grid')}
                    >
                        <Grid3X3 className="w-4 h-4" />
                    </Button>
                    <Button
                        variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setViewMode('list')}
                    >
                        <List className="w-4 h-4" />
                    </Button>
                </div>
            </div>

            {/* Files */}
            {viewMode === 'grid' ? (
                <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {filteredFiles.map(file => {
                        const Icon = getFileIcon(file.type)
                        return (
                            <Card
                                key={file.id}
                                className="group cursor-pointer hover:border-primary/50 transition-colors"
                            >
                                <CardContent className="p-4">
                                    <div className="flex items-start justify-between mb-3">
                                        <div className={cn(
                                            "w-10 h-10 rounded-lg flex items-center justify-center",
                                            file.type === 'folder'
                                                ? "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400"
                                                : "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                                        )}>
                                            <Icon className="w-5 h-5" />
                                        </div>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                                >
                                                    <MoreVertical className="w-4 h-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => handleFileAction('Download', file.name)}>
                                                    <Download className="w-4 h-4 mr-2" />
                                                    Download
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleFileAction('Share', file.name)}>
                                                    <Share2 className="w-4 h-4 mr-2" />
                                                    Share
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    onClick={() => handleFileAction('Delete', file.name)}
                                                    className="text-destructive"
                                                >
                                                    <Trash2 className="w-4 h-4 mr-2" />
                                                    Delete
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                    <h4 className="font-medium text-sm truncate" title={file.name}>
                                        {file.name}
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {file.type === 'folder'
                                            ? `${(file as any).itemCount} items`
                                            : formatFileSize(file.size)
                                        }
                                    </p>
                                    {file.starred && (
                                        <Star className="w-3 h-3 text-amber-500 fill-amber-500 absolute top-2 right-2" />
                                    )}
                                </CardContent>
                            </Card>
                        )
                    })}
                </div>
            ) : (
                <Card>
                    <CardContent className="p-0">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b text-left text-sm text-muted-foreground">
                                    <th className="p-3 font-medium">Name</th>
                                    <th className="p-3 font-medium hidden md:table-cell">Modified</th>
                                    <th className="p-3 font-medium hidden md:table-cell">Size</th>
                                    <th className="p-3 font-medium w-10"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredFiles.map(file => {
                                    const Icon = getFileIcon(file.type)
                                    return (
                                        <tr
                                            key={file.id}
                                            className="border-b last:border-b-0 hover:bg-muted/50 transition-colors cursor-pointer"
                                        >
                                            <td className="p-3">
                                                <div className="flex items-center gap-3">
                                                    <div className={cn(
                                                        "w-8 h-8 rounded flex items-center justify-center shrink-0",
                                                        file.type === 'folder'
                                                            ? "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400"
                                                            : "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                                                    )}>
                                                        <Icon className="w-4 h-4" />
                                                    </div>
                                                    <span className="font-medium text-sm truncate">{file.name}</span>
                                                    {file.starred && (
                                                        <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
                                                    )}
                                                </div>
                                            </td>
                                            <td className="p-3 text-sm text-muted-foreground hidden md:table-cell">
                                                {formatDate(file.modified)}
                                            </td>
                                            <td className="p-3 text-sm text-muted-foreground hidden md:table-cell">
                                                {file.type === 'folder'
                                                    ? `${(file as any).itemCount} items`
                                                    : formatFileSize(file.size)
                                                }
                                            </td>
                                            <td className="p-3">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                                            <MoreVertical className="w-4 h-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => handleFileAction('Download', file.name)}>
                                                            <Download className="w-4 h-4 mr-2" />
                                                            Download
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleFileAction('Share', file.name)}>
                                                            <Share2 className="w-4 h-4 mr-2" />
                                                            Share
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            onClick={() => handleFileAction('Delete', file.name)}
                                                            className="text-destructive"
                                                        >
                                                            <Trash2 className="w-4 h-4 mr-2" />
                                                            Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
            )}

            {filteredFiles.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                    <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <h3 className="font-medium">No files found</h3>
                    <p className="text-sm">Try adjusting your search or filter</p>
                </div>
            )}
        </div>
    )
}
