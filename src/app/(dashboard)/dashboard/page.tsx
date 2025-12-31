import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const firstName = user?.user_metadata?.full_name?.split(' ')[0] || 'there'

    return (
        <div className="space-y-8">
            {/* Welcome section */}
            <div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                    Welcome back, {firstName}! 👋
                </h1>
                <p className="text-slate-600 dark:text-slate-400 mt-2">
                    Here&apos;s what&apos;s happening in your virtual office today.
                </p>
            </div>

            {/* Quick stats */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-blue-100">Team Online</CardDescription>
                        <CardTitle className="text-4xl">12</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-blue-100">👥 of 15 members</p>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-0">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-emerald-100">Active Meetings</CardDescription>
                        <CardTitle className="text-4xl">3</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-emerald-100">📅 in progress</p>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-violet-500 to-violet-600 text-white border-0">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-violet-100">Workspaces</CardDescription>
                        <CardTitle className="text-4xl">8</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-violet-100">📋 active boards</p>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-amber-500 to-amber-600 text-white border-0">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-amber-100">PTT Messages</CardDescription>
                        <CardTitle className="text-4xl">47</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-amber-100">🎙️ today</p>
                    </CardContent>
                </Card>
            </div>

            {/* Quick actions */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <Link href="/office">
                    <Card className="group hover:shadow-lg transition-all cursor-pointer border-slate-200 dark:border-slate-800">
                        <CardHeader>
                            <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                                <span className="text-2xl">🏢</span>
                            </div>
                            <CardTitle>Enter Office</CardTitle>
                            <CardDescription>
                                Join your virtual office and see who&apos;s online
                            </CardDescription>
                        </CardHeader>
                    </Card>
                </Link>

                <Link href="/workspace">
                    <Card className="group hover:shadow-lg transition-all cursor-pointer border-slate-200 dark:border-slate-800">
                        <CardHeader>
                            <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                                <span className="text-2xl">📋</span>
                            </div>
                            <CardTitle>Open Workspace</CardTitle>
                            <CardDescription>
                                Create or join a collaborative workspace
                            </CardDescription>
                        </CardHeader>
                    </Card>
                </Link>

                <Card className="group hover:shadow-lg transition-all cursor-pointer border-slate-200 dark:border-slate-800">
                    <CardHeader>
                        <div className="w-12 h-12 rounded-xl bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                            <span className="text-2xl">🎙️</span>
                        </div>
                        <CardTitle>Push to Talk</CardTitle>
                        <CardDescription>
                            Hold Space or click to send a voice message
                        </CardDescription>
                    </CardHeader>
                </Card>
            </div>

            {/* Recent activity */}
            <Card className="border-slate-200 dark:border-slate-800">
                <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                    <CardDescription>Latest updates from your team</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {[
                            { user: 'Alex', action: 'joined the Design Room', time: '2 min ago', emoji: '👋' },
                            { user: 'Sarah', action: 'sent a voice message', time: '5 min ago', emoji: '🎙️' },
                            { user: 'Mike', action: 'updated the project board', time: '12 min ago', emoji: '📋' },
                            { user: 'Emma', action: 'started a meeting', time: '20 min ago', emoji: '📅' },
                        ].map((activity, i) => (
                            <div key={i} className="flex items-center gap-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                                <span className="text-2xl">{activity.emoji}</span>
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                                        <span className="text-blue-600 dark:text-blue-400">{activity.user}</span> {activity.action}
                                    </p>
                                    <p className="text-xs text-slate-500">{activity.time}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
