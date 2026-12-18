'use client';

import { useEffect, useRef, useState } from 'react';
import { Clock, Copy, Check, ExternalLink, RefreshCw, Sparkles } from 'lucide-react';
import { ensureSupabaseClient, supabase } from '@/lib/supabaseClient';
import type { ReviewLanguage } from '@/lib/reviewFallback';
import { TESCA_BRANCHES, type OwnerReplyTimingSuggestion } from '@/lib/reviewReplies';
import toast from '@/lib/toast';

export interface OwnerReplyPrefill {
  reviewerName: string;
  topic?: string;
  reviewSnippet?: string;
  nonce: number;
}

interface OwnerReplyGeneratorCardProps {
  prefill?: OwnerReplyPrefill | null;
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

export default function OwnerReplyGeneratorCard({ prefill }: OwnerReplyGeneratorCardProps) {
  const [reviewerName, setReviewerName] = useState('');
  const [branch, setBranch] = useState<string>('Sarthana');
  const [topic, setTopic] = useState('');
  const [reviewSnippet, setReviewSnippet] = useState('');
  const [language, setLanguage] = useState<ReviewLanguage>('en');
  const [generatedReply, setGeneratedReply] = useState('');
  const [waitSuggestion, setWaitSuggestion] = useState<OwnerReplyTimingSuggestion>({
    windowLabel: 'Wait 7 to 15 hours',
    tip: 'Same-day staggered replies help keep your Google Business Profile active naturally.',
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!prefill) return;
    setReviewerName(prefill.reviewerName);
    setTopic(prefill.topic || '');
    setReviewSnippet(prefill.reviewSnippet || '');
    nameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [prefill]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const currentBranchObj =
    TESCA_BRANCHES.find((b) => b.name === branch) || TESCA_BRANCHES[0];

  const handleGenerate = async (targetLang: ReviewLanguage = language) => {
    const cleanName = reviewerName.trim();
    if (!cleanName) {
      toast.error('Please enter the reviewer name first (e.g. Avadh).', 'Name Required');
      nameInputRef.current?.focus();
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsGenerating(true);
    setCopied(false);

    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/admin/generate-review-reply', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          reviewerName: cleanName,
          branch,
          topic: topic.trim(),
          reviewSnippet: reviewSnippet.trim(),
          language: targetLang,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate owner reply.');
      }

      setGeneratedReply(data.reply || '');
      if (data.waitSuggestion) {
        setWaitSuggestion(data.waitSuggestion);
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const msg = err instanceof Error ? err.message : 'Unable to generate reply.';
      toast.error(msg, 'Generation Failed');
    } finally {
      if (!controller.signal.aborted) {
        setIsGenerating(false);
      }
    }
  };

  const handleCopy = async () => {
    const text = generatedReply.trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Owner reply copied to clipboard', 'Copied');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Clipboard copy unavailable; please copy manually.', 'Copy Failed');
    }
  };

  return (
    <section className="bg-white border border-gray-100 rounded-2xl p-5 sm:p-6 shadow-soft space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-gray-100 pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full mb-1.5">
            <Sparkles className="h-3 w-3" />
            Admin Tool
          </div>
          <h2 className="text-lg font-extrabold text-gray-800 tracking-tight">
            Google Review Owner Reply Generator
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Generate varied owner replies by reviewer name (e.g. &ldquo;Thank you Avadh...&rdquo;) in English, Gujarati, or Hindi.
          </p>
        </div>

        <a
          href={currentBranchObj.reviewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-bold text-gray-700 transition-colors self-start sm:self-auto"
        >
          <span>Open {currentBranchObj.name} Reviews</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="owner-reply-name" className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                Reviewer Name *
              </label>
              <input
                ref={nameInputRef}
                id="owner-reply-name"
                type="text"
                maxLength={60}
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleGenerate();
                  }
                }}
                placeholder="e.g. Avadh"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-medium text-gray-800 focus:bg-white focus:border-primary outline-none min-h-[42px]"
              />
            </div>

            <div>
              <label htmlFor="owner-reply-branch" className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                Branch (Surat)
              </label>
              <select
                id="owner-reply-branch"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-medium text-gray-800 focus:bg-white focus:border-primary outline-none min-h-[42px]"
              >
                {TESCA_BRANCHES.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="owner-reply-topic" className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
              Course / Visa Topic (Optional)
            </label>
            <input
              id="owner-reply-topic"
              type="text"
              maxLength={80}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Spoken English, IELTS, Student Visa guidance"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-medium text-gray-800 focus:bg-white focus:border-primary outline-none min-h-[42px]"
            />
          </div>

          <div>
            <label htmlFor="owner-reply-snippet" className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
              Reviewer Comment Snippet (Optional)
            </label>
            <textarea
              id="owner-reply-snippet"
              rows={2}
              maxLength={400}
              value={reviewSnippet}
              onChange={(e) => setReviewSnippet(e.target.value)}
              placeholder="Paste key points from their review to customize the reply..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-medium text-gray-800 focus:bg-white focus:border-primary outline-none resize-none"
            />
          </div>

          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1.5">
              Reply Language
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'en', label: '🇬🇧 English' },
                  { id: 'gu', label: '🇮🇳 ગુજરાતી' },
                  { id: 'hi', label: '🇮🇳 हिन्दी' },
                ] as const
              ).map((opt) => {
                const active = language === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setLanguage(opt.id);
                      if (reviewerName.trim()) {
                        void handleGenerate(opt.id);
                      }
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer min-h-[40px] ${
                      active
                        ? 'bg-primary border-primary text-white shadow-soft'
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void handleGenerate()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-600 text-white text-xs font-bold shadow-soft transition-all cursor-pointer disabled:opacity-60 min-h-[42px]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>
              {isGenerating
                ? 'Generating Reply...'
                : generatedReply
                  ? 'Regenerate Variation'
                  : 'Generate Owner Reply'}
            </span>
          </button>
        </div>

        <div className="lg:col-span-6 flex flex-col justify-between space-y-3.5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-600">
                Generated Reply (Editable)
              </span>
              <button
                type="button"
                disabled={!generatedReply.trim()}
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Reply'}</span>
              </button>
            </div>

            <textarea
              rows={5}
              value={generatedReply}
              onChange={(e) => setGeneratedReply(e.target.value)}
              placeholder="Enter a name like 'Avadh' and click Generate Owner Reply..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-xs font-medium text-gray-800 leading-relaxed focus:bg-white focus:border-primary outline-none resize-none"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 space-y-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 text-amber-800">
              <Clock className="h-3.5 w-3.5" />
              <span>Recommended Random Reply Window: {waitSuggestion.windowLabel}</span>
            </p>
            <p className="text-[11px] text-amber-800/90 leading-relaxed">
              {waitSuggestion.tip}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
