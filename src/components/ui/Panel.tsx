import { cn } from "@/lib/utils"

interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
    isOpen?: boolean
    width?: number | string
}

export function Panel({
    children,
    className,
    isOpen = true,
    width = 320,
    ...props
}: PanelProps) {
    return (
        <div
            style={{ width: isOpen ? (typeof width === 'number' ? `${width}px` : width) : 0 }}
            className={cn(
                "h-full border-l bg-background transition-all duration-300 ease-in-out shrink-0 overflow-hidden",
                !isOpen && "border-l-0 opacity-0",
                className
            )}
            {...props}
        >
            <div className="h-full w-full overflow-hidden" style={{ width: typeof width === 'number' ? `${width}px` : width }}>
                {children}
            </div>
        </div>
    )
}
