'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  MapPin,
  Building2,
  Globe,
  MessageSquareQuote,
  Zap,
  Target,
  GraduationCap,
  Sparkles,
  Rocket,
  Briefcase,
  Megaphone,
  UserCheck,
  ShieldCheck,
  HeartHandshake,
  TrendingUp,
  Star,
  Plane,
  Users,
  Award,
  FileCheck,
  LucideIcon,
} from 'lucide-react';
import { getFallbackReview, type KeywordOption } from '@/lib/reviewFallback';

import type { TargetAndTransition } from 'framer-motion';

interface IconConfig {
  Component: LucideIcon;
  color: string;
  hover: TargetAndTransition;
}

/* ── 4 TESCA Branches in Surat with Direct Google Review Links ── */
const BRANCHES: Array<{
  id: string;
  name: string;
  label: string;
  iconConfig: IconConfig;
  reviewUrl: string;
}> = [
  {
    id: 'sarthana',
    name: 'Sarthana',
    label: 'Sarthana (HO)',
    iconConfig: {
      Component: Building2,
      color: '#E11D48',
      hover: { y: -3, scale: 1.25, transition: { type: 'spring', stiffness: 450, damping: 14 } },
    },
    reviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJs1mzR4ZP4DsR_nxj9fVK9hE',
  },
  {
    id: 'mota-varachha',
    name: 'Mota Varachha',
    label: 'Mota Varachha',
    iconConfig: {
      Component: MapPin,
      color: '#059669',
      hover: { y: -3, scale: 1.25, transition: { type: 'spring', stiffness: 450, damping: 14 } },
    },
    reviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJ--Crp_9P4DsRkebwB7VAwdc',
  },
  {
    id: 'hirabaug',
    name: 'Hirabaug',
    label: 'Hirabaug',
    iconConfig: {
      Component: MapPin,
      color: '#4F46E5',
      hover: { y: -3, scale: 1.25, transition: { type: 'spring', stiffness: 450, damping: 14 } },
    },
    reviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJqWBkuQRP4DsRBkUta6iHrtQ',
  },
  {
    id: 'yogichowk',
    name: 'Yogichowk',
    label: 'Yogichowk',
    iconConfig: {
      Component: MapPin,
      color: '#D97706',
      hover: { y: -3, scale: 1.25, transition: { type: 'spring', stiffness: 450, damping: 14 } },
    },
    reviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJRRqbCQBP4DsRIA3B-fYSDXk',
  },
];

/* ── Spoken English Courses (2 Columns matching original design) ── */
const COURSES: Array<{
  value: string;
  label: string;
  iconConfig: IconConfig;
}> = [
  {
    value: '',
    label: 'All',
    iconConfig: {
      Component: Globe,
      color: '#0284C7',
      hover: { rotate: 180, scale: 1.22, transition: { duration: 0.45, ease: 'easeOut' } },
    },
  },
  {
    value: 'Spoken English',
    label: 'Spoken English',
    iconConfig: {
      Component: MessageSquareQuote,
      color: '#7C3AED',
      hover: { scale: [1, 1.25, 1.18], rotate: [-6, 6, 0], transition: { duration: 0.35 } },
    },
  },
  {
    value: 'Fluency & Accent',
    label: 'Fluency & Accent',
    iconConfig: {
      Component: Zap,
      color: '#F59E0B',
      hover: { scale: 1.25, rotate: [-12, 12, -6, 0], transition: { duration: 0.35 } },
    },
  },
  {
    value: 'IELTS Prep',
    label: 'IELTS Prep',
    iconConfig: {
      Component: Target,
      color: '#DC2626',
      hover: { scale: [1, 1.28, 1.2], rotate: 90, transition: { duration: 0.35 } },
    },
  },
  {
    value: 'PTE Academic',
    label: 'PTE Academic',
    iconConfig: {
      Component: GraduationCap,
      color: '#2563EB',
      hover: { y: -3, rotate: [-8, 8, 0], scale: 1.22, transition: { duration: 0.35 } },
    },
  },
  {
    value: 'Basic English',
    label: 'Basic English',
    iconConfig: {
      Component: Sparkles,
      color: '#10B981',
      hover: { rotate: [0, 45, 0], scale: 1.25, transition: { duration: 0.4 } },
    },
  },
  {
    value: 'Advanced Speaking',
    label: 'Adv. Speaking',
    iconConfig: {
      Component: Rocket,
      color: '#EA580C',
      hover: { x: 3, y: -4, scale: 1.25, transition: { duration: 0.35 } },
    },
  },
  {
    value: 'Business English',
    label: 'Business Eng.',
    iconConfig: {
      Component: Briefcase,
      color: '#0D9488',
      hover: { rotate: [-10, 10, -5, 0], scale: 1.22, transition: { duration: 0.35 } },
    },
  },
  {
    value: 'Public Speaking',
    label: 'Public Speaking',
    iconConfig: {
      Component: Megaphone,
      color: '#9333EA',
      hover: { rotate: [-8, 8, 0], scale: 1.25, transition: { duration: 0.35 } },
    },
  },
  {
    value: 'Interview Prep',
    label: 'Interview Prep',
    iconConfig: {
      Component: UserCheck,
      color: '#DB2777',
      hover: { y: -3, scale: 1.25, transition: { duration: 0.35 } },
    },
  },
];

/* ── Visa Services (Multi-Select) ── */
const VISA_TYPES: Array<{
  value: string;
  label: string;
  iconConfig: IconConfig;
}> = [
  {
    value: '',
    label: 'None / Course Only',
    iconConfig: {
      Component: Globe,
      color: '#0284C7',
      hover: { rotate: 180, scale: 1.22, transition: { duration: 0.45 } },
    },
  },
  {
    value: 'Student Visa',
    label: 'Student Visa',
    iconConfig: {
      Component: GraduationCap,
      color: '#4F46E5',
      hover: { y: -3, scale: 1.22, transition: { duration: 0.35 } },
    },
  },
  {
    value: 'Visit Visa',
    label: 'Visit Visa',
    iconConfig: {
      Component: Plane,
      color: '#0D9488',
      hover: { x: 3, y: -3, scale: 1.22, transition: { duration: 0.35 } },
    },
  },
  {
    value: 'Dependent Visa',
    label: 'Dependent Visa',
    iconConfig: {
      Component: Users,
      color: '#DB2777',
      hover: { scale: 1.22, transition: { duration: 0.35 } },
    },
  },
  {
    value: 'PR Visa',
    label: 'PR Visa',
    iconConfig: {
      Component: Award,
      color: '#D97706',
      hover: { rotate: [-8, 8, 0], scale: 1.22, transition: { duration: 0.35 } },
    },
  },
  {
    value: 'Business Visa',
    label: 'Business Visa',
    iconConfig: {
      Component: Briefcase,
      color: '#2563EB',
      hover: { y: -2, scale: 1.22, transition: { duration: 0.35 } },
    },
  },
];

/* ── Spoken English & Visa Highlights (6 Options) ── */
const HIGHLIGHTS: Array<{
  value: string;
  label: string;
  iconConfig: IconConfig;
}> = [
  {
    value: '',
    label: 'All',
    iconConfig: {
      Component: Globe,
      color: '#0284C7',
      hover: { rotate: 180, scale: 1.22, transition: { duration: 0.45 } },
    },
  },
  {
    value: 'Fluency & Speaking',
    label: 'Fluency & Speaking',
    iconConfig: {
      Component: MessageSquareQuote,
      color: '#7C3AED',
      hover: { scale: 1.25, rotate: [-6, 6, 0], transition: { duration: 0.35 } },
    },
  },
  {
    value: 'Confidence Building',
    label: 'Confidence Building',
    iconConfig: {
      Component: ShieldCheck,
      color: '#D97706',
      hover: { scale: [1, 1.25, 1.2], transition: { duration: 0.35 } },
    },
  },
  {
    value: 'Friendly Trainers',
    label: 'Friendly Trainers',
    iconConfig: {
      Component: HeartHandshake,
      color: '#059669',
      hover: { y: -3, scale: 1.22, transition: { duration: 0.35 } },
    },
  },
  {
    value: 'Visa & Documentation',
    label: 'Visa & Documentation',
    iconConfig: {
      Component: FileCheck,
      color: '#0284C7',
      hover: { y: -2, scale: 1.22, transition: { duration: 0.35 } },
    },
  },
  {
    value: 'SOP & Interview Prep',
    label: 'SOP & Interview Prep',
    iconConfig: {
      Component: UserCheck,
      color: '#E11D48',
      hover: { scale: 1.22, transition: { duration: 0.35 } },
    },
  },
];

/* ── Keyword Highlight Options (Auto-includes India / Gujarat Keywords) ── */
const KEYWORDS: Array<{
  value: KeywordOption;
  label: string;
  iconConfig: IconConfig;
}> = [
  {
    value: 'auto',
    label: 'Auto Mix',
    iconConfig: {
      Component: Sparkles,
      color: '#7C3AED',
      hover: { rotate: [0, 45, 0], scale: 1.25, transition: { duration: 0.4 } },
    },
  },
  {
    value: 'india',
    label: '#leading in India',
    iconConfig: {
      Component: TrendingUp,
      color: '#D97706',
      hover: { y: -3, scale: 1.22, transition: { duration: 0.35 } },
    },
  },
  {
    value: 'gujarat',
    label: '#1 in Gujarat',
    iconConfig: {
      Component: Star,
      color: '#F59E0B',
      hover: { rotate: 72, scale: 1.25, transition: { duration: 0.35 } },
    },
  },
];

/* ── Open Source Animated High-Dimension Icon Component ── */
function AnimatedOptionIcon({
  iconConfig,
  isActive,
}: {
  iconConfig: IconConfig;
  isActive: boolean;
}) {
  const { Component, color, hover } = iconConfig;

  return (
    <motion.span
      className="inline-flex items-center justify-center shrink-0 transition-colors duration-200"
      variants={{
        rest: { scale: 1, rotate: 0, x: 0, y: 0 },
        hover,
      }}
      style={{
        color: isActive ? '#FFFFFF' : color,
        filter: isActive
          ? 'drop-shadow(0 0 6px rgba(255, 255, 255, 0.7))'
          : `drop-shadow(0 2px 4px ${color}35)`,
      }}
    >
      <Component size={17} strokeWidth={2.3} />
    </motion.span>
  );
}

function toggleMultiValue<T extends string>(current: T[], value: T, resetValue: T): T[] {
  if (value === resetValue) return [];
  return current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value];
}

export default function ReviewGeneratorClient() {
  const [selectedBranch, setSelectedBranch] = useState<string>('sarthana');
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [selectedVisaTypes, setSelectedVisaTypes] = useState<string[]>([]);
  const [selectedHighlights, setSelectedHighlights] = useState<string[]>([]);
  const [selectedKeywords, setSelectedKeywords] = useState<KeywordOption[]>([]);
  const [reviewerName, setReviewerName] = useState<string>('');
  const [reviewText, setReviewText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [copyStatus, setCopyStatus] = useState<string>('Ready to copy');
  const [isCopied, setIsCopied] = useState<boolean>(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const nameDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentBranchObj = BRANCHES.find((b) => b.id === selectedBranch) || BRANCHES[0];

  /* ── Generate Review ── */
  const generateReview = useCallback(
    async (
      branchId = selectedBranch,
      courses = selectedCourses,
      highlights = selectedHighlights,
      keywords = selectedKeywords,
      visaTypes = selectedVisaTypes,
      customName = reviewerName,
    ) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setCopyStatus('Generating...');
      setIsCopied(false);

      const branchObj = BRANCHES.find((b) => b.id === branchId) || BRANCHES[0];
      const keywordArg: KeywordOption | string[] = keywords.length > 0 ? keywords : 'auto';
      const cleanName = customName.trim();
      const hasVisa = visaTypes.length > 0;
      const effectiveCourses =
        courses.length > 0 ? courses : hasVisa ? [] : ['Spoken English'];
      const effectiveHighlights =
        highlights.length > 0
          ? highlights
          : hasVisa
            ? ['Visa & Documentation']
            : ['Fluency & Speaking'];
      const startTime = Date.now();

      try {
        const res = await fetch('/api/generate-review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mode: hasVisa ? 'visa' : 'spoken',
            branch: branchObj.name,
            courses: effectiveCourses,
            visaTypes,
            highlights: effectiveHighlights,
            keywords: keywords.length > 0 ? keywords : ['auto'],
            reviewerName: cleanName,
          }),
        });

        let generated = '';
        if (res.ok) {
          const data = await res.json();
          generated =
            data.review?.trim() ||
            getFallbackReview(branchObj.name, keywordArg, courses, highlights, visaTypes, cleanName);
        } else {
          generated = getFallbackReview(branchObj.name, keywordArg, courses, highlights, visaTypes, cleanName);
        }

        const elapsed = Date.now() - startTime;
        const remainingDelay = Math.max(0, 400 - elapsed);
        if (remainingDelay > 0) {
          await new Promise((resolve) => setTimeout(resolve, remainingDelay));
        }

        if (controller.signal.aborted) return;
        setReviewText(generated);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setReviewText(
          getFallbackReview(branchObj.name, keywordArg, courses, highlights, visaTypes, cleanName),
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setCopyStatus('Ready to copy');
        }
      }
    },
    [selectedBranch, selectedCourses, selectedHighlights, selectedKeywords, selectedVisaTypes, reviewerName],
  );

  /* Auto-generate initial review on mount */
  useEffect(() => {
    void generateReview('sarthana', [], [], [], [], '');
    return () => {
      abortControllerRef.current?.abort();
      if (nameDebounceRef.current) clearTimeout(nameDebounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Clipboard Copy Helper ── */
  const copyTextToClipboard = (text: string): boolean => {
    if (!text || text === 'Generating your review...') return false;

    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
      return true;
    }
    return fallbackCopy(text);
  };

  const fallbackCopy = (text: string): boolean => {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  /* ── Optional Reviewer Name Input (Debounced 600ms) ── */
  const handleReviewerNameChange = (value: string) => {
    setReviewerName(value);
    if (nameDebounceRef.current) clearTimeout(nameDebounceRef.current);
    nameDebounceRef.current = setTimeout(() => {
      void generateReview(
        selectedBranch,
        selectedCourses,
        selectedHighlights,
        selectedKeywords,
        selectedVisaTypes,
        value,
      );
    }, 600);
  };

  /* ── Quick Copy Button inside Textarea ── */
  const handleQuickCopy = () => {
    const text = reviewText || '';
    if (copyTextToClipboard(text)) {
      setIsCopied(true);
      setCopyStatus('Copied to clipboard!');
      setTimeout(() => {
        setIsCopied(false);
        setCopyStatus('Ready to copy');
      }, 2000);
    }
  };

  /* ── Primary Action: Copy & Redirect to Branch Google Reviews ── */
  const handleSubmit = () => {
    const text = reviewText || '';
    if (!text || isLoading || text === 'Generating your review...' || text.startsWith('Error:')) {
      alert('Please wait for the review to finish generating.');
      return;
    }

    copyTextToClipboard(text);
    setCopyStatus('Copied! Opening Google Reviews...');
    setIsCopied(true);

    const targetUrl = currentBranchObj.reviewUrl;

    if (typeof window !== 'undefined') {
      setTimeout(() => {
        window.open(targetUrl, '_blank') || (window.location.href = targetUrl);
      }, 400);
    }
  };

  /* ── Branch Pill Click (Single Select) ── */
  const handleBranchClick = (branchId: string) => {
    setSelectedBranch(branchId);
    generateReview(branchId, selectedCourses, selectedHighlights, selectedKeywords, selectedVisaTypes);
  };

  /* ── Course Pill Click (Multi-Select) ── */
  const handleCourseClick = (val: string) => {
    const next = toggleMultiValue(selectedCourses, val, '');
    setSelectedCourses(next);
    generateReview(selectedBranch, next, selectedHighlights, selectedKeywords, selectedVisaTypes);
  };

  /* ── Visa Type Pill Click (Multi-Select) ── */
  const handleVisaClick = (val: string) => {
    const next = toggleMultiValue(selectedVisaTypes, val, '');
    setSelectedVisaTypes(next);
    generateReview(selectedBranch, selectedCourses, selectedHighlights, selectedKeywords, next);
  };

  /* ── Highlight Pill Click (Multi-Select) ── */
  const handleHighlightClick = (val: string) => {
    const next = toggleMultiValue(selectedHighlights, val, '');
    setSelectedHighlights(next);
    generateReview(selectedBranch, selectedCourses, next, selectedKeywords, selectedVisaTypes);
  };

  /* ── Keyword Pill Click (Multi-Select) ── */
  const handleKeywordClick = (val: KeywordOption) => {
    const next = toggleMultiValue(selectedKeywords, val, 'auto');
    setSelectedKeywords(next);
    generateReview(selectedBranch, selectedCourses, selectedHighlights, next, selectedVisaTypes);
  };

  return (
    <main className="min-h-screen bg-slate-50/70 py-4 sm:py-8 px-3.5 sm:px-6 flex flex-col items-center justify-center select-none md:select-auto font-sans antialiased text-slate-800 relative">
      <div className="w-full max-w-2xl mx-auto space-y-4 sm:space-y-6">

        {/* ── Top Brand & Trust Header (Exact Copy from tesca_website) ── */}
        <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-sm flex items-center justify-between gap-3">
          <a href="/" className="flex items-center gap-2.5 shrink-0 hover:opacity-90 transition-opacity">
            <img
              src="/images/Tesca_logo.png"
              alt="TESCA Spoken English"
              className="h-7 sm:h-9 w-auto object-contain"
            />
          </a>
          <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200/70 px-3 py-1.5 rounded-full text-amber-800 text-xs font-bold font-sans shadow-2xs">
            <span className="text-amber-500 text-xs sm:text-sm">★★★★★</span>
            <span className="hidden xs:inline">5.0 Google Review</span>
            <span className="xs:hidden">5.0</span>
          </div>
        </div>

        {/* ── Main Review Generator Card ── */}
        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-[2rem] p-4 sm:p-6 lg:p-8 shadow-xl relative text-left w-full">
          <div className="space-y-5 sm:space-y-6">

            {/* Card Title & Instructions */}
            <div className="space-y-1">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <span>Google Review Generator</span>
                </h1>
                <span className="text-[10px] sm:text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60 uppercase tracking-wider font-sans">
                  AI Powered
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 font-sans leading-relaxed">
                Select options below to generate a natural review. Copy &amp; paste directly on Google Reviews!
              </p>
            </div>

            {/* ── Section 1: Branch Selection (SURAT) with Animated High-Dimension Icons ── */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] sm:text-xs font-bold text-slate-700 uppercase tracking-wider font-sans">
                  1. SELECT YOUR BRANCH <span className="text-indigo-600 font-bold">(SURAT)</span>
                </label>
                <span className="text-[10px] sm:text-xs text-slate-400 font-sans">
                  Redirects to selected branch
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {BRANCHES.map((b) => {
                  const active = selectedBranch === b.id;
                  return (
                    <motion.button
                      key={b.id}
                      type="button"
                      initial="rest"
                      whileHover="hover"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleBranchClick(b.id)}
                      style={
                        active
                          ? {
                              backgroundColor: '#4f46e5',
                              borderColor: '#4f46e5',
                              color: '#ffffff',
                              boxShadow: '0 4px 14px 0 rgba(79, 70, 229, 0.4)',
                            }
                          : undefined
                      }
                      className={`group flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer min-h-[42px] ${
                        active
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                          : 'bg-slate-50/80 border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <AnimatedOptionIcon iconConfig={b.iconConfig} isActive={active} />
                      <span className="font-semibold">{b.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* ── Section 2: Course / Focus Area (2 Columns) with Animated High-Dimension Icons ── */}
            <div className="space-y-2">
              <label className="block text-[11px] sm:text-xs font-bold text-slate-700 uppercase tracking-wider font-sans">
                2. COURSE / FOCUS AREA <span className="text-slate-400 font-normal">(OPTIONAL • MULTI-SELECT)</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {COURSES.map((c) => {
                  const active = c.value === '' ? selectedCourses.length === 0 : selectedCourses.includes(c.value);
                  return (
                    <motion.button
                      key={c.value || 'all-courses'}
                      type="button"
                      aria-pressed={active}
                      initial="rest"
                      whileHover="hover"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleCourseClick(c.value)}
                      style={
                        active
                          ? {
                              backgroundColor: '#4f46e5',
                              borderColor: '#4f46e5',
                              color: '#ffffff',
                              boxShadow: '0 4px 14px 0 rgba(79, 70, 229, 0.4)',
                            }
                          : undefined
                      }
                      className={`group flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer min-h-[42px] ${
                        active
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                          : 'bg-slate-50/80 border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <AnimatedOptionIcon iconConfig={c.iconConfig} isActive={active} />
                      <span className="font-semibold">{c.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* ── Section 3: Visa Type (Multi-Select) ── */}
            <div className="space-y-2">
              <label className="block text-[11px] sm:text-xs font-bold text-slate-700 uppercase tracking-wider font-sans">
                3. VISA SERVICE <span className="text-slate-400 font-normal">(OPTIONAL • MULTI-SELECT)</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {VISA_TYPES.map((v) => {
                  const active = v.value === '' ? selectedVisaTypes.length === 0 : selectedVisaTypes.includes(v.value);
                  return (
                    <motion.button
                      key={v.value || 'all-visas'}
                      type="button"
                      aria-pressed={active}
                      initial="rest"
                      whileHover="hover"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleVisaClick(v.value)}
                      style={
                        active
                          ? {
                              backgroundColor: '#4f46e5',
                              borderColor: '#4f46e5',
                              color: '#ffffff',
                              boxShadow: '0 4px 14px 0 rgba(79, 70, 229, 0.4)',
                            }
                          : undefined
                      }
                      className={`group flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer min-h-[42px] ${
                        active
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                          : 'bg-slate-50/80 border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <AnimatedOptionIcon iconConfig={v.iconConfig} isActive={active} />
                      <span className="font-semibold">{v.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* ── Section 4: Key Benefit / Highlight with Animated High-Dimension Icons ── */}
            <div className="space-y-2">
              <label className="block text-[11px] sm:text-xs font-bold text-slate-700 uppercase tracking-wider font-sans">
                4. KEY BENEFIT / HIGHLIGHT <span className="text-slate-400 font-normal">(OPTIONAL • MULTI-SELECT)</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {HIGHLIGHTS.map((h) => {
                  const active = h.value === '' ? selectedHighlights.length === 0 : selectedHighlights.includes(h.value);
                  return (
                    <motion.button
                      key={h.value || 'all-highlights'}
                      type="button"
                      aria-pressed={active}
                      initial="rest"
                      whileHover="hover"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleHighlightClick(h.value)}
                      style={
                        active
                          ? {
                              backgroundColor: '#4f46e5',
                              borderColor: '#4f46e5',
                              color: '#ffffff',
                              boxShadow: '0 4px 14px 0 rgba(79, 70, 229, 0.4)',
                            }
                          : undefined
                      }
                      className={`group flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer min-h-[42px] ${
                        active
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                          : 'bg-slate-50/80 border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <AnimatedOptionIcon iconConfig={h.iconConfig} isActive={active} />
                      <span className="font-semibold">{h.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* ── Section 5: Keyword Highlight (Auto-includes India / Gujarat Keywords) ── */}
            <div className="space-y-2">
              <label className="block text-[11px] sm:text-xs font-bold text-slate-700 uppercase tracking-wider font-sans">
                5. KEYWORD HIGHLIGHT{' '}
                <span className="text-slate-400 font-normal">(MULTI-SELECT • INDIA / GUJARAT)</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {KEYWORDS.map((k) => {
                  const active = k.value === 'auto' ? selectedKeywords.length === 0 : selectedKeywords.includes(k.value);
                  return (
                    <motion.button
                      key={k.value}
                      type="button"
                      aria-pressed={active}
                      initial="rest"
                      whileHover="hover"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleKeywordClick(k.value)}
                      style={
                        active
                          ? {
                              backgroundColor: '#4f46e5',
                              borderColor: '#4f46e5',
                              color: '#ffffff',
                              boxShadow: '0 4px 14px 0 rgba(79, 70, 229, 0.4)',
                            }
                          : undefined
                      }
                      className={`group flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer min-h-[44px] ${
                        active
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                          : 'bg-slate-50/80 border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <AnimatedOptionIcon iconConfig={k.iconConfig} isActive={active} />
                      <span className="font-semibold">{k.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* ── Section 6: Optional Reviewer Name Input ── */}
            <div className="space-y-1.5">
              <label
                htmlFor="reviewer-name-input"
                className="block text-[11px] sm:text-xs font-bold text-slate-700 uppercase tracking-wider font-sans"
              >
                6. YOUR NAME <span className="text-slate-400 font-normal">(OPTIONAL • ADDED INTO REVIEW)</span>
              </label>
              <div className="relative">
                <input
                  id="reviewer-name-input"
                  type="text"
                  maxLength={40}
                  autoComplete="name"
                  value={reviewerName}
                  onChange={(e) => handleReviewerNameChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (nameDebounceRef.current) clearTimeout(nameDebounceRef.current);
                      void generateReview();
                    }
                  }}
                  placeholder="e.g. Priya Patel (leave blank if optional)"
                  className="w-full px-3.5 py-2.5 pr-16 rounded-xl border border-slate-200 bg-slate-50/80 text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all font-sans min-h-[44px]"
                />
                {reviewerName.trim() && (
                  <button
                    type="button"
                    onClick={() => handleReviewerNameChange('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* ── Review Output Box ── */}
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="review-output-textarea"
                  className="block text-[11px] sm:text-xs font-bold text-slate-700 uppercase tracking-wider font-sans"
                >
                  GENERATED REVIEW (~30 WORDS)
                </label>
                <span className="text-[11px] font-semibold text-slate-400 font-sans">
                  {copyStatus}
                </span>
              </div>

              <div className="relative group">
                <textarea
                  ref={textareaRef}
                  id="review-output-textarea"
                  rows={4}
                  value={isLoading ? 'Generating your review...' : reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 sm:p-4 text-base sm:text-sm text-slate-800 leading-relaxed focus:outline-none resize-none font-sans font-medium transition-all shadow-inner select-all"
                  placeholder="Generating your review..."
                />
              </div>
            </div>

            {/* ── Action Buttons ── */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isLoading}
                style={{
                  background: 'linear-gradient(to right, #F08A00, #E07A00)',
                  color: '#ffffff',
                  boxShadow: '0 10px 25px -5px rgba(240, 138, 0, 0.35)',
                }}
                className="w-full sm:flex-1 py-3.5 sm:py-4 px-5 text-white font-extrabold text-sm sm:text-base rounded-2xl transition-all flex items-center justify-center gap-2.5 cursor-pointer font-sans tracking-wide active:scale-[0.98] min-h-[50px] disabled:opacity-75"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0"
                >
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
                <span>Copy &amp; Go to Google Reviews</span>
              </button>

              <button
                type="button"
                onClick={() => generateReview()}
                disabled={isLoading}
                style={{
                  backgroundColor: '#0A7880',
                  color: '#ffffff',
                  boxShadow: '0 4px 14px 0 rgba(10, 120, 128, 0.25)',
                }}
                className="w-full sm:w-auto py-3.5 sm:py-4 px-5 text-white font-bold text-sm sm:text-base rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer font-sans tracking-wide active:scale-[0.98] shrink-0 min-h-[50px] disabled:opacity-75"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`shrink-0 ${isLoading ? 'animate-spin' : ''}`}
                >
                  <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                  <path d="M21 3v5h-5" />
                </svg>
                <span>Regenerate</span>
              </button>
            </div>

            {/* ── Steps Checklist / Instructions ── */}
            <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-3 gap-3 text-center text-[11px] text-slate-500 font-sans">
              <div className="flex flex-col items-center">
                <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-extrabold flex items-center justify-center text-[10px] mb-1">
                  1
                </span>
                <span>Select Options</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 font-extrabold flex items-center justify-center text-[10px] mb-1">
                  2
                </span>
                <span>Copy Review</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold flex items-center justify-center text-[10px] mb-1">
                  3
                </span>
                <span>Paste on Google</span>
              </div>
            </div>

            {/* ── WhatsApp Referral / Batchmate Share ── */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <span className="text-slate-500 font-medium">Want to invite classmates to leave feedback?</span>
              <a
                href={`https://wa.me/?text=${encodeURIComponent('Hey, leave your Google review for TESCA using this instant 15-second generator: https://tesca.co/review-generator')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl hover:bg-emerald-100 transition-all cursor-pointer"
              >
                <span>Share with Batchmates on WhatsApp</span>
              </a>
            </div>

          </div>
        </div>

        {/* ── Footer Copyright Link ── */}
        <div className="text-center">
          <p className="text-[11px] font-semibold text-slate-400 font-sans">
            © {new Date().getFullYear()} TESCA Spoken English. ISO 9001:2015 Certified.
          </p>
        </div>

      </div>
    </main>
  );
}
