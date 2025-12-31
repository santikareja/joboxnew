import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default function SettingsPage() {
    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
                <p className="text-slate-600 dark:text-slate-400">
                    Manage your application preferences
                </p>
            </div>

            {/* Appearance */}
            <Card className="border-slate-200 dark:border-slate-800">
                <CardHeader>
                    <CardTitle>Appearance</CardTitle>
                    <CardDescription>Customize how Joboxs looks</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex gap-4">
                        <Button variant="outline" className="flex-1 h-20 flex-col gap-2">
                            <span className="text-2xl">☀️</span>
                            <span>Light</span>
                        </Button>
                        <Button variant="outline" className="flex-1 h-20 flex-col gap-2 border-blue-500 bg-blue-50 dark:bg-blue-900/20">
                            <span className="text-2xl">🌙</span>
                            <span>Dark</span>
                        </Button>
                        <Button variant="outline" className="flex-1 h-20 flex-col gap-2">
                            <span className="text-2xl">💻</span>
                            <span>System</span>
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Notifications */}
            <Card className="border-slate-200 dark:border-slate-800">
                <CardHeader>
                    <CardTitle>Notifications</CardTitle>
                    <CardDescription>Configure how you receive notifications</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {[
                        { label: 'PTT Messages', description: 'When someone sends a voice message', enabled: true },
                        { label: 'Team Activity', description: 'When team members join or leave', enabled: true },
                        { label: 'Workspace Updates', description: 'Changes to shared workspaces', enabled: false },
                        { label: 'Calendar Reminders', description: 'Upcoming meetings and events', enabled: true },
                    ].map((setting, i) => (
                        <div key={i} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <div>
                                <p className="font-medium text-slate-900 dark:text-white">{setting.label}</p>
                                <p className="text-sm text-slate-500">{setting.description}</p>
                            </div>
                            <Button
                                variant={setting.enabled ? 'default' : 'outline'}
                                size="sm"
                                className={setting.enabled ? 'bg-blue-500 hover:bg-blue-600' : ''}
                            >
                                {setting.enabled ? 'On' : 'Off'}
                            </Button>
                        </div>
                    ))}
                </CardContent>
            </Card>

            {/* Integrations */}
            <Card className="border-slate-200 dark:border-slate-800">
                <CardHeader>
                    <CardTitle>Integrations</CardTitle>
                    <CardDescription>Connect external services</CardDescription>
                </CardHeader>
                <CardContent>
                    <Link href="/settings/integrations">
                        <div className="flex items-center justify-between p-4 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                    <span className="text-2xl">🔗</span>
                                </div>
                                <div>
                                    <p className="font-medium text-slate-900 dark:text-white">Google Workspace</p>
                                    <p className="text-sm text-slate-500">Calendar, Drive integration</p>
                                </div>
                            </div>
                            <span className="text-slate-400">→</span>
                        </div>
                    </Link>
                </CardContent>
            </Card>

            {/* Audio settings */}
            <Card className="border-slate-200 dark:border-slate-800">
                <CardHeader>
                    <CardTitle>Audio Settings</CardTitle>
                    <CardDescription>Configure PTT and audio preferences</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <div>
                            <p className="font-medium text-slate-900 dark:text-white">PTT Shortcut</p>
                            <p className="text-sm text-slate-500">Hold to talk keyboard shortcut</p>
                        </div>
                        <span className="px-3 py-1 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-sm">Space</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <div>
                            <p className="font-medium text-slate-900 dark:text-white">Microphone</p>
                            <p className="text-sm text-slate-500">Select input device</p>
                        </div>
                        <Button variant="outline" size="sm">Configure</Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
