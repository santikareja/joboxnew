import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default function WorkspacePage() {
    const workspaces = [
        { id: '1', name: 'Product Roadmap', emoji: '🗺️', nodes: 24, updated: '2 hours ago' },
        { id: '2', name: 'Sprint Planning', emoji: '🏃', nodes: 18, updated: '1 day ago' },
        { id: '3', name: 'Design System', emoji: '🎨', nodes: 42, updated: '3 days ago' },
    ]

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Workspaces</h1>
                    <p className="text-slate-600 dark:text-slate-400">
                        Collaborative visual boards for your team
                    </p>
                </div>
                <Link href="/workspace/new">
                    <Button className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700">
                        ➕ New Workspace
                    </Button>
                </Link>
            </div>

            {/* Workspace grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {workspaces.map((workspace) => (
                    <Link key={workspace.id} href={`/workspace/${workspace.id}`}>
                        <Card className="group hover:shadow-lg transition-all cursor-pointer border-slate-200 dark:border-slate-800">
                            <CardHeader>
                                <div className="flex items-start justify-between">
                                    <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center group-hover:scale-110 transition-transform">
                                        <span className="text-3xl">{workspace.emoji}</span>
                                    </div>
                                    <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
                                        ⋯
                                    </Button>
                                </div>
                                <CardTitle className="mt-4">{workspace.name}</CardTitle>
                                <CardDescription>
                                    {workspace.nodes} nodes • Updated {workspace.updated}
                                </CardDescription>
                            </CardHeader>
                        </Card>
                    </Link>
                ))}

                {/* Create new card */}
                <Link href="/workspace/new">
                    <Card className="border-dashed border-2 border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500 transition-colors cursor-pointer h-full">
                        <CardContent className="flex flex-col items-center justify-center h-full py-12">
                            <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                                <span className="text-3xl">➕</span>
                            </div>
                            <p className="font-medium text-slate-600 dark:text-slate-400">Create Workspace</p>
                        </CardContent>
                    </Card>
                </Link>
            </div>
        </div>
    )
}
