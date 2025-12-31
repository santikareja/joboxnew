/**
 * JOBI AI - CEO Report Cron
 * 
 * POST /api/cron/ceo-report
 * 
 * Generates CEO performance reports on schedule.
 * Secured by CRON_SECRET header.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateContent } from '@/lib/ai/gemini-client'

// Cron secret for security
const CRON_SECRET = process.env.CRON_SECRET

interface ReportParams {
    orgId: string
    reportType: 'daily' | 'weekly' | 'monthly' | 'manual'
    periodStart: Date
    periodEnd: Date
}

// CEO Report system prompt
const CEO_REPORT_PROMPT = `You are generating an executive performance report for a CEO.

Guidelines:
- Be data-driven and objective
- Highlight achievements and recognize good work
- Flag risk patterns WITHOUT invasive surveillance
- Provide 3 actionable recommendations
- Be ethical and outcome-based (focus on results, not hours)
- Include a "Data Coverage" section showing what data was used

Report Structure:
1. **Executive Summary** - 2-3 sentences on overall health
2. **Company Velocity** - Tasks completed, trends
3. **Team Highlights** - Recognition for achievements
4. **Risk Signals** - Blockers, overdue tasks, workload imbalances
5. **Recommendations** - 3 specific actions for the CEO
6. **Data Coverage** - What sources were used/missing`

export async function POST(request: NextRequest) {
    try {
        // 1. Verify cron secret
        const providedSecret = request.headers.get('x-cron-secret')

        if (!CRON_SECRET || providedSecret !== CRON_SECRET) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        // 2. Parse request body (optional org filter)
        const body = await request.json().catch(() => ({}))
        const specificOrgId = body.org_id as string | undefined
        const reportType = (body.report_type as 'daily' | 'weekly' | 'monthly' | 'manual') || 'daily'

        // 3. Get organizations to generate reports for
        const supabase = await createClient()

        let orgsQuery = supabase.from('organizations').select('id, name')

        if (specificOrgId) {
            orgsQuery = orgsQuery.eq('id', specificOrgId)
        }

        const { data: orgs, error: orgsError } = await orgsQuery

        if (orgsError || !orgs || orgs.length === 0) {
            return NextResponse.json({
                message: 'No organizations found',
                generated: 0,
            })
        }

        // 4. Generate reports
        const results: Array<{ orgId: string; success: boolean; error?: string }> = []

        for (const org of orgs) {
            try {
                await generateReportForOrg(supabase, org.id, org.name, reportType)
                results.push({ orgId: org.id, success: true })
            } catch (error: any) {
                console.error(`[CEO Report] Failed for org ${org.id}:`, error)
                results.push({ orgId: org.id, success: false, error: error.message })
            }
        }

        const successCount = results.filter(r => r.success).length

        return NextResponse.json({
            message: `Generated ${successCount}/${orgs.length} reports`,
            generated: successCount,
            results,
        })

    } catch (error: any) {
        console.error('[/api/cron/ceo-report] Error:', error)
        return NextResponse.json(
            { error: 'Failed to generate reports' },
            { status: 500 }
        )
    }
}

/**
 * Generate report for a specific organization
 */
async function generateReportForOrg(
    supabase: any,
    orgId: string,
    orgName: string,
    reportType: 'daily' | 'weekly' | 'monthly' | 'manual'
): Promise<void> {
    const now = new Date()
    const sourcesUsed: string[] = []
    const sourcesMissing: string[] = []

    // Calculate period
    const periodEnd = new Date(now)
    periodEnd.setHours(23, 59, 59, 999)

    const periodStart = new Date(now)
    if (reportType === 'weekly') {
        periodStart.setDate(periodStart.getDate() - 7)
    } else if (reportType === 'monthly') {
        periodStart.setMonth(periodStart.getMonth() - 1)
    } else {
        periodStart.setDate(periodStart.getDate() - 1)
    }
    periodStart.setHours(0, 0, 0, 0)

    // Collect data for report
    const dataParts: string[] = []

    // Organization info
    const { count: memberCount } = await supabase
        .from('organization_members')
        .select('*', { count: 'exact', head: true })
        .eq('org_id', orgId)

    dataParts.push(`## Organization: ${orgName}`)
    dataParts.push(`- Team size: ${memberCount || 0} members`)
    dataParts.push(`- Report period: ${periodStart.toDateString()} to ${periodEnd.toDateString()}`)
    sourcesUsed.push('organization')

    // Try to get task data
    try {
        const { data: nodes } = await supabase
            .from('workspace_nodes')
            .select('data')
            .eq('org_id', orgId)

        if (nodes && nodes.length > 0) {
            const tasks = nodes.filter((n: any) => n.data?.type === 'task')
            const completed = tasks.filter((t: any) => t.data?.status === 'completed')
            const overdue = tasks.filter((t: any) => {
                const due = t.data?.dueDate
                return due && new Date(due) < now && t.data?.status !== 'completed'
            })

            dataParts.push(`\n## Task Metrics`)
            dataParts.push(`- Total tasks: ${tasks.length}`)
            dataParts.push(`- Completed: ${completed.length}`)
            dataParts.push(`- Overdue: ${overdue.length}`)

            if (tasks.length > 0) {
                dataParts.push(`- Completion rate: ${Math.round((completed.length / tasks.length) * 100)}%`)
            }

            sourcesUsed.push('tasks')
        } else {
            sourcesMissing.push('tasks')
        }
    } catch {
        sourcesMissing.push('tasks')
    }

    // Try to get transcription volume
    try {
        const { count: transcriptionCount } = await supabase
            .from('transcriptions')
            .select('*', { count: 'exact', head: true })
            .eq('org_id', orgId)
            .gte('created_at', periodStart.toISOString())

        if (transcriptionCount !== null) {
            dataParts.push(`\n## Communication`)
            dataParts.push(`- Voice messages this period: ${transcriptionCount}`)
            sourcesUsed.push('transcriptions')
        } else {
            sourcesMissing.push('transcriptions')
        }
    } catch {
        sourcesMissing.push('transcriptions')
    }

    // Calendar data
    sourcesMissing.push('calendar')

    // Data coverage summary
    dataParts.push(`\n## Data Sources`)
    dataParts.push(`- Used: ${sourcesUsed.join(', ') || 'none'}`)
    dataParts.push(`- Not available: ${sourcesMissing.join(', ') || 'none'}`)

    // Generate report with AI
    const startTime = Date.now()

    const aiResult = await generateContent({
        taskType: 'CEO_INSIGHT',
        messages: [
            {
                role: 'user',
                content: `Generate a CEO performance report for the following data:\n\n${dataParts.join('\n')}\n\nReport type: ${reportType}`,
            },
        ],
        systemPrompt: CEO_REPORT_PROMPT,
    })

    const latencyMs = Date.now() - startTime

    // Save report to database
    await supabase.from('ceo_reports').insert({
        org_id: orgId,
        report_type: reportType,
        period_start: periodStart.toISOString().split('T')[0],
        period_end: periodEnd.toISOString().split('T')[0],
        report_markdown: aiResult.content,
        data_coverage: { sourcesUsed, sourcesMissing },
        model_used: aiResult.metadata.chosenModel,
        generation_latency_ms: latencyMs,
    })

    console.log(`[CEO Report] Generated ${reportType} report for ${orgName} in ${latencyMs}ms`)
}
