'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import {
    Sparkles,
    Send,
    Loader2,
    ChevronDown,
    RefreshCw,
    AlertCircle
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface Message {
    id: string
    role: 'user' | 'assistant'
    content: string
}

interface JobiDrawerProps {
    open: boolean
    onOpenChange: (open: boolean) => void
}

type TaskType = 'ASSISTANT' | 'CEO_INSIGHT' | 'MANAGER_REPORT' | 'OPS_AUTOMATION'

const TASK_TYPE_OPTIONS: Array<{ value: TaskType; label: string; description: string }> = [
    { value: 'ASSISTANT', label: 'Assistant', description: 'General help & questions' },
    { value: 'CEO_INSIGHT', label: 'CEO Insight', description: 'Deep analysis & strategy' },
    { value: 'MANAGER_REPORT', label: 'Manager Report', description: 'Team reports & planning' },
    { value: 'OPS_AUTOMATION', label: 'Ops', description: 'Classification & extraction' },
]

export function JobiDrawer({ open, onOpenChange }: JobiDrawerProps) {
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [taskType, setTaskType] = useState<TaskType>('ASSISTANT')
    const [showTaskSelector, setShowTaskSelector] = useState(false)

    const messagesEndRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLTextAreaElement>(null)

    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [])

    useEffect(() => {
        scrollToBottom()
    }, [messages, scrollToBottom])

    useEffect(() => {
        if (open && inputRef.current) {
            setTimeout(() => inputRef.current?.focus(), 100)
        }
    }, [open])

    const sendMessage = async () => {
        if (!input.trim() || isLoading) return

        const userMessage: Message = {
            id: `user-${Date.now()}`,
            role: 'user',
            content: input.trim(),
        }

        setMessages(prev => [...prev, userMessage])
        setInput('')
        setIsLoading(true)
        setError(null)

        // Add placeholder for assistant response
        const assistantId = `assistant-${Date.now()}`
        setMessages(prev => [...prev, { id: assistantId, role: 'assistant', content: '' }])

        try {
            const response = await fetch('/api/ai/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: [...messages, userMessage].map(m => ({
                        role: m.role,
                        content: m.content,
                    })),
                    task_type: taskType,
                }),
            })

            if (!response.ok) {
                throw new Error('Failed to get response')
            }

            // Handle streaming response
            const reader = response.body?.getReader()
            const decoder = new TextDecoder()
            let fullContent = ''

            if (reader) {
                while (true) {
                    const { done, value } = await reader.read()
                    if (done) break

                    const chunk = decoder.decode(value, { stream: true })
                    fullContent += chunk

                    // Update the assistant message with current content
                    setMessages(prev =>
                        prev.map(m =>
                            m.id === assistantId
                                ? { ...m, content: fullContent }
                                : m
                        )
                    )
                }
            }

        } catch (err: any) {
            setError(err.message)
            // Remove the empty assistant message on error
            setMessages(prev => prev.filter(m => m.id !== assistantId))
        } finally {
            setIsLoading(false)
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            sendMessage()
        }
    }

    const clearChat = () => {
        setMessages([])
        setError(null)
    }

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="right"
                className="w-full sm:w-[440px] p-0 flex flex-col"
                id="jobi-drawer-content"
            >
                <SheetHeader className="px-4 py-3 border-b border-border flex-shrink-0">
                    <div className="flex items-center justify-between">
                        <SheetTitle className="flex items-center gap-2">
                            <div className="p-1.5 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600">
                                <Sparkles className="w-4 h-4 text-white" />
                            </div>
                            <div>
                                <span className="font-semibold">JOBI</span>
                                <span className="text-xs text-muted-foreground ml-2">AI Assistant</span>
                            </div>
                        </SheetTitle>

                        <div className="flex items-center gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={clearChat}
                                title="New conversation"
                            >
                                <RefreshCw className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>

                    {/* Task Type Selector */}
                    <div className="relative mt-2">
                        <Button
                            variant="outline"
                            size="sm"
                            className="w-full justify-between text-xs h-8"
                            onClick={() => setShowTaskSelector(!showTaskSelector)}
                        >
                            <span>Mode: {TASK_TYPE_OPTIONS.find(t => t.value === taskType)?.label}</span>
                            <ChevronDown className={cn('w-3 h-3 transition-transform', showTaskSelector && 'rotate-180')} />
                        </Button>

                        {showTaskSelector && (
                            <div className="absolute top-full left-0 right-0 mt-1 p-1 bg-popover border border-border rounded-lg shadow-lg z-10">
                                {TASK_TYPE_OPTIONS.map((option) => (
                                    <button
                                        key={option.value}
                                        className={cn(
                                            'w-full px-3 py-2 text-left rounded-md text-sm transition-colors',
                                            taskType === option.value
                                                ? 'bg-primary/10 text-primary'
                                                : 'hover:bg-muted'
                                        )}
                                        onClick={() => {
                                            setTaskType(option.value)
                                            setShowTaskSelector(false)
                                        }}
                                    >
                                        <div className="font-medium">{option.label}</div>
                                        <div className="text-xs text-muted-foreground">{option.description}</div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </SheetHeader>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.length === 0 && (
                        <div className="text-center py-8">
                            <div className="p-4 rounded-full bg-muted/50 w-fit mx-auto mb-4">
                                <Sparkles className="w-8 h-8 text-muted-foreground" />
                            </div>
                            <p className="text-sm text-muted-foreground">
                                Hi! I&apos;m JOBI, your AI assistant.
                                <br />
                                Ask me anything about your work!
                            </p>
                        </div>
                    )}

                    {messages.map((message) => (
                        <div
                            key={message.id}
                            className={cn(
                                'flex',
                                message.role === 'user' ? 'justify-end' : 'justify-start'
                            )}
                        >
                            <div
                                className={cn(
                                    'max-w-[85%] rounded-2xl px-4 py-2.5',
                                    message.role === 'user'
                                        ? 'bg-primary text-primary-foreground rounded-br-md'
                                        : 'bg-muted rounded-bl-md'
                                )}
                            >
                                {message.content ? (
                                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                                ) : (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                )}
                            </div>
                        </div>
                    ))}

                    {error && (
                        <div className="flex justify-center">
                            <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg px-4 py-2 text-sm flex items-center gap-2">
                                <AlertCircle className="w-4 h-4" />
                                {error}
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 border-t border-border flex-shrink-0">
                    <div className="flex gap-2">
                        <textarea
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Ask JOBI anything..."
                            rows={1}
                            className="flex-1 resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                            disabled={isLoading}
                        />
                        <Button
                            onClick={sendMessage}
                            disabled={!input.trim() || isLoading}
                            className="rounded-xl px-4"
                        >
                            {isLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Send className="w-4 h-4" />
                            )}
                        </Button>
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    )
}
