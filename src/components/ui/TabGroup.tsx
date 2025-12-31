import { cn } from "@/lib/utils"

export interface TabOption {
    id: string
    label: string
    icon?: React.ComponentType<{ className?: string }>
}

interface TabGroupProps {
    tabs: TabOption[]
    activeTab: string
    onChange: (id: string) => void
    className?: string
}

export function TabGroup({ tabs, activeTab, onChange, className }: TabGroupProps) {
    return (
        <div className={cn("flex items-center border-b px-2", className)}>
            {tabs.map((tab) => {
                const isActive = tab.id === activeTab
                return (
                    <button
                        key={tab.id}
                        onClick={() => onChange(tab.id)}
                        className={cn(
                            "flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors",
                            isActive
                                ? "border-primary text-primary"
                                : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30"
                        )}
                    >
                        {tab.icon && <tab.icon className="w-4 h-4" />}
                        {tab.label}
                    </button>
                )
            })}
        </div>
    )
}
