'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, File, Image, FileText, Loader2, CheckCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

interface FileUploadProps {
    onUpload: (files: File[]) => Promise<void> | void
    accept?: Record<string, string[]>
    maxFiles?: number
    maxSize?: number // in bytes
    className?: string
    disabled?: boolean
}

interface UploadedFile {
    file: File
    preview?: string
    status: 'pending' | 'uploading' | 'success' | 'error'
    error?: string
}

const defaultAccept = {
    'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
    'application/pdf': ['.pdf'],
    'text/*': ['.txt', '.md', '.csv'],
    'application/json': ['.json'],
}

export function FileUpload({
    onUpload,
    accept = defaultAccept,
    maxFiles = 5,
    maxSize = 10 * 1024 * 1024, // 10MB
    className,
    disabled = false,
}: FileUploadProps) {
    const [files, setFiles] = useState<UploadedFile[]>([])
    const [isUploading, setIsUploading] = useState(false)

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const newFiles: UploadedFile[] = acceptedFiles.map(file => ({
            file,
            preview: file.type.startsWith('image/')
                ? URL.createObjectURL(file)
                : undefined,
            status: 'pending' as const
        }))

        setFiles(prev => [...prev, ...newFiles].slice(0, maxFiles))
    }, [maxFiles])

    const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
        onDrop,
        accept,
        maxFiles,
        maxSize,
        disabled: disabled || isUploading,
    })

    const removeFile = (index: number) => {
        setFiles(prev => {
            const newFiles = [...prev]
            const removed = newFiles.splice(index, 1)[0]
            if (removed.preview) {
                URL.revokeObjectURL(removed.preview)
            }
            return newFiles
        })
    }

    const uploadFiles = async () => {
        if (files.length === 0 || isUploading) return

        setIsUploading(true)

        // Mark all as uploading
        setFiles(prev => prev.map(f => ({ ...f, status: 'uploading' as const })))

        try {
            await onUpload(files.map(f => f.file))
            setFiles(prev => prev.map(f => ({ ...f, status: 'success' as const })))

            // Clear after success
            setTimeout(() => {
                setFiles([])
            }, 2000)
        } catch (error: any) {
            setFiles(prev => prev.map(f => ({
                ...f,
                status: 'error' as const,
                error: error.message
            })))
        } finally {
            setIsUploading(false)
        }
    }

    const getFileIcon = (file: File) => {
        if (file.type.startsWith('image/')) return <Image className="w-4 h-4" />
        if (file.type === 'application/pdf') return <FileText className="w-4 h-4" />
        return <File className="w-4 h-4" />
    }

    const formatFileSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    }

    return (
        <div className={cn('space-y-4', className)}>
            {/* Dropzone */}
            <div
                {...getRootProps()}
                className={cn(
                    'relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all',
                    'hover:border-primary/50 hover:bg-primary/5',
                    isDragActive && 'border-primary bg-primary/10',
                    isDragReject && 'border-red-500 bg-red-500/10',
                    (disabled || isUploading) && 'opacity-50 cursor-not-allowed'
                )}
            >
                <input {...getInputProps()} />

                <div className="flex flex-col items-center gap-2">
                    <div className={cn(
                        'p-3 rounded-full bg-muted',
                        isDragActive && 'bg-primary/20'
                    )}>
                        <Upload className={cn(
                            'w-6 h-6 text-muted-foreground',
                            isDragActive && 'text-primary'
                        )} />
                    </div>

                    <div>
                        <p className="text-sm font-medium">
                            {isDragActive
                                ? 'Drop files here...'
                                : 'Drag & drop files or click to browse'}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                            Max {maxFiles} files, up to {formatFileSize(maxSize)} each
                        </p>
                    </div>
                </div>
            </div>

            {/* File List */}
            {files.length > 0 && (
                <div className="space-y-2">
                    {files.map((uploadedFile, index) => (
                        <div
                            key={index}
                            className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg"
                        >
                            {/* Preview */}
                            {uploadedFile.preview ? (
                                <img
                                    src={uploadedFile.preview}
                                    alt={uploadedFile.file.name}
                                    className="w-10 h-10 object-cover rounded"
                                />
                            ) : (
                                <div className="w-10 h-10 flex items-center justify-center bg-muted rounded">
                                    {getFileIcon(uploadedFile.file)}
                                </div>
                            )}

                            {/* File info */}
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">
                                    {uploadedFile.file.name}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {formatFileSize(uploadedFile.file.size)}
                                </p>
                            </div>

                            {/* Status / Actions */}
                            {uploadedFile.status === 'uploading' && (
                                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                            )}
                            {uploadedFile.status === 'success' && (
                                <CheckCircle className="w-4 h-4 text-green-500" />
                            )}
                            {uploadedFile.status === 'pending' && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => removeFile(index)}
                                >
                                    <X className="w-4 h-4" />
                                </Button>
                            )}
                        </div>
                    ))}

                    {/* Upload Button */}
                    {files.some(f => f.status === 'pending') && (
                        <Button
                            onClick={uploadFiles}
                            disabled={isUploading}
                            className="w-full"
                        >
                            {isUploading ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Uploading...
                                </>
                            ) : (
                                <>
                                    <Upload className="w-4 h-4 mr-2" />
                                    Upload {files.filter(f => f.status === 'pending').length} file(s)
                                </>
                            )}
                        </Button>
                    )}
                </div>
            )}
        </div>
    )
}
