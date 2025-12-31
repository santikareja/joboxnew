'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { Loader2, Hash, Lock } from 'lucide-react'
import { toast } from 'sonner'

const channelSchema = z.object({
    name: z
        .string()
        .min(1, 'Channel name is required')
        .max(50, 'Name too long')
        .regex(/^[a-z0-9-]+$/, 'Only lowercase letters, numbers, and hyphens allowed'),
    description: z.string().max(200, 'Description too long').optional(),
    type: z.enum(['general', 'team', 'project']),
    is_private: z.boolean(),
})

export type ChannelFormData = z.infer<typeof channelSchema>

interface ChannelFormProps {
    onSubmit: (data: ChannelFormData) => Promise<void>
    defaultValues?: Partial<ChannelFormData>
    isEditing?: boolean
}

export function ChannelForm({ onSubmit, defaultValues, isEditing = false }: ChannelFormProps) {
    const form = useForm<ChannelFormData>({
        resolver: zodResolver(channelSchema),
        defaultValues: {
            name: '',
            description: '',
            type: 'team',
            is_private: false,
            ...defaultValues,
        },
    })

    const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = form

    const type = watch('type')
    const isPrivate = watch('is_private')

    const handleFormSubmit = async (data: ChannelFormData) => {
        try {
            await onSubmit(data)
            toast.success(isEditing ? 'Channel updated!' : 'Channel created!', {
                description: `#${data.name}`,
            })
        } catch (error) {
            toast.error('Failed to save channel', {
                description: error instanceof Error ? error.message : 'Unknown error',
            })
        }
    }

    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
            {/* Name */}
            <div className="space-y-2">
                <Label htmlFor="name">Channel Name *</Label>
                <div className="relative">
                    <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        id="name"
                        placeholder="e.g. design-team"
                        {...register('name')}
                        className={cn("pl-9", errors.name && 'border-destructive')}
                    />
                </div>
                {errors.name && (
                    <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
                <p className="text-xs text-muted-foreground">
                    Lowercase letters, numbers, and hyphens only
                </p>
            </div>

            {/* Description */}
            <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    placeholder="What's this channel about?"
                    rows={2}
                    {...register('description')}
                />
                {errors.description && (
                    <p className="text-xs text-destructive">{errors.description.message}</p>
                )}
            </div>

            {/* Type */}
            <div className="space-y-2">
                <Label>Channel Type</Label>
                <Select
                    value={type}
                    onValueChange={(value) => setValue('type', value as ChannelFormData['type'])}
                >
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="general">🌍 General - For everyone</SelectItem>
                        <SelectItem value="team">👥 Team - For a specific team</SelectItem>
                        <SelectItem value="project">📁 Project - For a project</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Private Toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                    <Lock className={cn("w-4 h-4", isPrivate ? "text-amber-500" : "text-muted-foreground")} />
                    <div>
                        <Label htmlFor="is_private" className="cursor-pointer">Private Channel</Label>
                        <p className="text-xs text-muted-foreground">
                            Only invited members can see and join
                        </p>
                    </div>
                </div>
                <Switch
                    id="is_private"
                    checked={isPrivate}
                    onCheckedChange={(checked) => setValue('is_private', checked)}
                />
            </div>

            {/* Submit */}
            <div className="flex justify-end gap-2 pt-4">
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    {isSubmitting
                        ? 'Saving...'
                        : isEditing
                            ? 'Update Channel'
                            : 'Create Channel'
                    }
                </Button>
            </div>
        </form>
    )
}
