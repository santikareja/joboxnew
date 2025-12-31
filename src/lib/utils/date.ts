import {
    format,
    formatDistance,
    formatDistanceToNow,
    isToday,
    isYesterday,
    isFuture,
    isPast,
    differenceInDays,
    differenceInHours,
    differenceInMinutes,
} from 'date-fns'
import { id } from 'date-fns/locale'

/**
 * Format date as relative: "Today", "Yesterday", "2 hari lalu"
 */
export function formatRelativeDate(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date

    if (isToday(d)) return 'Today'
    if (isYesterday(d)) return 'Yesterday'

    return formatDistanceToNow(d, { addSuffix: true, locale: id })
}

/**
 * Format task due date with urgency context
 */
export function formatTaskDueDate(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date
    const now = new Date()

    if (isToday(d)) return 'Due today'
    if (isYesterday(d)) return 'Overdue (yesterday)'

    const daysDiff = differenceInDays(d, now)

    if (isPast(d)) {
        return `Overdue ${formatDistance(d, now, { locale: id })}`
    }

    if (daysDiff === 1) return 'Due tomorrow'
    if (daysDiff <= 7) return `Due in ${daysDiff} days`

    return `Due ${format(d, 'd MMM', { locale: id })}`
}

/**
 * Format timestamp for messages: "10:30" or "31 Des, 10:30"
 */
export function formatTimestamp(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date

    if (isToday(d)) {
        return format(d, 'HH:mm')
    }

    if (isYesterday(d)) {
        return `Yesterday, ${format(d, 'HH:mm')}`
    }

    return format(d, 'd MMM, HH:mm', { locale: id })
}

/**
 * Format full date: "31 Desember 2025, 10:30"
 */
export function formatFullDateTime(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date
    return format(d, 'PPp', { locale: id })
}

/**
 * Format presence "last seen": "5 menit lalu", "Online"
 */
export function formatLastSeen(date: Date | string | null): string {
    if (!date) return 'Never'

    const d = typeof date === 'string' ? new Date(date) : date
    const now = new Date()
    const minutesDiff = differenceInMinutes(now, d)

    if (minutesDiff < 1) return 'Just now'
    if (minutesDiff < 5) return 'Active now'

    return formatDistanceToNow(d, { addSuffix: true, locale: id })
}

/**
 * Format date range: "1 Jan - 7 Jan 2025"
 */
export function formatDateRange(start: Date | string, end: Date | string): string {
    const s = typeof start === 'string' ? new Date(start) : start
    const e = typeof end === 'string' ? new Date(end) : end

    const sameYear = s.getFullYear() === e.getFullYear()
    const sameMonth = sameYear && s.getMonth() === e.getMonth()

    if (sameMonth) {
        return `${format(s, 'd')} - ${format(e, 'd MMM yyyy', { locale: id })}`
    }

    if (sameYear) {
        return `${format(s, 'd MMM', { locale: id })} - ${format(e, 'd MMM yyyy', { locale: id })}`
    }

    return `${format(s, 'd MMM yyyy', { locale: id })} - ${format(e, 'd MMM yyyy', { locale: id })}`
}

/**
 * Format time duration: "1h 30m"
 */
export function formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hours > 0) {
        return `${hours}h ${minutes}m`
    }
    if (minutes > 0) {
        return `${minutes}m ${secs}s`
    }
    return `${secs}s`
}
