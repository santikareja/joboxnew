'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2, ArrowRight, Building2, User, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

const onboardingSchema = z.object({
    full_name: z.string().min(2, 'Name must be at least 2 characters'),
    job_title: z.string().min(2, 'Job title is required'),
    organization_name: z.string().min(2, 'Organization name is required'),
})

type OnboardingData = z.infer<typeof onboardingSchema>

export default function OnboardingPage() {
    const router = useRouter()
    const [step, setStep] = useState(1)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const form = useForm<OnboardingData>({
        resolver: zodResolver(onboardingSchema),
        defaultValues: {
            full_name: '',
            job_title: '',
            organization_name: '',
        },
    })

    const { register, handleSubmit, formState: { errors }, watch, trigger } = form
    const fullName = watch('full_name')
    const jobTitle = watch('job_title')
    const orgName = watch('organization_name')

    const handleStep1Continue = async () => {
        const valid = await trigger(['full_name', 'job_title'])
        if (valid) {
            setStep(2)
        }
    }

    const handleComplete = async (data: OnboardingData) => {
        setIsSubmitting(true)
        try {
            const res = await fetch('/api/auth/onboarding', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            })

            const result = await res.json()

            if (!res.ok) {
                throw new Error(result.error || 'Failed to complete onboarding')
            }

            toast.success('Welcome to Joboxs!')
            setStep(3)

            setTimeout(() => {
                router.push('/dashboard')
                router.refresh()
            }, 2000)

        } catch (error: any) {
            console.error('Onboarding error:', error)
            toast.error(error.message || 'Something went wrong')
            setIsSubmitting(false)
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                {/* Progress */}
                <div className="flex items-center justify-center gap-2 mb-8">
                    {[1, 2, 3].map((s) => (
                        <div
                            key={s}
                            className={cn(
                                'w-3 h-3 rounded-full transition-all',
                                step >= s
                                    ? 'bg-blue-600 scale-100'
                                    : 'bg-slate-300 dark:bg-slate-600 scale-75'
                            )}
                        />
                    ))}
                </div>

                {/* Step 1: Personal Info */}
                {step === 1 && (
                    <Card className="border-0 shadow-xl">
                        <CardHeader className="text-center pb-2">
                            <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mx-auto mb-4">
                                <User className="w-8 h-8 text-blue-600" />
                            </div>
                            <CardTitle className="text-2xl">Welcome! Let's get started</CardTitle>
                            <CardDescription>Tell us a bit about yourself</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="full_name">Full Name</Label>
                                <Input
                                    id="full_name"
                                    placeholder="John Doe"
                                    {...register('full_name')}
                                    className={cn(errors.full_name && 'border-red-500')}
                                />
                                {errors.full_name && (
                                    <p className="text-xs text-red-500">{errors.full_name.message}</p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="job_title">Job Title</Label>
                                <Input
                                    id="job_title"
                                    placeholder="CEO, Manager, Developer..."
                                    {...register('job_title')}
                                    className={cn(errors.job_title && 'border-red-500')}
                                />
                                {errors.job_title && (
                                    <p className="text-xs text-red-500">{errors.job_title.message}</p>
                                )}
                            </div>

                            <Button
                                type="button"
                                className="w-full mt-6 gap-2"
                                onClick={handleStep1Continue}
                            >
                                Continue
                                <ArrowRight className="w-4 h-4" />
                            </Button>
                        </CardContent>
                    </Card>
                )}

                {/* Step 2: Organization */}
                {step === 2 && (
                    <Card className="border-0 shadow-xl">
                        <CardHeader className="text-center pb-2">
                            <div className="w-16 h-16 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center mx-auto mb-4">
                                <Building2 className="w-8 h-8 text-indigo-600" />
                            </div>
                            <CardTitle className="text-2xl">Create your organization</CardTitle>
                            <CardDescription>This is your virtual office</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="organization_name">Organization Name</Label>
                                <Input
                                    id="organization_name"
                                    placeholder="Acme Inc, My Startup..."
                                    {...register('organization_name')}
                                    className={cn(errors.organization_name && 'border-red-500')}
                                />
                                {errors.organization_name && (
                                    <p className="text-xs text-red-500">{errors.organization_name.message}</p>
                                )}
                            </div>

                            <p className="text-xs text-muted-foreground">
                                You'll be the admin of this organization. You can invite team members later from the dashboard.
                            </p>

                            <div className="flex gap-3 mt-6">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setStep(1)}
                                    className="flex-1"
                                >
                                    Back
                                </Button>
                                <Button
                                    type="button"
                                    className="flex-1 gap-2"
                                    onClick={handleSubmit(handleComplete)}
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Sparkles className="w-4 h-4" />
                                    )}
                                    {isSubmitting ? 'Creating...' : 'Get Started'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Step 3: Success */}
                {step === 3 && (
                    <Card className="border-0 shadow-xl">
                        <CardHeader className="text-center py-12">
                            <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-6">
                                <Sparkles className="w-10 h-10 text-green-600" />
                            </div>
                            <CardTitle className="text-2xl">Welcome to Joboxs, {fullName?.split(' ')[0]}!</CardTitle>
                            <CardDescription className="text-base mt-2">
                                {orgName} is ready. Redirecting to your dashboard...
                            </CardDescription>
                            <Loader2 className="w-6 h-6 animate-spin mx-auto mt-6 text-muted-foreground" />
                        </CardHeader>
                    </Card>
                )}
            </div>
        </div>
    )
}
