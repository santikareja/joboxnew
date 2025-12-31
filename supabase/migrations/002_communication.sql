-- Phase 3: Communication Hub
-- Channels, DMs, Messages, PTT Transcripts, Async Updates, Notifications

-- ============================================================================
-- CHANNELS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    type TEXT NOT NULL DEFAULT 'general' CHECK (type IN ('general', 'team', 'project')),
    is_private BOOLEAN DEFAULT FALSE,
    created_by UUID NOT NULL REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_channels_org ON public.channels(org_id);
CREATE INDEX idx_channels_type ON public.channels(type);

-- ============================================================================
-- CHANNEL MEMBERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.channel_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    channel_id UUID NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(channel_id, user_id)
);

CREATE INDEX idx_channel_members_channel ON public.channel_members(channel_id);
CREATE INDEX idx_channel_members_user ON public.channel_members(user_id);

-- ============================================================================
-- DIRECT MESSAGES (Conversation metadata)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.direct_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    user1_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    user2_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(org_id, user1_id, user2_id),
    CHECK (user1_id < user2_id) -- Ensure consistent ordering
);

CREATE INDEX idx_dm_org ON public.direct_messages(org_id);
CREATE INDEX idx_dm_user1 ON public.direct_messages(user1_id);
CREATE INDEX idx_dm_user2 ON public.direct_messages(user2_id);

-- ============================================================================
-- MESSAGES (Unified for channels + DMs)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    channel_id UUID REFERENCES public.channels(id) ON DELETE CASCADE,
    dm_id UUID REFERENCES public.direct_messages(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    content TEXT,
    message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'ptt', 'system')),
    parent_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
    pinned BOOLEAN DEFAULT FALSE,
    edited_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    -- Must belong to either channel or DM, not both
    CHECK (
        (channel_id IS NOT NULL AND dm_id IS NULL) OR
        (channel_id IS NULL AND dm_id IS NOT NULL)
    )
);

CREATE INDEX idx_messages_channel ON public.messages(channel_id, created_at DESC);
CREATE INDEX idx_messages_dm ON public.messages(dm_id, created_at DESC);
CREATE INDEX idx_messages_user ON public.messages(user_id);
CREATE INDEX idx_messages_parent ON public.messages(parent_id);
CREATE INDEX idx_messages_pinned ON public.messages(channel_id, pinned) WHERE pinned = TRUE;

-- Full-text search index for message content
CREATE INDEX idx_messages_content_search ON public.messages USING gin(to_tsvector('english', content));

-- ============================================================================
-- PTT TRANSCRIPTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ptt_transcripts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
    audio_url TEXT NOT NULL,
    transcript_text TEXT,
    duration_sec NUMERIC(6,2),
    transcription_status TEXT DEFAULT 'pending' CHECK (transcription_status IN ('pending', 'processing', 'completed', 'failed')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ptt_message ON public.ptt_transcripts(message_id);
CREATE INDEX idx_ptt_status ON public.ptt_transcripts(transcription_status);

-- Full-text search index for transcripts
CREATE INDEX idx_ptt_transcript_search ON public.ptt_transcripts USING gin(to_tsvector('english', transcript_text));

-- ============================================================================
-- ASYNC UPDATES (Daily standups replacement)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.async_updates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    done_text TEXT, -- What did you do?
    blockers_text TEXT, -- Any blockers?
    plans_text TEXT, -- Plans for tomorrow?
    update_type TEXT DEFAULT 'text' CHECK (update_type IN ('text', 'voice')),
    ptt_transcript_id UUID REFERENCES public.ptt_transcripts(id) ON DELETE SET NULL,
    update_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(org_id, user_id, update_date) -- One update per user per day
);

CREATE INDEX idx_async_updates_org ON public.async_updates(org_id, update_date DESC);
CREATE INDEX idx_async_updates_user ON public.async_updates(user_id);

-- ============================================================================
-- NOTIFICATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('mention', 'dm', 'channel_invite', 'task_assigned', 'system')),
    title TEXT NOT NULL,
    body TEXT,
    data JSONB DEFAULT '{}',
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON public.notifications(user_id, read, created_at DESC);
CREATE INDEX idx_notifications_unread ON public.notifications(user_id, created_at DESC) WHERE read = FALSE;

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

-- Channels RLS
ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view channels in their org"
    ON public.channels FOR SELECT
    USING (
        org_id IN (
            SELECT org_id FROM public.organization_members WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create channels in their org"
    ON public.channels FOR INSERT
    WITH CHECK (
        org_id IN (
            SELECT org_id FROM public.organization_members WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Channel creators and admins can update"
    ON public.channels FOR UPDATE
    USING (
        created_by = auth.uid() OR
        org_id IN (
            SELECT org_id FROM public.organization_members 
            WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
        )
    );

-- Channel Members RLS
ALTER TABLE public.channel_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view channel members if in same org"
    ON public.channel_members FOR SELECT
    USING (
        channel_id IN (
            SELECT id FROM public.channels WHERE org_id IN (
                SELECT org_id FROM public.organization_members WHERE user_id = auth.uid()
            )
        )
    );

CREATE POLICY "Users can join public channels"
    ON public.channel_members FOR INSERT
    WITH CHECK (
        user_id = auth.uid() AND
        channel_id IN (
            SELECT id FROM public.channels 
            WHERE is_private = FALSE AND org_id IN (
                SELECT org_id FROM public.organization_members WHERE user_id = auth.uid()
            )
        )
    );

-- Direct Messages RLS
ALTER TABLE public.direct_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their DMs"
    ON public.direct_messages FOR SELECT
    USING (user1_id = auth.uid() OR user2_id = auth.uid());

CREATE POLICY "Users can create DMs"
    ON public.direct_messages FOR INSERT
    WITH CHECK (user1_id = auth.uid() OR user2_id = auth.uid());

-- Messages RLS
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages in their channels"
    ON public.messages FOR SELECT
    USING (
        -- Channel messages
        (channel_id IN (
            SELECT channel_id FROM public.channel_members WHERE user_id = auth.uid()
        )) OR
        -- OR public channels in their org
        (channel_id IN (
            SELECT id FROM public.channels 
            WHERE is_private = FALSE AND org_id IN (
                SELECT org_id FROM public.organization_members WHERE user_id = auth.uid()
            )
        )) OR
        -- DM messages
        (dm_id IN (
            SELECT id FROM public.direct_messages 
            WHERE user1_id = auth.uid() OR user2_id = auth.uid()
        ))
    );

CREATE POLICY "Users can send messages"
    ON public.messages FOR INSERT
    WITH CHECK (
        user_id = auth.uid() AND (
            -- To channels they're in or public channels
            (channel_id IN (
                SELECT channel_id FROM public.channel_members WHERE user_id = auth.uid()
            ) OR channel_id IN (
                SELECT id FROM public.channels 
                WHERE is_private = FALSE AND org_id IN (
                    SELECT org_id FROM public.organization_members WHERE user_id = auth.uid()
                )
            )) OR
            -- Or to DMs they're part of
            (dm_id IN (
                SELECT id FROM public.direct_messages 
                WHERE user1_id = auth.uid() OR user2_id = auth.uid()
            ))
        )
    );

CREATE POLICY "Users can update their own messages"
    ON public.messages FOR UPDATE
    USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own messages"
    ON public.messages FOR DELETE
    USING (user_id = auth.uid());

-- PTT Transcripts RLS
ALTER TABLE public.ptt_transcripts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view transcripts for visible messages"
    ON public.ptt_transcripts FOR SELECT
    USING (
        message_id IN (SELECT id FROM public.messages)
    );

CREATE POLICY "Users can create transcripts for their messages"
    ON public.ptt_transcripts FOR INSERT
    WITH CHECK (
        message_id IN (SELECT id FROM public.messages WHERE user_id = auth.uid())
    );

-- Async Updates RLS
ALTER TABLE public.async_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view updates in their org"
    ON public.async_updates FOR SELECT
    USING (
        org_id IN (
            SELECT org_id FROM public.organization_members WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create their own updates"
    ON public.async_updates FOR INSERT
    WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own updates"
    ON public.async_updates FOR UPDATE
    USING (user_id = auth.uid());

-- Notifications RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their notifications"
    ON public.notifications FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Users can mark their notifications as read"
    ON public.notifications FOR UPDATE
    USING (user_id = auth.uid());

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Get or create DM conversation
CREATE OR REPLACE FUNCTION get_or_create_dm(p_org_id UUID, p_user1 UUID, p_user2 UUID)
RETURNS UUID AS $$
DECLARE
    v_dm_id UUID;
    v_sorted_user1 UUID;
    v_sorted_user2 UUID;
BEGIN
    -- Ensure consistent ordering
    IF p_user1 < p_user2 THEN
        v_sorted_user1 := p_user1;
        v_sorted_user2 := p_user2;
    ELSE
        v_sorted_user1 := p_user2;
        v_sorted_user2 := p_user1;
    END IF;

    -- Try to find existing DM
    SELECT id INTO v_dm_id
    FROM public.direct_messages
    WHERE org_id = p_org_id 
      AND user1_id = v_sorted_user1 
      AND user2_id = v_sorted_user2;

    -- Create if not exists
    IF v_dm_id IS NULL THEN
        INSERT INTO public.direct_messages (org_id, user1_id, user2_id)
        VALUES (p_org_id, v_sorted_user1, v_sorted_user2)
        RETURNING id INTO v_dm_id;
    END IF;

    RETURN v_dm_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Search messages and transcripts
CREATE OR REPLACE FUNCTION search_messages(
    p_org_id UUID,
    p_query TEXT,
    p_channel_id UUID DEFAULT NULL,
    p_user_id UUID DEFAULT NULL,
    p_limit INT DEFAULT 50
)
RETURNS TABLE (
    message_id UUID,
    channel_id UUID,
    dm_id UUID,
    user_id UUID,
    content TEXT,
    message_type TEXT,
    transcript_text TEXT,
    created_at TIMESTAMPTZ,
    rank REAL
) AS $$
BEGIN
    RETURN QUERY
    WITH search_results AS (
        SELECT 
            m.id,
            m.channel_id,
            m.dm_id,
            m.user_id,
            m.content,
            m.message_type,
            pt.transcript_text,
            m.created_at,
            GREATEST(
                ts_rank(to_tsvector('english', COALESCE(m.content, '')), plainto_tsquery('english', p_query)),
                ts_rank(to_tsvector('english', COALESCE(pt.transcript_text, '')), plainto_tsquery('english', p_query))
            ) as rank
        FROM public.messages m
        LEFT JOIN public.ptt_transcripts pt ON pt.message_id = m.id
        LEFT JOIN public.channels c ON c.id = m.channel_id
        WHERE 
            -- Org filter via channel
            (c.org_id = p_org_id OR m.dm_id IS NOT NULL)
            -- Optional channel filter
            AND (p_channel_id IS NULL OR m.channel_id = p_channel_id)
            -- Optional user filter
            AND (p_user_id IS NULL OR m.user_id = p_user_id)
            -- Search in content or transcript
            AND (
                to_tsvector('english', COALESCE(m.content, '')) @@ plainto_tsquery('english', p_query)
                OR to_tsvector('english', COALESCE(pt.transcript_text, '')) @@ plainto_tsquery('english', p_query)
            )
    )
    SELECT * FROM search_results
    ORDER BY rank DESC, created_at DESC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Create default #general channel for org
CREATE OR REPLACE FUNCTION create_default_channel()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.channels (org_id, name, type, created_by)
    VALUES (NEW.id, 'general', 'general', NEW.owner_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to create #general when org is created
DROP TRIGGER IF EXISTS on_org_created_create_channel ON public.organizations;
CREATE TRIGGER on_org_created_create_channel
    AFTER INSERT ON public.organizations
    FOR EACH ROW
    EXECUTE FUNCTION create_default_channel();
