import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, formatFriendlyError, verifyAuthAndRole } from '@/lib/security';
import { normalizeReviewLanguage, type ReviewLanguage } from '@/lib/reviewFallback';
import {
  cleanOwnerReplyName,
  getFallbackOwnerReply,
  getRandomReplyWaitWindow,
} from '@/lib/reviewReplies';

const GROQ_API_KEY = process.env.GROQ_API_KEY || '';

const ANGLES = [
  'Thank the reviewer warmly by name first, mention the Surat branch context, and wish them success.',
  'Appreciate their specific trust and effort, keep the tone grounded and personal rather than promotional.',
  'Express gratitude on behalf of the trainers and counsellors at the branch and welcome them to stay in touch.',
  'Open by acknowledging their feedback sincerely and highlight clear, honest guidance.',
];

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen).replace(/[<>]/g, '');
}

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      '127.0.0.1';
    const rateCheck = checkRateLimit(ip, 30, 60000);
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 },
      );
    }

    const auth = await verifyAuthAndRole(request, ['admin']);
    if (!auth.authorized) {
      return NextResponse.json(
        { error: auth.error || 'Access denied.' },
        { status: auth.status || 401 },
      );
    }

    const body = await request.json().catch(() => ({}));
    const reviewerName = cleanOwnerReplyName(body.reviewerName);
    if (!reviewerName) {
      return NextResponse.json(
        { error: 'Please enter the reviewer name (e.g. Avadh).' },
        { status: 400 },
      );
    }

    const branch = sanitizeText(body.branch, 40) || 'Sarthana';
    const topic = sanitizeText(body.topic, 80);
    const reviewSnippet = sanitizeText(body.reviewSnippet, 400);
    const language: ReviewLanguage = normalizeReviewLanguage(body.language);
    const waitSuggestion = getRandomReplyWaitWindow();

    if (!GROQ_API_KEY) {
      return NextResponse.json({
        reply: getFallbackOwnerReply({ reviewerName, branch, topic, language }),
        waitSuggestion,
        source: 'fallback',
      });
    }

    const angle = ANGLES[Math.floor(Math.random() * ANGLES.length)];
    const langInstruction =
      language === 'gu'
        ? `Write the ENTIRE reply in native Gujarati script (ગુજરાતી Unicode). Keep recognizable nouns like "TESCA", "${branch}", "IELTS", "PTE" natural where helpful, and address "${reviewerName}" warmly.`
        : language === 'hi'
          ? `Write the ENTIRE reply in native Hindi Devanagari script (हिन्दी Unicode). Keep recognizable nouns like "TESCA", "${branch}", "IELTS", "PTE" natural where helpful, and address "${reviewerName}" warmly.`
          : 'Write the reply in natural, warm, professional Indian English.';

    const systemPrompt = `You write Google Business Profile owner replies for "TESCA" (${branch} Branch, Surat, Gujarat, India) covering Spoken English, IELTS/PTE coaching, and Visa Consultancy.

Requirements:
- Address the reviewer directly by exact name ("${reviewerName}"), e.g. thanking ${reviewerName} personally for their review or trust.
- Vary opening and phrasing naturally so consecutive replies do not sound like templates.
- Reference the branch (${branch}, Surat) and topic/snippet accurately if provided, without inventing fake facts.
- ${langInstruction}
- Length: 30 to 50 words (2 to 3 clear sentences).
- Style cue: ${angle}

STRICTLY FORBIDDEN:
- Corporate clichés ("Your satisfaction is our top priority", "valuable feedback", "exceeded expectations"), hashtags, bullet points, quotation marks, or em-dashes (—).
- Output ONLY the final owner reply text.`;

    const lines = [
      `Reviewer Name: ${reviewerName}`,
      `Branch: ${branch}, Surat`,
      `Language: ${language === 'gu' ? 'Gujarati (ગુજરાતી)' : language === 'hi' ? 'Hindi (हिन्दी)' : 'English'}`,
    ];
    if (topic) lines.push(`Topic / Course / Visa: ${topic}`);
    if (reviewSnippet) lines.push(`Reviewer's Comment: "${reviewSnippet}"`);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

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
            { role: 'user', content: lines.join('\n') },
          ],
          temperature: 0.9,
          max_tokens: 220,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);
      if (!res.ok) throw new Error('Groq API error');

      const data = await res.json();
      const raw = data.choices?.[0]?.message?.content?.trim() || '';
      const cleaned = raw.replace(/^["'`“”]+|["'`“”]+$/g, '').trim();
      const finalReply =
        cleaned && cleaned.toLowerCase().includes(reviewerName.toLowerCase())
          ? cleaned
          : getFallbackOwnerReply({ reviewerName, branch, topic, language });

      return NextResponse.json({
        reply: finalReply,
        waitSuggestion,
        source: 'ai',
      });
    } catch {
      clearTimeout(timeout);
      return NextResponse.json({
        reply: getFallbackOwnerReply({ reviewerName, branch, topic, language }),
        waitSuggestion,
        source: 'fallback',
      });
    }
  } catch (err: unknown) {
    return NextResponse.json(
      { error: formatFriendlyError(err) },
      { status: 500 },
    );
  }
}
