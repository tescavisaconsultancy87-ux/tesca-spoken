'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Link2,
  RefreshCw,
  Send,
  Share2,
  Unlink,
} from 'lucide-react';
import { ensureSupabaseClient, supabase } from '@/lib/supabaseClient';
import toast from '@/lib/toast';

interface LinkedInConnection {
  status: 'connected' | 'reauth_required' | 'disconnected' | string;
  memberName?: string | null;
  memberUrn?: string | null;
  memberPicture?: string | null;
  scopes?: string | null;
  expiresAt?: string | null;
  hasRefreshToken?: boolean;
  lastPublishedAt?: string | null;
  lastError?: string | null;
  connectedAt?: string | null;
}

interface ShareRecord {
  id: number;
  blog_id: string;
  status: string;
  external_post_id?: string | null;
  post_url?: string | null;
  published_at?: string | null;
  error_message?: string | null;
  updated_at: string;
  blog_posts?: {
    title?: string | null;
    slug?: string | null;
    created_at?: string | null;
    category?: string | null;
  } | null;
}

interface PublishedBlogOption {
  id: string;
  slug: string;
  title: string;
  category?: string | null;
  created_at: string;
}

interface LinkedInStatusResponse {
  configured: boolean;
  migrationPending?: boolean;
  missingEnv: string[];
  redirectUri: string;
  siteUrl?: string;
  connection: LinkedInConnection;
  recentShares: ShareRecord[];
  publishedBlogs: PublishedBlogOption[];
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  await ensureSupabaseClient();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (supabase) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }
  }
  return headers;
}

export default function AdminLinkedInPage() {
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [selectedBlogId, setSelectedBlogId] = useState('');
  const [bannerInfo, setBannerInfo] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );
  const [summary, setSummary] = useState<LinkedInStatusResponse>({
    configured: false,
    migrationPending: false,
    missingEnv: [],
    redirectUri: 'https://tesca.co/api/linkedin/callback',
    connection: { status: 'disconnected' },
    recentShares: [],
    publishedBlogs: [],
  });

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/linkedin/status', {
        headers,
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to load LinkedIn status.');
      }
      setSummary(data);
      if (data.publishedBlogs?.length > 0) {
        setSelectedBlogId((prev) => prev || data.publishedBlogs[0].id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load LinkedIn status.';
      toast.error(msg, 'LinkedIn Status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const liConnected = params.get('li_connected') === '1';
      const liName = params.get('li_name') || '';
      const liError = params.get('li_error') || '';

      if (liConnected) {
        setBannerInfo({
          type: 'success',
          message: `Connected LinkedIn profile successfully${liName ? ` (${liName})` : ''}. Newly published blogs will now auto-post to your LinkedIn feed.`,
        });
      } else if (liError) {
        setBannerInfo({ type: 'error', message: liError });
      }
    }
    void loadStatus();
  }, [loadStatus]);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const headers = await getAuthHeaders();
      const returnPath =
        typeof window !== 'undefined' && window.location.pathname === '/linkedin'
          ? '/linkedin'
          : '/admin/linkedin';
      const res = await fetch('/api/linkedin/connect', {
        method: 'POST',
        headers,
        body: JSON.stringify({ returnPath }),
      });
      const data = await res.json();
      if (!res.ok || !data.authUrl) {
        throw new Error(data.error || 'Unable to initiate LinkedIn authorization.');
      }
      window.location.href = data.authUrl;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to connect LinkedIn.';
      toast.error(msg, 'Connect Failed');
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (
      !window.confirm(
        'Disconnect your personal LinkedIn profile from TESCA automatic blog sharing?',
      )
    ) {
      return;
    }
    setDisconnecting(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/linkedin/disconnect', {
        method: 'POST',
        headers,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to disconnect LinkedIn.');
      }
      toast.success('LinkedIn account disconnected.', 'Disconnected');
      await loadStatus();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to disconnect LinkedIn.';
      toast.error(msg, 'Error');
    } finally {
      setDisconnecting(false);
    }
  };

  const handleManualPublish = async () => {
    if (!selectedBlogId) return;
    if (
      !window.confirm(
        'Publish the selected blog post live to your connected personal LinkedIn profile?',
      )
    ) {
      return;
    }
    setPublishing(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/linkedin/publish', {
        method: 'POST',
        headers,
        body: JSON.stringify({ blogId: selectedBlogId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to publish blog to LinkedIn.');
      }
      if (data.skipped) {
        toast.info(
          `Already shared previously (${data.externalPostId || 'published'}).`,
          'Duplicate Prevented',
        );
      } else {
        toast.success(
          `Published live to LinkedIn!${data.externalPostId ? ` (${data.externalPostId})` : ''}`,
          'LinkedIn Shared',
        );
      }
      await loadStatus();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to publish blog to LinkedIn.';
      toast.error(msg, 'Publish Failed');
      await loadStatus();
    } finally {
      setPublishing(false);
    }
  };

  const conn = summary.connection || { status: 'disconnected' };
  const isConnected = conn.status === 'connected';
  const isReauthRequired = conn.status === 'reauth_required';

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 min-w-0">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2.5">
            <Share2 className="h-6 w-6 text-indigo-600 shrink-0" />
            <span className="truncate">LinkedIn Auto-Publishing</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Automatically shares newly published and daily auto-generated blogs to your personal LinkedIn feed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/admin/blog"
            className="px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 transition-colors"
          >
            Manage Blogs
          </Link>
          <button
            type="button"
            onClick={() => void loadStatus()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {bannerInfo && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-start gap-2.5 ${
            bannerInfo.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {bannerInfo.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{bannerInfo.message}</span>
        </div>
      )}

      {!loading && summary.migrationPending && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 text-xs space-y-1">
          <p className="font-bold">Supabase Migration Pending</p>
          <p>
            Run <code className="px-1.5 py-0.5 bg-amber-100 rounded font-mono">supabase/linkedin_integration_migration.sql</code> in the Supabase SQL Editor to create <code className="font-mono">linkedin_connections</code> and <code className="font-mono">blog_social_shares</code>.
          </p>
        </div>
      )}

      {!loading && !summary.configured && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 text-xs space-y-1.5">
          <p className="font-bold">Server Environment Variables Pending</p>
          <p>
            Configure these secrets in <code className="font-mono">.env</code> / Cloudflare Workers before connecting:
            <code className="ml-1.5 px-1.5 py-0.5 bg-amber-100 rounded font-mono">
              {summary.missingEnv.join(', ')}
            </code>
          </p>
          <p className="text-[11px] text-amber-800">
            Authorized OAuth Redirect URI: <code className="font-mono">{summary.redirectUri}</code>
          </p>
        </div>
      )}

      {isReauthRequired && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs space-y-1">
          <p className="font-bold">LinkedIn Reauthorization Required</p>
          <p>
            Your 60-day LinkedIn access token has expired or was revoked. Automated sharing is paused until you reconnect below.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start min-w-0">
        {/* Connection Card */}
        <section className="xl:col-span-5 min-w-0 w-full bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900">Connection Status</h2>
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide ${
                isConnected
                  ? 'bg-emerald-100 text-emerald-700'
                  : isReauthRequired
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-gray-100 text-gray-600'
              }`}
            >
              {isConnected ? 'Connected' : isReauthRequired ? 'Reauth Required' : 'Disconnected'}
            </span>
          </div>

          {conn.memberName ? (
            <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-gray-50 border border-gray-200/80">
              {conn.memberPicture ? (
                <img
                  src={conn.memberPicture}
                  alt={conn.memberName}
                  className="w-12 h-12 rounded-full object-cover border border-gray-200 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-base shrink-0">
                  {String(conn.memberName).slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold text-gray-900 truncate">{conn.memberName}</p>
                <p className="text-[11px] text-gray-500 font-mono truncate">{conn.memberUrn}</p>
                <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                  Scopes: {conn.scopes || 'openid profile w_member_social'}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-500 leading-relaxed">
              No personal LinkedIn profile is currently linked. Click Connect below to authorize with LinkedIn OAuth 2.0.
            </p>
          )}

          <dl className="grid grid-cols-1 gap-2.5 text-xs border-t border-gray-100 pt-4">
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">Token Expires</dt>
              <dd className="font-semibold text-gray-800">
                {conn.expiresAt ? new Date(conn.expiresAt).toLocaleString('en-IN') : '—'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">Refresh Token</dt>
              <dd className="font-semibold text-gray-800">
                {conn.hasRefreshToken ? 'Active (Programmatic)' : 'Not Issued (60-Day Reauth)'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">Last Successful Post</dt>
              <dd className="font-semibold text-gray-800">
                {conn.lastPublishedAt ? new Date(conn.lastPublishedAt).toLocaleString('en-IN') : 'Never'}
              </dd>
            </div>
            {conn.lastError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
                <strong>Last Error:</strong> {conn.lastError}
              </div>
            )}
          </dl>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleConnect}
              disabled={connecting || !summary.configured || summary.migrationPending}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>
                {connecting
                  ? 'Redirecting...'
                  : isConnected
                    ? 'Reconnect LinkedIn'
                    : isReauthRequired
                      ? 'Reauthorize LinkedIn'
                      : 'Connect LinkedIn'}
              </span>
            </button>

            {(isConnected || isReauthRequired) && (
              <button
                type="button"
                onClick={handleDisconnect}
                disabled={disconnecting}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer disabled:opacity-50 transition-colors"
              >
                <Unlink className="h-3.5 w-3.5" />
                <span>{disconnecting ? 'Disconnecting...' : 'Disconnect'}</span>
              </button>
            )}
          </div>
        </section>

        {/* Manual Publish & Share History */}
        <section className="xl:col-span-7 min-w-0 w-full space-y-6">
          <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 min-w-0">
            <div>
              <h2 className="text-base font-bold text-gray-900">Manual Publish</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Share any published blog post to LinkedIn immediately. Duplicate shares for the same blog are automatically prevented.
              </p>
            </div>

            <div className="flex flex-col md:flex-row md:items-center gap-3 min-w-0">
              <select
                value={selectedBlogId}
                onChange={(e) => setSelectedBlogId(e.target.value)}
                disabled={summary.publishedBlogs.length === 0}
                className="w-full min-w-0 md:flex-1 max-w-full truncate px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {summary.publishedBlogs.length === 0 ? (
                  <option value="">No published blog posts found</option>
                ) : (
                  summary.publishedBlogs.map((b) => (
                    <option key={b.id} value={b.id}>
                      [{new Date(b.created_at).toLocaleDateString('en-IN')}] {b.title}
                    </option>
                  ))
                )}
              </select>

              <button
                type="button"
                onClick={handleManualPublish}
                disabled={!isConnected || !selectedBlogId || publishing}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer transition-colors shrink-0 whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{publishing ? 'Publishing...' : 'Publish to LinkedIn'}</span>
              </button>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 min-w-0">
            <h2 className="text-base font-bold text-gray-900">Recent LinkedIn Share Log</h2>
            {summary.recentShares.length === 0 ? (
              <p className="text-xs text-gray-500">No LinkedIn shares recorded yet.</p>
            ) : (
              <div className="w-full overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 text-[10px] uppercase tracking-wider text-gray-500">
                      <th className="py-2.5 pr-4">Blog Post</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 pr-4">Post ID / Error</th>
                      <th className="py-2.5">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {summary.recentShares.map((s) => (
                      <tr key={s.id}>
                        <td className="py-3 pr-4 font-semibold text-gray-800 max-w-xs truncate">
                          {s.post_url ? (
                            <a
                              href={s.post_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 hover:text-indigo-600"
                            >
                              <span className="truncate">{s.blog_posts?.title || s.blog_id}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          ) : (
                            s.blog_posts?.title || s.blog_id
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              s.status === 'published'
                                ? 'bg-emerald-100 text-emerald-700'
                                : s.status === 'failed' || s.status === 'reauth_required'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-[11px] text-gray-600 max-w-xs truncate">
                          {s.external_post_id || s.error_message || '—'}
                        </td>
                        <td className="py-3 text-[11px] text-gray-500 whitespace-nowrap">
                          {new Date(s.published_at || s.updated_at).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
