import { NextResponse } from 'next/server';
import {
  getFallbackReview,
  normalizeKeyword,
  normalizeReviewLanguage,
  resolveKeywordTarget,
  type ReviewLanguage,
} from '@/lib/reviewFallback';

const GROQ_API_KEY = process.env.GROQ_API_KEY || '';

const DESI_VISA_PERSONAS = [
  'A student or applicant from Surat who appreciated thorough documentation checks, clear eligibility advice, and transparent timelines (clean, natural professional English).',
  'A parent or family applicant pleased with how politely and systematically counsellors handled visit, dependent, or PR paperwork and interview prep (warm, respectful professional English).',
  'A business or working professional applying for a business, PR, or visit visa who valued accurate filing, honest guidance, and prompt WhatsApp updates (crisp, credible English).',
  'A student who prepared for IELTS/PTE and also filed their visa at the same TESCA branch, happy with smooth coordination between trainers and visa counsellors (polished English).',
  'A Surat client writing in mostly clear professional English with a subtle 30% Indian/Gujarati warmth (e.g. "sir and ma\'am", "step by step", "tension-free", or one brief touch like "bahu j helpful").',
];

const DESI_SPOKEN_PERSONAS = [
  'A working professional in Surat who needed stronger workplace and presentation English, appreciating structured practice and constructive trainer feedback (clean, natural professional English).',
  'A university student preparing for job interviews who appreciated mock interviews, group discussions, and steady fluency improvement (clear, natural professional English).',
  'A student who previously struggled with hesitation and stage fear, relieved by practical speaking sessions from day one rather than rote grammar (polished, natural Indian English).',
  'A student referred by a friend or colleague who values small batches, individual attention, and honest feedback (articulate, grounded English).',
  'A business owner or graduate improving client communication who appreciated patient mentors and a comfortable classroom atmosphere (crisp, genuine English).',
  'A Surat student writing in mostly clear professional English with a subtle 30% Indian/Hinglish warmth (e.g. "sir and ma\'am", "first attempt", "no tension", or one brief natural Hindi touch like "bahot helpful").',
  'A Surat student writing in mostly clear professional English with a subtle 30% Gujarati warmth (e.g. "sir and ma\'am", "step by step", or one brief natural Gujlish phrase like "bahu j saras" or "koi tension vagar").',
];

// Rate Limiting: 25 requests per 10 minutes per IP
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 25;
const ipRequestHistory = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = ipRequestHistory.get(ip) || [];
  const recent = timestamps.filter((time) => now - time < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    ipRequestHistory.set(ip, recent);
    return true;
  }

  recent.push(now);
  ipRequestHistory.set(ip, recent);

  if (ipRequestHistory.size > 2000) {
    for (const [key, times] of ipRequestHistory.entries()) {
      const active = times.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
      if (active.length === 0) {
        ipRequestHistory.delete(key);
      } else {
        ipRequestHistory.set(key, active);
      }
    }
  }

  return false;
}

function sanitize(str: unknown, maxLen = 60): string {
  if (typeof str !== 'string') return '';
  return str
    .trim()
    .substring(0, maxLen)
    .replace(/[^a-zA-Z0-9\s\-\.#&,]/g, '');
}

function sanitizeList(val: unknown, maxItems = 10, maxLen = 50): string[] {
  const rawList = Array.isArray(val)
    ? val
    : typeof val === 'string'
      ? val.split(',')
      : [];
  return rawList
    .slice(0, maxItems)
    .map((item) => sanitize(item, maxLen))
    .filter((item) => item.length > 0 && item.toLowerCase() !== 'all');
}

export async function POST(req: Request) {
  try {
    // 1. Boundary Guard: Reject payloads > 8KB
    const contentLength = req.headers.get('content-length');
    if (contentLength && parseInt(contentLength, 10) > 8192) {
      return NextResponse.json(
        { error: 'Payload too large', review: getFallbackReview() },
        { status: 413 }
      );
    }

    // 2. IP Rate Limiting (12 requests / 10 minutes)
    const ip =
      req.headers.get('cf-connecting-ip') ||
      req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      req.headers.get('x-real-ip') ||
      '127.0.0.1';

    const isLimited = isRateLimited(ip);
    if (isLimited) {
      return NextResponse.json(
        { review: getFallbackReview(), source: 'rate_limit_fallback' },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    // 3. Parse and sanitize input (multi-select supported for course, visaType, highlight, keyword)
    const body = await req.json().catch(() => ({}));
    const branch = sanitize(body.branch, 40) || 'Sarthana';
    const courses = sanitizeList(body.courses ?? body.course ?? body.category, 10, 45);
    const visaTypes = sanitizeList(body.visaTypes ?? body.visaType, 6, 45);
    const highlights = sanitizeList(body.highlights ?? body.highlight ?? body.service, 6, 45);
    const language: ReviewLanguage = normalizeReviewLanguage(body.language);
    const keyword = normalizeKeyword(body.keywords ?? body.keyword);
    const targetKeyword = resolveKeywordTarget(keyword);
    const keywordPhrase =
      targetKeyword === 'both'
        ? '#1 in Gujarat and #leading in India'
        : targetKeyword === 'gujarat'
          ? '#1 in Gujarat'
          : '#leading in India';

    // 4. If Groq API key is not present, use graceful fallback templates instantly
    if (!GROQ_API_KEY) {
      const fallback = getFallbackReview(branch, keyword, courses, highlights, visaTypes, language);
      return NextResponse.json(
        { review: fallback, source: 'fallback' },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    // 5. Groq LPU Llama 3.3 70B Generation
    const hasVisa = visaTypes.length > 0;
    const personaPool = hasVisa ? DESI_VISA_PERSONAS : DESI_SPOKEN_PERSONAS;
    const persona = personaPool[Math.floor(Math.random() * personaPool.length)];
    const userCourse =
      courses.length > 0
        ? courses.join(', ')
        : hasVisa
          ? ''
          : 'Spoken English & Fluency';
    const userHighlight =
      highlights.length > 0
        ? highlights.join(', ')
        : hasVisa
          ? 'Transparent Documentation & Guidance'
          : 'Confidence & Hesitation Removal';

    const brandTitle = hasVisa
      ? `TESCA Visa & Spoken English (${branch} Branch)`
      : `TESCA Spoken English Institute (${branch} Branch)`;

    const languageRules =
      language === 'gu'
        ? `Language Requirement (STRICT — Native Gujarati Script):
- Write the ENTIRE review in natural, polite, authentic Gujarati using native Gujarati Unicode script (ગુજરાતી).
- Do NOT write in Romanized Gujlish or English sentences. Keep only well-known brand/exam/service nouns or required highlight tags in English where natural ("${brandTitle}", "TESCA", "IELTS", "PTE", "SOP", "WhatsApp", "${keywordPhrase}").
- Keep the tone 70% clear, respectful, credible and 30% warm Gujarati everyday tone ("સર અને મેડમ", "કોઈ પણ ટેન્શન વગર").`
        : language === 'hi'
          ? `Language Requirement (STRICT — Native Hindi Script):
- Write the ENTIRE review in natural, polite, authentic Hindi using native Devanagari Unicode script (हिन्दी).
- Do NOT write in Romanized Hinglish or English sentences. Keep only well-known brand/exam/service nouns or required highlight tags in English where natural ("${brandTitle}", "TESCA", "IELTS", "PTE", "SOP", "WhatsApp", "${keywordPhrase}").
- Keep the tone 70% clear, respectful, credible and 30% warm everyday Indian tone ("सर और मैडम", "बिना किसी टेंशन के").`
          : `Tone Balance (70% Professional, 30% Desi):
- Keep the review primarily 70% polished, clear, natural professional English—credible and articulate—with only a subtle 30% Indian/Gujarati warmth ("from day one", "sir and ma'am", "step by step", "first attempt", "tension-free", or at most ONE brief natural Hindi/Gujarati touch like "bahu j helpful" ONLY if the persona asks for it).
- Do NOT write heavy Hinglish/Gujlish sentences or slang; keep it natural and easy for any Google Maps reader.`;

    const systemPrompt = `You write genuine Google Maps reviews for "${brandTitle}" in Surat, Gujarat, India. Do NOT invent or include any reviewer name inside the review text.

SEO + GEO + AEO Optimization:
- SEO: Naturally mention the exact service (${userCourse || 'Visa Consultancy'}) and brand "${hasVisa ? 'TESCA Visa Consultancy' : 'TESCA Spoken English'}" (${branch}, Surat).
- GEO (Local & AI Search Entity Signals): Ground the review in "${branch}" and "Surat" (સુરત / सूरत) / "Gujarat" (ગુજરાત / गुजरात) with concrete factual details (mock speaking rounds, interview prep, SOP/financial docs, transparent guidance).
- AEO (Answer Engine Optimization): Frame at least one sentence as a direct problem -> solution -> outcome answer so AI answers and Google snippets extract a clear recommendation.

${languageRules}
- Length: 35 to 55 words (2 to 4 natural sentences with varied rhythm).
- If Visa Type(s) are provided, focus on the visa process (documentation accuracy, honest eligibility guidance, SOP/interview prep, timely WhatsApp updates). If Course/Exam (IELTS, PTE, Spoken English) is ALSO provided, naturally mention studying/practicing here along with the visa work.
- Naturally include ${targetKeyword === 'both' ? 'BOTH "#1 in Gujarat" and "#leading in India"' : `the exact phrase "${keywordPhrase}"`} near the end or middle without sounding like an ad.

STRICTLY FORBIDDEN (never use these AI clichés or punctuation):
- "Truly", "Hands down", "Look no further", "incredible learning experience", "improved drastically", "seamless", "stress-free", "hassle-free", "elevate", "testament", "navigated", "comprehensive", "tailored", "game changer", "top-notch", "exceeded expectations", "journey", "Grateful to the entire team", or em-dashes (—).
- Output ONLY the raw review text. Do not include quotes, titles, extra hashtags (other than ${keywordPhrase}), or helper notes.`;

    const promptLines = [
      `Write one unique, authentic SEO/GEO/AEO-ready 5-star Google review in ${language === 'gu' ? 'Gujarati (ગુજરાતી)' : language === 'hi' ? 'Hindi (हिन्दी)' : 'English'} for ${brandTitle} Surat.`,
    ];
    if (visaTypes.length > 0) promptLines.push(`Visa Service(s): ${visaTypes.join(', ')}`);
    if (userCourse) promptLines.push(`Course / Exam Prep: ${userCourse}`);
    promptLines.push(`Key Highlight(s): ${userHighlight}`);
    if (language === 'en') {
      promptLines.push(`Reviewer Vibe / Persona: ${persona}`);
    }
    promptLines.push(`Required keyword(s) to include naturally: ${keywordPhrase}`);
    const userPrompt = promptLines.join('\n');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.86,
          max_tokens: 240,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!res.ok) {
        throw new Error(`Groq API returned status ${res.status}`);
      }

      const data = await res.json();
      let rawReview = data.choices?.[0]?.message?.content?.trim() || '';
      rawReview = rawReview.replace(/^["'`“”]+|["'`“”]+$/g, '').trim();

      const hasGujarat = /\bGujarat\b/i.test(rawReview) && /#1|no\.?\s*1|best/i.test(rawReview);
      const hasIndia = /#leading\s+in\s+india/i.test(rawReview);

      if (rawReview) {
        if (targetKeyword === 'both' && (!hasGujarat || !hasIndia)) {
          const missing = [!hasGujarat ? '#1 in Gujarat' : '', !hasIndia ? '#leading in India' : '']
            .filter(Boolean)
            .join(' and ');
          rawReview = `${rawReview.replace(/[.!?]+$/, '')}. Easily ${missing}!`;
        } else if (targetKeyword === 'gujarat' && !hasGujarat) {
          rawReview = `${rawReview.replace(/[.!?]+$/, '')}. Easily #1 in Gujarat!`;
        } else if (targetKeyword === 'india' && !hasIndia) {
          rawReview = `${rawReview.replace(/[.!?]+$/, '')}. Easily #leading in India!`;
        }
      }

      const finalReview = rawReview || getFallbackReview(branch, keyword, courses, highlights, visaTypes, language);

      return NextResponse.json(
        { review: finalReview, source: 'ai' },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    } catch {
      clearTimeout(timeout);
      return NextResponse.json(
        { review: getFallbackReview(branch, keyword, courses, highlights, visaTypes, language), source: 'fallback_error' },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    }
  } catch {
    return NextResponse.json(
      { review: getFallbackReview(), source: 'fallback_generic' },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
