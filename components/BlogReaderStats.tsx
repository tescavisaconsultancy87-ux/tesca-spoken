'use client';

import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, ensureSupabaseClient } from '@/lib/supabaseClient';

const PRESENCE_CHANNEL = 'tesca-blog-live-readers';

function getPresenceCounts(state: Record<string, Array<{ slug?: string }>>): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const entries of Object.values(state)) {
    for (const entry of entries) {
      if (entry?.slug) {
        counts[entry.slug] = (counts[entry.slug] || 0) + 1;
      }
    }
  }
  return counts;
}

/**
 * Subscribes to live reader presence across all blog slugs (for /blog listing cards).
 */
export function useLiveBlogReaders(): Record<string, number> {
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    let active = true;
    let channel: RealtimeChannel | null = null;

    async function subscribe() {
      const client = (await ensureSupabaseClient()) || supabase;
      if (!client || !active) return;

      const ch = client.channel(PRESENCE_CHANNEL);
      channel = ch;
      ch
        .on('presence', { event: 'sync' }, () => {
          if (!active) return;
          setCounts(getPresenceCounts(ch.presenceState() as Record<string, Array<{ slug?: string }>>));
        })
        .subscribe();
    }

    subscribe();

    return () => {
      active = false;
      if (channel) {
        channel.unsubscribe();
      }
    };
  }, []);

  return counts;
}

interface BlogReaderStatsProps {
  slug: string;
  initialViews?: number;
  trackView?: boolean;
  liveCountOverride?: number;
  compact?: boolean;
}

export default function BlogReaderStats({
  slug,
  initialViews = 0,
  trackView = false,
  liveCountOverride,
  compact = false,
}: BlogReaderStatsProps) {
  const [views, setViews] = useState<number>(initialViews);
  const [liveReaders, setLiveReaders] = useState<number>(trackView ? 1 : 0);

  useEffect(() => {
    setViews((prev) => Math.max(prev, initialViews));
  }, [initialViews]);

  // Increment & fetch real-time DB view count when viewing an article
  useEffect(() => {
    if (!trackView || !slug) return;
    let active = true;

    async function recordAndSyncView() {
      const storageKey = `tesca_blog_viewed_${slug}`;
      let alreadyViewed = false;
      try {
        alreadyViewed = sessionStorage.getItem(storageKey) === '1';
      } catch {
        // Ignore storage restrictions
      }

      try {
        const res = await fetch(`/api/blogs/${encodeURIComponent(slug)}/view`, {
          method: alreadyViewed ? 'GET' : 'POST',
          cache: 'no-store',
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (typeof data.views === 'number') {
          setViews(data.views);
        }
        if (!alreadyViewed) {
          try {
            sessionStorage.setItem(storageKey, '1');
          } catch {
            // Ignore storage restrictions
          }
        }
      } catch {
        // Non-fatal
      }
    }

    recordAndSyncView();
    return () => {
      active = false;
    };
  }, [slug, trackView]);

  // Join Supabase Realtime Presence on article page for live concurrent reader count
  useEffect(() => {
    if (!trackView || !slug) return;
    let active = true;
    let channel: RealtimeChannel | null = null;

    async function joinPresence() {
      const client = (await ensureSupabaseClient()) || supabase;
      if (!client || !active) return;

      const visitorKey =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;

      const ch = client.channel(PRESENCE_CHANNEL, {
        config: { presence: { key: visitorKey } },
      });
      channel = ch;

      ch
        .on('presence', { event: 'sync' }, () => {
          if (!active) return;
          const counts = getPresenceCounts(ch.presenceState() as Record<string, Array<{ slug?: string }>>);
          setLiveReaders(Math.max(1, counts[slug] || 1));
        })
        .subscribe(async (status: string) => {
          if (status === 'SUBSCRIBED' && active) {
            await ch.track({ slug, joinedAt: Date.now() });
          }
        });
    }

    joinPresence();

    return () => {
      active = false;
      if (channel) {
        channel.untrack().catch(() => {});
        channel.unsubscribe();
      }
    };
  }, [slug, trackView]);

  const activeNow = liveCountOverride !== undefined ? liveCountOverride : liveReaders;

  if (compact) {
    return (
      <span className="inline-flex items-center gap-2 text-[10px] font-semibold text-ink-muted">
        <span className="inline-flex items-center gap-1" title="Total reads">
          <Eye className="h-3 w-3" />
          {views}
        </span>
        {activeNow > 0 && (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/80 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700"
            title="Live readers right now"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {activeNow} live
          </span>
        )}
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-2.5 flex-wrap">
      <span className="inline-flex items-center gap-1.5 text-sm text-ink-muted font-medium">
        <Eye className="h-4 w-4" />
        {views} {views === 1 ? 'read' : 'reads'}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
        {activeNow} {activeNow === 1 ? 'reader' : 'readers'} live now
      </span>
    </div>
  );
}
