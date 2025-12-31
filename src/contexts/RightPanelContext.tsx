'use client'

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react'

type PanelTab = 'context' | 'details' | 'actions' | 'ai'

interface PanelContent {
    title?: string
    subtitle?: string
    type?: 'file' | 'event' | 'task' | 'user' | 'channel' | null
    data?: Record<string, unknown>
}

interface RightPanelContextValue {
    isOpen: boolean
    activeTab: PanelTab
    content: PanelContent | null

    // Actions
    openPanel: (content?: PanelContent) => void
    closePanel: () => void
    togglePanel: () => void
    setActiveTab: (tab: PanelTab) => void
    setContent: (content: PanelContent | null) => void
}

const RightPanelContext = createContext<RightPanelContextValue | null>(null)

export function useRightPanel() {
    const context = useContext(RightPanelContext)
    if (!context) {
        throw new Error('useRightPanel must be used within RightPanelProvider')
    }
    return context
}

interface RightPanelProviderProps {
    children: ReactNode
    defaultOpen?: boolean
}

export function RightPanelProvider({ children, defaultOpen = false }: RightPanelProviderProps) {
    const [isOpen, setIsOpen] = useState(defaultOpen)
    const [activeTab, setActiveTab] = useState<PanelTab>('context')
    const [content, setContent] = useState<PanelContent | null>(null)

    const openPanel = useCallback((newContent?: PanelContent) => {
        if (newContent) {
            setContent(newContent)
        }
        setIsOpen(true)
    }, [])

    const closePanel = useCallback(() => {
        setIsOpen(false)
    }, [])

    const togglePanel = useCallback(() => {
        setIsOpen(prev => !prev)
    }, [])

    const value: RightPanelContextValue = {
        isOpen,
        activeTab,
        content,
        openPanel,
        closePanel,
        togglePanel,
        setActiveTab,
        setContent,
    }

    return (
        <RightPanelContext.Provider value={value}>
            {children}
        </RightPanelContext.Provider>
    )
}
