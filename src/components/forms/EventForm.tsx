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
import { cn } from '@/lib/utils'
import { Loader2, Calendar, Clock, MapPin, Users, Video } from 'lucide-react'
import { toast } from 'sonner'

const eventSchema = z.object({
    title: z.string().min(1, 'Event title is required').max(100, 'Title too long'),
    description: z.string().max(500, 'Description too long').optional(),
    start_date: z.string().min(1, 'Start date is required'),
    start_time: z.string().min(1, 'Start time is required'),
    end_date: z.string().optional(),
    end_time: z.string().optional(),
    location: z.string().max(200).optional(),
    type: z.enum(['meeting', 'workshop', 'event', 'reminder']),
    is_virtual: z.boolean(),
    attendees: z.string().optional(),
})

export type EventFormData = z.infer<typeof eventSchema>

interface EventFormProps {
    onSubmit: (data: EventFormData) => Promise<void>
    defaultValues?: Partial<EventFormData>
    isEditing?: boolean
}

export function EventForm({ onSubmit, defaultValues, isEditing = false }: EventFormProps) {
    const form = useForm<EventFormData>({
        resolver: zodResolver(eventSchema),
        defaultValues: {
            title: '',
            description: '',
            type: 'meeting',
            is_virtual: false,
            start_date: '',
            start_time: '',
            ...defaultValues,
        },
    })

    const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = form

    const type = watch('type')
    const isVirtual = watch('is_virtual')

    const handleFormSubmit = async (data: EventFormData) => {
        try {
            await onSubmit(data)
            toast.success(isEditing ? 'Event updated!' : 'Event created!', {
                description: data.title,
            })
        } catch (error) {
            toast.error('Failed to save event', {
                description: error instanceof Error ? error.message : 'Unknown error',
            })
        }
    }

    return (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
            {/* Title */}
            <div className="space-y-2">
                <Label htmlFor="title">Event Title *</Label>
                <Input
                    id="title"
                    placeholder="Team standup, Project review..."
                    {...register('title')}
                    className={cn(errors.title && 'border-destructive')}
                />
                {errors.title && (
                    <p className="text-xs text-destructive">{errors.title.message}</p>
                )}
            </div>

            {/* Description */}
            <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    placeholder="What's this event about?"
                    rows={2}
                    {...register('description')}
                />
            </div>

            {/* Date & Time Row */}
            <div className="grid gap-4 sm:grid-cols-2">
                {/* Start Date */}
                <div className="space-y-2">
                    <Label htmlFor="start_date" className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        Start Date *
                    </Label>
                    <Input
                        id="start_date"
                        type="date"
                        {...register('start_date')}
                        className={cn(errors.start_date && 'border-destructive')}
                    />
                    {errors.start_date && (
                        <p className="text-xs text-destructive">{errors.start_date.message}</p>
                    )}
                </div>

                {/* Start Time */}
                <div className="space-y-2">
                    <Label htmlFor="start_time" className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        Start Time *
                    </Label>
                    <Input
                        id="start_time"
                        type="time"
                        {...register('start_time')}
                        className={cn(errors.start_time && 'border-destructive')}
                    />
                    {errors.start_time && (
                        <p className="text-xs text-destructive">{errors.start_time.message}</p>
                    )}
                </div>
            </div>

            {/* End Date & Time Row */}
            <div className="grid gap-4 sm:grid-cols-2">
                {/* End Date */}
                <div className="space-y-2">
                    <Label htmlFor="end_date">End Date</Label>
                    <Input
                        id="end_date"
                        type="date"
                        {...register('end_date')}
                    />
                </div>

                {/* End Time */}
                <div className="space-y-2">
                    <Label htmlFor="end_time">End Time</Label>
                    <Input
                        id="end_time"
                        type="time"
                        {...register('end_time')}
                    />
                </div>
            </div>

            {/* Event Type */}
            <div className="space-y-2">
                <Label>Event Type</Label>
                <Select
                    value={type}
                    onValueChange={(value) => setValue('type', value as EventFormData['type'])}
                >
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="meeting">📅 Meeting</SelectItem>
                        <SelectItem value="workshop">🎓 Workshop</SelectItem>
                        <SelectItem value="event">🎉 Event</SelectItem>
                        <SelectItem value="reminder">⏰ Reminder</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Location */}
            <div className="space-y-2">
                <Label htmlFor="location" className="flex items-center gap-2">
                    {isVirtual ? <Video className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
                    Location
                </Label>
                <div className="flex gap-2">
                    <Input
                        id="location"
                        placeholder={isVirtual ? "Meeting link or room name" : "Office, Meeting Room A..."}
                        {...register('location')}
                        className="flex-1"
                    />
                    <Button
                        type="button"
                        variant={isVirtual ? "secondary" : "outline"}
                        size="icon"
                        onClick={() => setValue('is_virtual', !isVirtual)}
                        title={isVirtual ? "Virtual meeting" : "Physical location"}
                    >
                        <Video className={cn("w-4 h-4", isVirtual && "text-primary")} />
                    </Button>
                </div>
            </div>

            {/* Attendees */}
            <div className="space-y-2">
                <Label htmlFor="attendees" className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Attendees
                </Label>
                <Input
                    id="attendees"
                    placeholder="Search and add attendees..."
                    {...register('attendees')}
                />
                <p className="text-xs text-muted-foreground">
                    Type to search team members
                </p>
            </div>

            {/* Submit */}
            <div className="flex justify-end gap-2 pt-4">
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    {isSubmitting
                        ? 'Saving...'
                        : isEditing
                            ? 'Update Event'
                            : 'Create Event'
                    }
                </Button>
            </div>
        </form>
    )
}
