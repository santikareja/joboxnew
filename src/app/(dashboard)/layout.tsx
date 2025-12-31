'use client'

import { Sidebar } from '@/components/layout/Sidebar'
import { BottomBar } from '@/components/layout/BottomBar'
import { ContextRightPanel } from '@/components/layout/ContextRightPanel'
import { RightPanelProvider } from '@/contexts/RightPanelContext'
import { CommandPalette, useCommandPalette } from '@/components/ui/CommandPalette'
import { JobiProvider } from '@/components/ai'

function DashboardContent({ children }: { children: React.ReactNode }) {
    const { open, setOpen } = useCommandPalette()

    return (
        <>
            <div className="flex h-screen bg-background overflow-hidden">
                {/* Left Sidebar */}
                <Sidebar />

                {/* Main Content Area */}
                <div className="flex-1 flex flex-col min-w-0 relative">
                    {/* Scrollable Content */}
                    <main className="flex-1 flex overflow-hidden">
                        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                            <div className="flex-1 overflow-y-auto p-4 md:p-6 pb-24"> {/* pb-24 for bottom bar space */}
                                {children}
                            </div>

                            {/* Bottom Bar Slot */}
                            <BottomBar />
                        </div>

                        {/* Right Panel Slot (Context-aware, desktop only) */}
                        <div className="hidden xl:block">
                            <ContextRightPanel />
                        </div>
                    </main>

                    {/* AI Assistant (Button + Drawer) */}
                    <JobiProvider />
                </div>
            </div>

            {/* Command Palette (Global) */}
            <CommandPalette open={open} onOpenChange={setOpen} />
        </>
    )
}

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <RightPanelProvider defaultOpen={false}>
            <DashboardContent>{children}</DashboardContent>
        </RightPanelProvider>
    )
}
