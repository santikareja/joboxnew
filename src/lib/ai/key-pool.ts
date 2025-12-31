/**
 * JOBI AI - API Key Pool
 * 
 * Manages multiple Gemini API keys with round-robin rotation,
 * in-memory cooldown, and controlled error handling.
 * 
 * IMPORTANT: In-memory cooldown may reset on serverless cold starts.
 * DB-based rate limiting (ai_rate_limits table) provides durable protection.
 */

interface KeyState {
    key: string
    index: number
    cooldownUntil: number | null
    consecutiveFailures: number
}

interface KeyPoolError {
    code: 'AI_BUSY' | 'NO_KEYS' | 'ALL_KEYS_COOLDOWN'
    message: string
    retryAfterSec: number
}

// Cooldown duration after rate limit error (15 minutes)
const COOLDOWN_DURATION_MS = 15 * 60 * 1000

// Max retries with different keys per request
const MAX_RETRIES_PER_REQUEST = 5

// Rate limit error codes from Gemini API
const RATE_LIMIT_ERRORS = [429, 'RESOURCE_EXHAUSTED', 'RATE_LIMIT_EXCEEDED']

class KeyPool {
    private keys: KeyState[] = []
    private currentIndex = 0
    private initialized = false

    /**
     * Initialize the key pool from environment variable
     */
    initialize(): void {
        if (this.initialized) return

        const keysEnv = process.env.GEMINI_API_KEYS
        if (!keysEnv) {
            console.warn('[KeyPool] GEMINI_API_KEYS not set, using single key fallback')
            const singleKey = process.env.GEMINI_API_KEY
            if (singleKey) {
                this.keys = [{
                    key: singleKey,
                    index: 0,
                    cooldownUntil: null,
                    consecutiveFailures: 0,
                }]
            }
            this.initialized = true
            return
        }

        try {
            const parsedKeys: string[] = JSON.parse(keysEnv)
            this.keys = parsedKeys.map((key, index) => ({
                key,
                index,
                cooldownUntil: null,
                consecutiveFailures: 0,
            }))
            console.log(`[KeyPool] Initialized with ${this.keys.length} keys`)
        } catch (error) {
            console.error('[KeyPool] Failed to parse GEMINI_API_KEYS:', error)
            throw new Error('Invalid GEMINI_API_KEYS format. Expected JSON array.')
        }

        this.initialized = true
    }

    /**
     * Get the next available key (round-robin, skipping cooled-down keys)
     */
    getNextKey(): KeyState | null {
        this.ensureInitialized()

        if (this.keys.length === 0) return null

        const now = Date.now()
        const startIndex = this.currentIndex
        let attempts = 0

        while (attempts < this.keys.length) {
            const keyState = this.keys[this.currentIndex]
            this.currentIndex = (this.currentIndex + 1) % this.keys.length

            // Skip keys in cooldown
            if (keyState.cooldownUntil && keyState.cooldownUntil > now) {
                attempts++
                continue
            }

            // Clear expired cooldown
            if (keyState.cooldownUntil && keyState.cooldownUntil <= now) {
                keyState.cooldownUntil = null
                keyState.consecutiveFailures = 0
            }

            return keyState
        }

        // All keys are in cooldown
        return null
    }

    /**
     * Mark a key as rate-limited (put in cooldown)
     */
    markRateLimited(keyIndex: number): void {
        this.ensureInitialized()

        const keyState = this.keys[keyIndex]
        if (!keyState) return

        keyState.consecutiveFailures++
        keyState.cooldownUntil = Date.now() + COOLDOWN_DURATION_MS

        // Safe logging (no full key exposed)
        const keySuffix = keyState.key.slice(-4)
        console.warn(
            `[KeyPool] Key #${keyIndex} (***${keySuffix}) rate-limited, cooldown for ${COOLDOWN_DURATION_MS / 60000} min`
        )
    }

    /**
     * Mark a key as successful (reset failure count)
     */
    markSuccess(keyIndex: number): void {
        this.ensureInitialized()

        const keyState = this.keys[keyIndex]
        if (!keyState) return

        keyState.consecutiveFailures = 0
    }

    /**
     * Execute a function with automatic key rotation on rate limit errors
     */
    async executeWithRetry<T>(
        fn: (apiKey: string) => Promise<T>
    ): Promise<T> {
        this.ensureInitialized()

        let lastError: Error | null = null
        let retries = 0

        while (retries < MAX_RETRIES_PER_REQUEST) {
            const keyState = this.getNextKey()

            if (!keyState) {
                throw this.createPoolError('ALL_KEYS_COOLDOWN')
            }

            try {
                const result = await fn(keyState.key)
                this.markSuccess(keyState.index)
                return result
            } catch (error: any) {
                lastError = error

                // Check if it's a rate limit error
                if (this.isRateLimitError(error)) {
                    this.markRateLimited(keyState.index)
                    retries++
                    continue
                }

                // Non-rate-limit error, don't retry with different key
                throw error
            }
        }

        // All retries exhausted
        throw this.createPoolError('AI_BUSY')
    }

    /**
     * Check if an error is a rate limit error
     */
    private isRateLimitError(error: any): boolean {
        if (error?.status === 429) return true
        if (error?.code === 429) return true

        const message = error?.message?.toLowerCase() || ''
        const errorCode = error?.code?.toString() || ''

        return (
            RATE_LIMIT_ERRORS.some(code =>
                message.includes(code.toString().toLowerCase()) ||
                errorCode.includes(code.toString())
            )
        )
    }

    /**
     * Create a standardized pool error
     */
    private createPoolError(code: KeyPoolError['code']): Error & KeyPoolError {
        const errors: Record<KeyPoolError['code'], { message: string; retryAfterSec: number }> = {
            AI_BUSY: {
                message: 'AI is temporarily busy. Please try again in a moment.',
                retryAfterSec: 30,
            },
            NO_KEYS: {
                message: 'AI service not configured. Please contact support.',
                retryAfterSec: 0,
            },
            ALL_KEYS_COOLDOWN: {
                message: 'AI service is experiencing high demand. Please try again later.',
                retryAfterSec: 60,
            },
        }

        const errorInfo = errors[code]
        const error = new Error(errorInfo.message) as Error & KeyPoolError
        error.code = code
        error.retryAfterSec = errorInfo.retryAfterSec
        return error
    }

    /**
     * Ensure pool is initialized
     */
    private ensureInitialized(): void {
        if (!this.initialized) {
            this.initialize()
        }
    }

    /**
     * Get pool status (for debugging/monitoring)
     */
    getStatus(): {
        totalKeys: number
        availableKeys: number
        inCooldown: number
    } {
        this.ensureInitialized()

        const now = Date.now()
        const inCooldown = this.keys.filter(k => k.cooldownUntil && k.cooldownUntil > now).length

        return {
            totalKeys: this.keys.length,
            availableKeys: this.keys.length - inCooldown,
            inCooldown,
        }
    }
}

// Singleton instance
export const keyPool = new KeyPool()

// Export types
export type { KeyPoolError }
