'use client'

import { useState, useMemo } from 'react'
import {
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    Plus,
    Clock,
    Users,
    Video,
    MapPin
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

// Mock events data
const mockEvents = [
    {
        id: '1',
        title: 'Team Standup',
        start: new Date(2024, 11, 31, 9, 0),
        end: new Date(2024, 11, 31, 9, 30),
        type: 'meeting',
        attendees: ['John', 'Sarah', 'Mike'],
        location: 'Virtual Office - Meeting Room A'
    },
    {
        id: '2',
        title: 'Project Review',
        start: new Date(2024, 11, 31, 14, 0),
        end: new Date(2024, 11, 31, 15, 0),
        type: 'meeting',
        attendees: ['John', 'CEO'],
        location: 'Zoom'
    },
    {
        id: '3',
        title: 'Design Sprint Planning',
        start: new Date(2025, 0, 2, 10, 0),
        end: new Date(2025, 0, 2, 12, 0),
        type: 'workshop',
        attendees: ['Design Team'],
        location: 'Meeting Room B'
    }
]

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December']

function getDaysInMonth(year: number, month: number) {
    return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
    return new Date(year, month, 1).getDay()
}

export default function CalendarPage() {
    const [currentDate, setCurrentDate] = useState(new Date())
    const [selectedDate, setSelectedDate] = useState<Date | null>(new Date())

    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()

    const daysInMonth = getDaysInMonth(year, month)
    const firstDay = getFirstDayOfMonth(year, month)

    const calendarDays = useMemo(() => {
        const days: (number | null)[] = []
        // Add empty slots for days before the first day
        for (let i = 0; i < firstDay; i++) {
            days.push(null)
        }
        // Add days of the month
        for (let i = 1; i <= daysInMonth; i++) {
            days.push(i)
        }
        return days
    }, [daysInMonth, firstDay])

    const goToPrevMonth = () => {
        setCurrentDate(new Date(year, month - 1, 1))
    }

    const goToNextMonth = () => {
        setCurrentDate(new Date(year, month + 1, 1))
    }

    const goToToday = () => {
        setCurrentDate(new Date())
        setSelectedDate(new Date())
    }

    const isToday = (day: number) => {
        const today = new Date()
        return day === today.getDate() &&
            month === today.getMonth() &&
            year === today.getFullYear()
    }

    const isSelected = (day: number) => {
        if (!selectedDate) return false
        return day === selectedDate.getDate() &&
            month === selectedDate.getMonth() &&
            year === selectedDate.getFullYear()
    }

    const getEventsForDay = (day: number) => {
        return mockEvents.filter(event => {
            const eventDate = event.start
            return eventDate.getDate() === day &&
                eventDate.getMonth() === month &&
                eventDate.getFullYear() === year
        })
    }

    const selectedDateEvents = selectedDate
        ? getEventsForDay(selectedDate.getDate())
        : []

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Calendar</h1>
                    <p className="text-muted-foreground">
                        Manage your schedule and meetings
                    </p>
                </div>
                <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    New Event
                </Button>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Calendar Grid */}
                <Card className="lg:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <div className="flex items-center gap-4">
                            <CardTitle className="text-xl">
                                {MONTHS[month]} {year}
                            </CardTitle>
                            <Button variant="outline" size="sm" onClick={goToToday}>
                                Today
                            </Button>
                        </div>
                        <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={goToPrevMonth}>
                                <ChevronLeft className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={goToNextMonth}>
                                <ChevronRight className="w-4 h-4" />
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {/* Day headers */}
                        <div className="grid grid-cols-7 gap-1 mb-2">
                            {DAYS.map(day => (
                                <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
                                    {day}
                                </div>
                            ))}
                        </div>

                        {/* Calendar grid */}
                        <div className="grid grid-cols-7 gap-1">
                            {calendarDays.map((day, index) => {
                                const dayEvents = day ? getEventsForDay(day) : []
                                return (
                                    <button
                                        key={index}
                                        disabled={!day}
                                        onClick={() => day && setSelectedDate(new Date(year, month, day))}
                                        className={cn(
                                            "aspect-square p-1 rounded-lg text-sm relative transition-colors",
                                            !day && "invisible",
                                            day && "hover:bg-muted",
                                            isToday(day!) && "bg-primary/10 text-primary font-semibold",
                                            isSelected(day!) && "bg-primary text-primary-foreground hover:bg-primary",
                                        )}
                                    >
                                        <span className="absolute top-1 left-1/2 -translate-x-1/2">
                                            {day}
                                        </span>
                                        {dayEvents.length > 0 && (
                                            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                                                {dayEvents.slice(0, 3).map((_, i) => (
                                                    <span
                                                        key={i}
                                                        className={cn(
                                                            "w-1 h-1 rounded-full",
                                                            isSelected(day!) ? "bg-primary-foreground" : "bg-primary"
                                                        )}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </button>
                                )
                            })}
                        </div>
                    </CardContent>
                </Card>

                {/* Events for selected day */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                            <CalendarIcon className="w-4 h-4" />
                            {selectedDate?.toLocaleDateString('en-US', {
                                weekday: 'long',
                                month: 'short',
                                day: 'numeric'
                            })}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {selectedDateEvents.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <CalendarIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                <p className="text-sm">No events scheduled</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {selectedDateEvents.map(event => (
                                    <div
                                        key={event.id}
                                        className="p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer"
                                    >
                                        <h4 className="font-medium text-sm">{event.title}</h4>
                                        <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                                            <div className="flex items-center gap-2">
                                                <Clock className="w-3 h-3" />
                                                {formatTime(event.start)} - {formatTime(event.end)}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Users className="w-3 h-3" />
                                                {event.attendees.join(', ')}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {event.location.includes('Zoom') || event.location.includes('Virtual') ? (
                                                    <Video className="w-3 h-3" />
                                                ) : (
                                                    <MapPin className="w-3 h-3" />
                                                )}
                                                {event.location}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
