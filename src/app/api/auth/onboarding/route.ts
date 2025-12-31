import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient()

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { full_name, job_title, organization_name } = body

        if (!full_name || !organization_name) {
            return NextResponse.json({ error: 'Name and organization are required' }, { status: 400 })
        }

        // Create slug
        const slug = organization_name
            .toLowerCase()
            .replace(/\s+/g, '-')
            .replace(/[^a-z0-9-]/g, '')
            + '-' + Date.now().toString(36)

        // Create organization with owner_id (required by schema)
        const { data: org, error: orgError } = await supabase
            .from('organizations')
            .insert({
                name: organization_name,
                slug,
                owner_id: user.id, // Required field!
            })
            .select('id')
            .single()

        if (orgError) {
            console.error('Org creation error:', orgError)
            return NextResponse.json({
                error: 'Failed to create organization',
                details: orgError.message
            }, { status: 500 })
        }

        // Update profile
        const { error: profileError } = await supabase
            .from('profiles')
            .upsert({
                id: user.id,
                email: user.email,
                full_name,
                job_title: job_title || null,
                organization_id: org.id,
                onboarding_completed: true,
            })

        if (profileError) {
            console.error('Profile update error:', profileError)
            // Don't fail - org was created
        }

        // Add as org admin
        await supabase
            .from('organization_members')
            .upsert({
                org_id: org.id,
                user_id: user.id,
                role: 'admin',
            })

        // Update auth metadata
        await supabase.auth.updateUser({
            data: { full_name }
        })

        return NextResponse.json({
            success: true,
            organization: { id: org.id, name: organization_name }
        })

    } catch (error: any) {
        console.error('Onboarding error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
