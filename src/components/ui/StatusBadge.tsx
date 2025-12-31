import { cn } from "@/lib/utils"

type StatusType = "todo" | "progress" | "review" | "blocked" | "done"

interface StatusBadgeProps {
    status: StatusType
    className?: string
}

const statusConfig: Record<StatusType, { label: string, color: string }> = {
    todo: { label: "To Do", color: "bg-status-todo/10 text-status-todo border-status-todo/20" },
    progress: { label: "In Progress", color: "bg-status-progress/10 text-status-progress border-status-progress/20" },
    review: { label: "Review", color: "bg-status-review/10 text-status-review border-status-review/20" },
    blocked: { label: "Blocked", color: "bg-status-blocked/10 text-status-blocked border-status-blocked/20" },
    done: { label: "Done", color: "bg-status-done/10 text-status-done border-status-done/20" },
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
    const config = statusConfig[status]

    return (
        <span className={cn(
            "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border",
            config.color,
            className
        )}>
            {config.label}
        </span>
    )
}
