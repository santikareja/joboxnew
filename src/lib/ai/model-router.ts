/**
 * JOBI AI - Model Router
 * 
 * Routes requests to the appropriate Gemini model based on task complexity:
 * - Heavy tasks: gemini-3-pro-preview (fallback: gemini-2.5-pro)
 * - Medium tasks: gemini-3-flash-preview (fallback: gemini-2.5-pro)
 * - Light tasks: gemini-2.5-flash
 * - Embeddings: gemini-embedding-001
 */

// Task complexity levels
export type TaskComplexity = 'heavy' | 'medium' | 'light'

// Task types mapped to complexity
export type TaskType =
    | 'CEO_INSIGHT'      // heavy - CEO dashboard, strategic analysis
    | 'MANAGER_REPORT'   // heavy - detailed reports, performance analysis
    | 'DEEP_ANALYSIS'    // heavy - complex reasoning, multi-step analysis
    | 'ASSISTANT'        // medium - general chat, Q&A
    | 'QUICK'            // light - quick responses, simple queries
    | 'OPS_AUTOMATION'   // light - automated tasks, simple operations
    | 'EMBEDDING'        // embeddings - text/code embedding for RAG

export interface ModelConfig {
    primary: string
    fallback: string | null
    maxTokens: number
    temperature: number
    complexity: TaskComplexity
}

export interface RoutingResult {
    model: string
    taskType: TaskType
    complexity: TaskComplexity
    isProModel: boolean
    config: ModelConfig
}

export interface RoutingMetadata {
    chosenModel: string
    fallbackUsed: boolean
    taskType: TaskType
    complexity: TaskComplexity
    latencyMs: number
    requestId: string
}

// ===========================================
// MODEL CONFIGURATIONS BY TASK TYPE
// Available models: gemini-2.5-flash, gemini-2.5-pro
// ===========================================
const MODEL_CONFIGS: Record<TaskType, ModelConfig> = {
    // Heavy tasks - Deep reasoning, strategic analysis
    CEO_INSIGHT: {
        primary: 'gemini-2.5-pro',
        fallback: 'gemini-2.5-flash',
        maxTokens: 8192,
        temperature: 0.7,
        complexity: 'heavy',
    },
    MANAGER_REPORT: {
        primary: 'gemini-2.5-pro',
        fallback: 'gemini-2.5-flash',
        maxTokens: 6144,
        temperature: 0.6,
        complexity: 'heavy',
    },
    DEEP_ANALYSIS: {
        primary: 'gemini-2.5-pro',
        fallback: 'gemini-2.5-flash',
        maxTokens: 8192,
        temperature: 0.5,
        complexity: 'heavy',
    },

    // Medium tasks - General assistant, Q&A
    ASSISTANT: {
        primary: 'gemini-2.5-flash',
        fallback: 'gemini-2.5-pro',
        maxTokens: 4096,
        temperature: 0.8,
        complexity: 'medium',
    },

    // Light tasks - Quick responses, simple operations
    QUICK: {
        primary: 'gemini-2.5-flash',
        fallback: null,
        maxTokens: 2048,
        temperature: 0.9,
        complexity: 'light',
    },
    OPS_AUTOMATION: {
        primary: 'gemini-2.5-flash',
        fallback: null,
        maxTokens: 1024,
        temperature: 0.3,
        complexity: 'light',
    },

    // Embeddings - For RAG and semantic search
    EMBEDDING: {
        primary: 'text-embedding-004',
        fallback: null,
        maxTokens: 0, // Not applicable for embeddings
        temperature: 0,
        complexity: 'light',
    },
}

// ===========================================
// KEYWORD-BASED COMPLEXITY DETECTION
// ===========================================

// Keywords indicating heavy task (deep reasoning)
const HEAVY_KEYWORDS = [
    'analysis', 'analyze', 'audit', 'performance', 'strategy', 'strategic',
    'recommendation', 'insight', 'evaluate', 'assessment', 'forecast',
    'trend', 'comprehensive', 'detailed report', 'risk', 'opportunity',
    'compare', 'contrast', 'in-depth', 'thorough', 'critical thinking',
    'business impact', 'ROI', 'metrics', 'KPI', 'OKR',
]

// Keywords indicating medium task
const MEDIUM_KEYWORDS = [
    'explain', 'help', 'how to', 'what is', 'describe', 'summarize',
    'draft', 'write', 'create', 'suggest', 'ideas', 'brainstorm',
    'email', 'message', 'response', 'reply',
]

// Prompt length thresholds
const LONG_PROMPT_THRESHOLD = 2000 // characters -> upgrade to heavy
const SHORT_PROMPT_THRESHOLD = 200 // characters -> stay light

/**
 * Determines task complexity based on content analysis
 */
export function detectComplexity(content: string): TaskComplexity {
    const lowerContent = content.toLowerCase()

    // Check for heavy keywords
    const hasHeavyKeyword = HEAVY_KEYWORDS.some(kw => lowerContent.includes(kw))
    if (hasHeavyKeyword || content.length > LONG_PROMPT_THRESHOLD) {
        return 'heavy'
    }

    // Check for medium keywords
    const hasMediumKeyword = MEDIUM_KEYWORDS.some(kw => lowerContent.includes(kw))
    if (hasMediumKeyword || content.length > SHORT_PROMPT_THRESHOLD) {
        return 'medium'
    }

    return 'light'
}

/**
 * Determines if content requires a Pro model (heavy complexity)
 */
export function needsProModel(content: string): boolean {
    return detectComplexity(content) === 'heavy'
}

/**
 * Gets the appropriate task type based on detected complexity
 */
export function getTaskTypeFromComplexity(complexity: TaskComplexity): TaskType {
    switch (complexity) {
        case 'heavy':
            return 'DEEP_ANALYSIS'
        case 'medium':
            return 'ASSISTANT'
        case 'light':
            return 'QUICK'
    }
}

/**
 * Routes a request to the appropriate model based on task type and content
 */
export function routeToModel(
    taskType: TaskType,
    content: string = ''
): RoutingResult {
    // For general tasks, detect complexity and potentially upgrade
    if (taskType === 'ASSISTANT' || taskType === 'QUICK' || taskType === 'OPS_AUTOMATION') {
        const detectedComplexity = detectComplexity(content)

        // Upgrade if detected complexity is higher than task type suggests
        if (detectedComplexity === 'heavy') {
            const config = MODEL_CONFIGS.DEEP_ANALYSIS
            return {
                model: config.primary,
                taskType: 'DEEP_ANALYSIS',
                complexity: 'heavy',
                isProModel: true,
                config,
            }
        }

        if (detectedComplexity === 'medium' && taskType === 'QUICK') {
            const config = MODEL_CONFIGS.ASSISTANT
            return {
                model: config.primary,
                taskType: 'ASSISTANT',
                complexity: 'medium',
                isProModel: false,
                config,
            }
        }
    }

    const config = MODEL_CONFIGS[taskType]
    const isProModel = config.complexity === 'heavy'

    return {
        model: config.primary,
        taskType,
        complexity: config.complexity,
        isProModel,
        config,
    }
}

/**
 * Auto-routes based on content complexity (ignores provided task type)
 */
export function autoRoute(content: string): RoutingResult {
    const complexity = detectComplexity(content)
    const taskType = getTaskTypeFromComplexity(complexity)
    return routeToModel(taskType, content)
}

/**
 * Gets the fallback model for a given task type
 */
export function getFallbackModel(taskType: TaskType): string | null {
    return MODEL_CONFIGS[taskType].fallback
}

/**
 * Gets the model configuration for a task type
 */
export function getModelConfig(taskType: TaskType): ModelConfig {
    return MODEL_CONFIGS[taskType]
}

/**
 * Gets the embedding model
 */
export function getEmbeddingModel(): string {
    return MODEL_CONFIGS.EMBEDDING.primary
}

/**
 * Creates routing metadata for response
 */
export function createRoutingMetadata(
    chosenModel: string,
    fallbackUsed: boolean,
    taskType: TaskType,
    startTime: number,
    requestId: string
): RoutingMetadata {
    const config = MODEL_CONFIGS[taskType]
    return {
        chosenModel,
        fallbackUsed,
        taskType,
        complexity: config.complexity,
        latencyMs: Date.now() - startTime,
        requestId,
    }
}

/**
 * Validates a task type string
 */
export function isValidTaskType(type: string): type is TaskType {
    return Object.keys(MODEL_CONFIGS).includes(type)
}

/**
 * Get all available models
 */
export function getAvailableModels() {
    return {
        heavy: {
            primary: 'gemini-3-pro-preview',
            fallback: 'gemini-2.5-pro',
            description: 'Deep reasoning, strategic analysis, complex reports',
        },
        medium: {
            primary: 'gemini-3-flash-preview',
            fallback: 'gemini-2.5-pro',
            description: 'General chat, Q&A, content drafting',
        },
        light: {
            primary: 'gemini-2.5-flash',
            fallback: null,
            description: 'Quick responses, simple operations',
        },
        embedding: {
            primary: 'gemini-embedding-001',
            fallback: null,
            description: 'Text/code embeddings for RAG and semantic search',
        },
    }
}
