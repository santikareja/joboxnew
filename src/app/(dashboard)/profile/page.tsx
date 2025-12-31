'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { LogOut, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface UserData {
    id: string
    email: string
    full_name: string
    avatar_url: string
    created_at: string
}

export default function ProfilePage() {
    const router = useRouter()
    const [user, setUser] = useState<UserData | null>(null)
    const [loading, setLoading] = useState(true)
    const [loggingOut, setLoggingOut] = useState(false)

    useEffect(() => {
        const fetchUser = async () => {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()

            if (user) {
                setUser({
                    id: user.id,
                    email: user.email || '',
                    full_name: user.user_metadata?.full_name || '',
                    avatar_url: user.user_metadata?.avatar_url || '',
                    created_at: user.created_at || '',
                })
            }
            setLoading(false)
        }

        fetchUser()
    }, [])

    const handleLogout = async () => {
        setLoggingOut(true)
        try {
            const res = await fetch('/api/auth/logout', { method: 'POST' })

            if (!res.ok) {
                throw new Error('Failed to sign out')
            }

            toast.success('Signed out successfully')
            router.push('/login')
            router.refresh()
        } catch (error) {
            toast.error('Failed to sign out')
            setLoggingOut(false)
        }
    }

    const userInitials = user?.full_name
        ?.split(' ')
        .map((n: string) => n[0])
        .join('')
        .toUpperCase() || 'U'

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Profile</h1>
                <p className="text-slate-600 dark:text-slate-400">
                    Manage your account settings
                </p>
            </div>

            {/* Profile card */}
            <Card className="border-slate-200 dark:border-slate-800">
                <CardHeader>
                    <div className="flex items-center gap-6">
                        <Avatar className="w-20 h-20">
                            <AvatarImage src={user?.avatar_url} />
                            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-2xl">
                                {userInitials}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <CardTitle className="text-2xl">{user?.full_name || 'User'}</CardTitle>
                            <CardDescription className="text-base">{user?.email}</CardDescription>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="px-2 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                                    🟢 Online
                                </span>
                                <span className="text-xs text-slate-500">
                                    Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'Unknown'}
                                </span>
                            </div>
                        </div>
                    </div>
                </CardHeader>
            </Card>

            {/* Account info */}
            <Card className="border-slate-200 dark:border-slate-800">
                <CardHeader>
                    <CardTitle>Account Information</CardTitle>
                    <CardDescription>Your account details from Google</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm font-medium text-slate-500">Full Name</label>
                            <p className="text-slate-900 dark:text-white">{user?.full_name || 'Not set'}</p>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-slate-500">Email</label>
                            <p className="text-slate-900 dark:text-white">{user?.email}</p>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-slate-500">Provider</label>
                            <p className="text-slate-900 dark:text-white flex items-center gap-2">
                                <span>🔗</span> Google
                            </p>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-slate-500">User ID</label>
                            <p className="text-slate-900 dark:text-white font-mono text-sm">{user?.id?.slice(0, 8)}...</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Status settings */}
            <Card className="border-slate-200 dark:border-slate-800">
                <CardHeader>
                    <CardTitle>Status</CardTitle>
                    <CardDescription>Set your availability in the virtual office</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-3">
                        {[
                            { status: 'online', label: 'Online', emoji: '🟢', active: true },
                            { status: 'away', label: 'Away', emoji: '🟡', active: false },
                            { status: 'busy', label: 'Busy', emoji: '🔴', active: false },
                            { status: 'offline', label: 'Offline', emoji: '⚫', active: false },
                        ].map((option) => (
                            <Button
                                key={option.status}
                                variant={option.active ? 'default' : 'outline'}
                                className={option.active ? 'bg-gradient-to-r from-blue-500 to-indigo-600' : ''}
                            >
                                {option.emoji} {option.label}
                            </Button>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Sign Out */}
            <Card className="border-slate-200 dark:border-slate-800">
                <CardHeader>
                    <CardTitle>Session</CardTitle>
                    <CardDescription>Manage your current session</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button
                        variant="outline"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="gap-2"
                    >
                        {loggingOut ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <LogOut className="w-4 h-4" />
                        )}
                        {loggingOut ? 'Signing out...' : 'Sign Out'}
                    </Button>
                </CardContent>
            </Card>

            {/* Danger zone */}
            <Card className="border-red-200 dark:border-red-900/50">
                <CardHeader>
                    <CardTitle className="text-red-600 dark:text-red-400">Danger Zone</CardTitle>
                    <CardDescription>Irreversible account actions</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button variant="outline" className="border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20">
                        🗑️ Delete Account
                    </Button>
                </CardContent>
            </Card>
        </div>
    )
}
