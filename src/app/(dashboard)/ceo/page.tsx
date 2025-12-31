'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
    FileText,
    RefreshCw,
    Calendar,
    Clock,
    ChevronRight,
    AlertTriangle,
    TrendingUp,
    Users,
    Sparkles
} from 'lucide-react'

interface CEOReport {
    id: string
    report_type: string
    period_start: string
    period_end: string
    report_markdown: string
    data_coverage: {
        sourcesUsed: string[]
        sourcesMissing: string[]
    }
    model_used: string
    generation_latency_ms: number
    created_at: string
}

export default function CEOPage() {
    const [reports, setReports] = useState<CEOReport[]>([])
    const [selectedReport, setSelectedReport] = useState<CEOReport | null>(null)
    const [loading, setLoading] = useState(true)
    const [generating, setGenerating] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null)

    const supabase = createClient()

    const checkAuthorization = useCallback(async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            setIsAuthorized(false)
            return
        }

        // Check if user is org owner
        const { data: membership } = await supabase
            .from('organization_members')
            .select('role, org_id')
            .eq('user_id', user.id)
            .eq('role', 'owner')
            .limit(1)
            .single()

        setIsAuthorized(!!membership)
        return membership?.org_id
    }, [supabase])

    const loadReports = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const { data, error: fetchError } = await supabase
                .from('ceo_reports')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(20)

            if (fetchError) throw fetchError
            setReports(data || [])

            if (data && data.length > 0 && !selectedReport) {
                setSelectedReport(data[0])
            }
        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }, [supabase, selectedReport])

    const generateReport = async () => {
        setGenerating(true)
        setError(null)

        try {
            const cronSecret = prompt('Enter CRON_SECRET to generate report:')
            if (!cronSecret) {
                setGenerating(false)
                return
            }

            const response = await fetch('/api/cron/ceo-report', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-cron-secret': cronSecret,
                },
                body: JSON.stringify({ report_type: 'manual' }),
            })

            if (!response.ok) {
                throw new Error('Failed to generate report')
            }

            const result = await response.json()
            if (result.generated > 0) {
                await loadReports()
            } else {
                setError('No reports generated. Check logs for details.')
            }
        } catch (err: any) {
            setError(err.message)
        } finally {
            setGenerating(false)
        }
    }

    useEffect(() => {
        checkAuthorization().then((orgId) => {
            if (orgId) loadReports()
        })
    }, [checkAuthorization, loadReports])

    // Unauthorized view
    if (isAuthorized === false) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
                <div className="p-4 rounded-full bg-red-100 dark:bg-red-900/20 mb-4">
                    <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
                </div>
                <h1 className="text-2xl font-bold text-foreground mb-2">Access Restricted</h1>
                <p className="text-muted-foreground max-w-md">
                    This page is only accessible to organization owners (CEO).
                    Contact your organization administrator if you believe this is an error.
                </p>
            </div>
        )
    }

    // Loading state
    if (isAuthorized === null || loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                        <Sparkles className="w-6 h-6 text-primary" />
                        CEO Insights
                    </h1>
                    <p className="text-muted-foreground">
                        AI-generated performance reports for your organization
                    </p>
                </div>
                <Button
                    onClick={generateReport}
                    disabled={generating}
                    className="gap-2"
                >
                    {generating ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                        <FileText className="w-4 h-4" />
                    )}
                    Generate Report
                </Button>
            </div>

            {error && (
                <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">
                    {error}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Reports List */}
                <div className="lg:col-span-1 space-y-3">
                    <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                        Recent Reports
                    </h2>

                    {reports.length === 0 ? (
                        <div className="p-6 rounded-lg border border-dashed border-border text-center">
                            <FileText className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                            <p className="text-sm text-muted-foreground">
                                No reports yet. Generate your first report!
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {reports.map((report) => (
                                <button
                                    key={report.id}
                                    onClick={() => setSelectedReport(report)}
                                    className={`w-full p-4 rounded-lg border text-left transition-all ${selectedReport?.id === report.id
                                            ? 'border-primary bg-primary/5'
                                            : 'border-border hover:border-primary/50 hover:bg-muted/50'
                                        }`}
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${report.report_type === 'weekly'
                                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                                : report.report_type === 'monthly'
                                                    ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                                                    : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                            }`}>
                                            {report.report_type}
                                        </span>
                                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Calendar className="w-3 h-3" />
                                        <span>{new Date(report.period_end).toLocaleDateString()}</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Report Detail */}
                <div className="lg:col-span-2">
                    {selectedReport ? (
                        <div className="rounded-xl border border-border bg-card shadow-sm">
                            {/* Report Header */}
                            <div className="p-6 border-b border-border">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="p-2 rounded-lg bg-primary/10">
                                        <TrendingUp className="w-5 h-5 text-primary" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-semibold">
                                            {selectedReport.report_type.charAt(0).toUpperCase() + selectedReport.report_type.slice(1)} Report
                                        </h2>
                                        <p className="text-sm text-muted-foreground">
                                            {new Date(selectedReport.period_start).toLocaleDateString()} — {new Date(selectedReport.period_end).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        Generated in {selectedReport.generation_latency_ms}ms
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Users className="w-3 h-3" />
                                        Model: {selectedReport.model_used?.split('/').pop() || 'unknown'}
                                    </span>
                                </div>
                            </div>

                            {/* Report Content */}
                            <div className="p-6">
                                <div className="prose prose-sm dark:prose-invert max-w-none">
                                    {selectedReport.report_markdown.split('\n').map((line, i) => {
                                        if (line.startsWith('# ')) {
                                            return <h1 key={i} className="text-xl font-bold mt-4 mb-2">{line.slice(2)}</h1>
                                        }
                                        if (line.startsWith('## ')) {
                                            return <h2 key={i} className="text-lg font-semibold mt-4 mb-2 text-primary">{line.slice(3)}</h2>
                                        }
                                        if (line.startsWith('### ')) {
                                            return <h3 key={i} className="text-base font-medium mt-3 mb-1">{line.slice(4)}</h3>
                                        }
                                        if (line.startsWith('- ')) {
                                            return <li key={i} className="ml-4">{line.slice(2)}</li>
                                        }
                                        if (line.startsWith('**') && line.endsWith('**')) {
                                            return <p key={i} className="font-semibold">{line.slice(2, -2)}</p>
                                        }
                                        if (line.trim()) {
                                            return <p key={i} className="my-2">{line}</p>
                                        }
                                        return <br key={i} />
                                    })}
                                </div>
                            </div>

                            {/* Data Coverage Footer */}
                            <div className="p-4 border-t border-border bg-muted/20 rounded-b-xl">
                                <p className="text-xs font-medium text-muted-foreground mb-2">Data Coverage</p>
                                <div className="flex flex-wrap gap-2">
                                    {selectedReport.data_coverage?.sourcesUsed?.map((source) => (
                                        <span key={source} className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                                            ✓ {source}
                                        </span>
                                    ))}
                                    {selectedReport.data_coverage?.sourcesMissing?.map((source) => (
                                        <span key={source} className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                                            ✗ {source}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full min-h-[400px] rounded-xl border border-dashed border-border">
                            <FileText className="w-12 h-12 text-muted-foreground mb-4" />
                            <p className="text-muted-foreground">Select a report to view details</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
