import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function IntegrationsPage() {
    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Google Integration</h1>
                <p className="text-slate-600 dark:text-slate-400">
                    Connect your Google Workspace for Calendar and Drive access
                </p>
            </div>

            {/* Connection status */}
            <Card className="border-slate-200 dark:border-slate-800">
                <CardHeader>
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-xl bg-white shadow-md flex items-center justify-center">
                            <svg className="w-10 h-10" viewBox="0 0 24 24">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                            </svg>
                        </div>
                        <div className="flex-1">
                            <CardTitle>Google Workspace</CardTitle>
                            <CardDescription>Access Calendar and Drive from Joboxs</CardDescription>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 text-sm">
                            Not connected
                        </span>
                    </div>
                </CardHeader>
                <CardContent>
                    <Button className="w-full h-12 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700">
                        🔗 Connect Google Account
                    </Button>
                    <p className="text-center text-xs text-slate-500 mt-3">
                        We&apos;ll request access to your Calendar and Drive (read-only)
                    </p>
                </CardContent>
            </Card>

            {/* Features */}
            <div className="grid gap-4 md:grid-cols-2">
                <Card className="border-slate-200 dark:border-slate-800">
                    <CardHeader>
                        <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mb-2">
                            <span className="text-2xl">📅</span>
                        </div>
                        <CardTitle className="text-lg">Google Calendar</CardTitle>
                        <CardDescription>
                            View upcoming events and create meetings directly from Joboxs
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                            <li>✓ View upcoming events</li>
                            <li>✓ Create new events</li>
                            <li>✓ Quick meeting scheduler</li>
                        </ul>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 dark:border-slate-800">
                    <CardHeader>
                        <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-2">
                            <span className="text-2xl">📁</span>
                        </div>
                        <CardTitle className="text-lg">Google Drive</CardTitle>
                        <CardDescription>
                            Access your recent files without leaving Joboxs
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                            <li>✓ View recent files</li>
                            <li>✓ Quick file preview</li>
                            <li>✓ Open in Drive</li>
                        </ul>
                    </CardContent>
                </Card>
            </div>

            {/* Coming in Phase 4 notice */}
            <Card className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border-amber-200 dark:border-amber-700">
                <CardContent className="flex items-center gap-4 py-6">
                    <span className="text-3xl">🚧</span>
                    <div>
                        <h3 className="font-semibold text-amber-800 dark:text-amber-200">Coming in Phase 4</h3>
                        <p className="text-sm text-amber-700 dark:text-amber-300">
                            Google Workspace integration will be fully implemented in Phase 4 of the MVP.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
