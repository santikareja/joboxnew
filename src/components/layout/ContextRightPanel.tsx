'use client'

import { useRightPanel } from '@/contexts/RightPanelContext'
import { Panel } from '@/components/ui/Panel'
import { TabGroup, TabOption } from '@/components/ui/TabGroup'
import { Button } from '@/components/ui/button'
import { X, Info, Zap, Bot, FileText, Calendar, User, MessageSquare } from 'lucide-react'
import { cn } from '@/lib/utils'

const tabs: TabOption[] = [
    { id: 'context', label: 'Context', icon: Info },
    { id: 'details', label: 'Details', icon: FileText },
    { id: 'actions', label: 'Actions', icon: Zap },
    { id: 'ai', label: 'AI', icon: Bot },
]

function getContentIcon(type: string | null | undefined) {
    switch (type) {
        case 'file': return FileText
        case 'event': return Calendar
        case 'user': return User
        case 'channel': return MessageSquare
        default: return Info
    }
}

export function ContextRightPanel() {
    const { isOpen, activeTab, content, closePanel, setActiveTab } = useRightPanel()

    const ContentIcon = getContentIcon(content?.type)

    return (
        <Panel
            isOpen={isOpen}
            width={320}
            className="border-l bg-card/50 backdrop-blur-sm"
        >
            <div className="h-full flex flex-col">
                {/* Header */}
                <div className="h-14 flex items-center justify-between px-4 border-b shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <ContentIcon className="w-4 h-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="font-semibold text-sm truncate">
                                {content?.title || 'Context Panel'}
                            </h3>
                            {content?.subtitle && (
                                <p className="text-xs text-muted-foreground truncate">
                                    {content.subtitle}
                                </p>
                            )}
                        </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={closePanel}>
                        <X className="w-4 h-4" />
                    </Button>
                </div>

                {/* Tabs */}
                <TabGroup
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={(id) => setActiveTab(id as any)}
                />

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4">
                    {activeTab === 'context' && (
                        <div className="space-y-4">
                            {content ? (
                                <>
                                    <div className="p-3 rounded-lg bg-muted/50">
                                        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                                            Type
                                        </h4>
                                        <p className="text-sm capitalize">{content.type || 'General'}</p>
                                    </div>
                                    {content.data && Object.entries(content.data).map(([key, value]) => (
                                        <div key={key} className="p-3 rounded-lg bg-muted/50">
                                            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                                                {key.replace(/_/g, ' ')}
                                            </h4>
                                            <p className="text-sm">{String(value)}</p>
                                        </div>
                                    ))}
                                </>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground">
                                    <Info className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                    <p className="text-sm">Select an item to view its context</p>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'details' && (
                        <div className="text-center py-8 text-muted-foreground">
                            <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">Details will appear here</p>
                        </div>
                    )}

                    {activeTab === 'actions' && (
                        <div className="space-y-2">
                            <Button variant="outline" className="w-full justify-start">
                                <Zap className="w-4 h-4 mr-2" />
                                Quick Action 1
                            </Button>
                            <Button variant="outline" className="w-full justify-start">
                                <Zap className="w-4 h-4 mr-2" />
                                Quick Action 2
                            </Button>
                        </div>
                    )}

                    {activeTab === 'ai' && (
                        <div className="text-center py-8 text-muted-foreground">
                            <Bot className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">AI assistance for this context</p>
                            <p className="text-xs mt-1">Coming soon</p>
                        </div>
                    )}
                </div>
            </div>
        </Panel>
    )
}
