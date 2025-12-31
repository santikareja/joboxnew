'use client'

import { useState } from 'react'
import { AskJobiButton } from './AskJobiButton'
import { JobiDrawer } from './JobiDrawer'

/**
 * JobiProvider - Wraps the floating button and drawer
 * Add this to your dashboard layout to enable JOBI globally.
 */
export function JobiProvider() {
    const [drawerOpen, setDrawerOpen] = useState(false)

    return (
        <>
            <AskJobiButton onClick={() => setDrawerOpen(true)} />
            <JobiDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
        </>
    )
}

// Re-export components for direct use
export { AskJobiButton } from './AskJobiButton'
export { JobiDrawer } from './JobiDrawer'
