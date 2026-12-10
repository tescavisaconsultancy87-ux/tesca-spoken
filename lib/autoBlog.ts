/**
 * Zero-AI-API-Key Daily Auto-Blog Engine
 *
 * Combines live public RSS trend discovery (Google News RSS, no API key)
 * with a curated TESCA evergreen topic bank + deterministic article composer.
 * Guarantees at most 1 auto-post per IST day and zero topic repetition.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import {
  tryAutoShareBlogToLinkedIn,
  type BlogPostForLinkedIn,
  type LinkedInShareResult,
} from './linkedin';

export type BlogCategory = 'Spoken English' | 'IELTS' | 'PTE';

interface TopicSeed {
  key: string;
  category: BlogCategory;
  title: string;
  angle: string;
  keywords: string[];
  mistakes: [string, string][];
  steps: string[];
  takeaway: string;
}

interface ExistingPostRef {
  slug?: string | null;
  title?: string | null;
  topic_key?: string | null;
  source_type?: string | null;
  auto_publish_date?: string | null;
  created_at?: string | null;
}

const AUTO_BLOG_AUTHOR = 'TESCA Spoken English';

// Curated verified Pexels cover photos (already permitted in next.config.ts)
const COVER_POOL: Record<BlogCategory, string[]> = {
  'Spoken English': [
    'https://images.pexels.com/photos/4145153/pexels-photo-4145153.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/5905709/pexels-photo-5905709.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/3184328/pexels-photo-3184328.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/3762800/pexels-photo-3762800.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/1181534/pexels-photo-1181534.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/7129713/pexels-photo-7129713.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/256417/pexels-photo-256417.jpeg?auto=compress&cs=tinysrgb&w=800',
  ],
  IELTS: [
    'https://images.pexels.com/photos/1438072/pexels-photo-1438072.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/5212702/pexels-photo-5212702.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/210661/pexels-photo-210661.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/3771074/pexels-photo-3771074.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/590022/pexels-photo-590022.jpeg?auto=compress&cs=tinysrgb&w=800',
  ],
  PTE: [
    'https://images.pexels.com/photos/5212343/pexels-photo-5212343.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/669615/pexels-photo-669615.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/261909/pexels-photo-261909.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/3184306/pexels-photo-3184306.jpeg?auto=compress&cs=tinysrgb&w=800',
  ],
};

const RSS_QUERIES: { category: BlogCategory; url: string }[] = [
  {
    category: 'IELTS',
    url: 'https://news.google.com/rss/search?q=IELTS+exam+speaking+writing+tips+2026&hl=en-IN&gl=IN&ceid=IN:en',
  },
  {
    category: 'PTE',
    url: 'https://news.google.com/rss/search?q=PTE+Academic+exam+preparation+visa&hl=en-IN&gl=IN&ceid=IN:en',
  },
  {
    category: 'Spoken English',
    url: 'https://news.google.com/rss/search?q=English+communication+skills+job+interview+fluency&hl=en-IN&gl=IN&ceid=IN:en',
  },
];

// Curated non-repeating topic bank so daily publishing works offline/without RSS noise
const EVERGREEN_TOPICS: TopicSeed[] = [
  {
    key: 'think-in-english-without-translating',
    category: 'Spoken English',
    title: 'How to Stop Translating in Your Head and Think Directly in English',
    angle: 'Mental translation adds a 2-second lag to every reply; replacing word-by-word translation with sentence frames fixes fluency fast.',
    keywords: ['mental translation', 'sentence frames', 'daily fluency', 'spoken confidence'],
    mistakes: [
      ['Translating Gujarati/Hindi word order literally into English', 'Learn 15 ready-made starter frames like "What I noticed is..."'],
      ['Waiting until a full sentence is perfect before speaking', 'Speak in short 6–8 word clear clauses and connect them smoothly'],
    ],
    steps: [
      'Narrate your morning routine silently in simple English for 3 minutes.',
      'Name 10 objects around you and attach one action verb to each.',
      'Practice 60-second voice memos without pausing to edit grammar.',
    ],
    takeaway: 'Fluency is speed of retrieval, not size of vocabulary — train short automatic phrases daily.',
  },
  {
    key: 'ielts-true-false-not-given-trap',
    category: 'IELTS',
    title: 'IELTS Reading: How to Never Confuse FALSE and NOT GIVEN Again',
    angle: 'Most candidates lose 1.0 band in Reading because they rely on personal logic instead of strict textual verification.',
    keywords: ['IELTS Reading', 'True False Not Given', 'qualifiers', 'band 8 strategy'],
    mistakes: [
      ['Marking NOT GIVEN as FALSE because it sounds unlikely', 'Verify whether the passage explicitly states the opposite claim'],
      ['Matching nouns only without checking extreme qualifiers', 'Circle words like "always", "only", "mainly", and "never" first'],
    ],
    steps: [
      'Split the statement into Subject + Verb + Qualifier before scanning.',
      'Locate the exact sentence in the passage using proper nouns or numbers.',
      'Ask: Does the text directly contradict this (FALSE) or stay silent on the comparison (NOT GIVEN)?',
    ],
    takeaway: 'Never bring outside knowledge into IELTS Reading — only what sits on the page counts.',
  },
  {
    key: 'pte-read-aloud-one-line-strategy',
    category: 'PTE',
    title: 'PTE Read Aloud: Natural Chunking vs Robotic Speed for 79+ Scores',
    angle: 'Rushing through Read Aloud destroys clarity; Pearson AI rewards steady pitch, clean word endings, and zero self-corrections.',
    keywords: ['PTE Read Aloud', 'oral fluency', 'pronunciation', 'Pearson AI'],
    mistakes: [
      ['Speaking too fast and swallowing final consonants (-s, -ed, -t)', 'Keep a calm broadcast pace and pronounce word endings crisply'],
      ['Repeating a mispronounced word during recording', 'Keep moving forward — one stumble costs less than a hesitation pause'],
    ],
    steps: [
      'Use the 35-second prep window to mark 2-to-4 word sense chunks.',
      'Whisper difficult multi-syllable words out loud once before the beep.',
      'Keep your microphone two fingers below your lower lip to avoid breath pops.',
    ],
    takeaway: 'Smooth rhythm beats fast speed every time in PTE Speaking.',
  },
  {
    key: 'office-small-talk-starters-professionals',
    category: 'Spoken English',
    title: '12 Natural Small-Talk Openers for Client Calls and Office Meetings',
    angle: 'Awkward silence at the start of Zoom or client calls hurts rapport; simple warm openers set a confident tone.',
    keywords: ['business English', 'client calls', 'small talk', 'meeting confidence'],
    mistakes: [
      ['Opening every call abruptly with "Tell me your requirement"', 'Spend 20 seconds on a warm check-in before moving to the agenda'],
      ['Overusing outdated textbook phrases like "How do you do?"', 'Use natural modern phrases like "How has your week been so far?"'],
    ],
    steps: [
      'Pick 3 go-to openers for Monday mornings, mid-week syncs, and Friday wrap-ups.',
      'Bridge smoothly to work with: "So we respect your time, let’s dive into..."',
      'End calls by summarizing the next single action item in one crisp sentence.',
    ],
    takeaway: 'Confidence in meetings starts in the first 30 seconds before the main topic even begins.',
  },
  {
    key: 'ielts-speaking-part-3-abstract-answers',
    category: 'IELTS',
    title: 'IELTS Speaking Part 3: The A-R-E Formula for Abstract Questions',
    angle: 'Examiners push Part 3 into broader social questions to test whether you can sustain structured reasoning beyond personal stories.',
    keywords: ['IELTS Speaking Part 3', 'ARE framework', 'band 8 fluency', 'discussion'],
    mistakes: [
      ['Answering in 1 short sentence and waiting for the next question', 'Aim for 4–5 well-linked sentences using Answer → Reason → Example'],
      ['Repeating "I think" before every sentence', 'Vary openers: "From my perspective", "A major factor is", "For instance"'],
    ],
    steps: [
      'Give a direct Answer in the first sentence without stalling.',
      'Add one clear Reason explaining why that trend happens in society.',
      'Ground it with a brief real-world Example or contrast between past and present.',
    ],
    takeaway: 'Part 3 is not a quiz with right answers — it is a test of how clearly you build an argument.',
  },
  {
    key: 'pte-fill-in-the-blanks-collocation-hacks',
    category: 'PTE',
    title: 'PTE Reading Fill in the Blanks: Grammar & Collocation Shortcuts',
    angle: 'Reading & Writing Fill in the Blanks carries huge cross-module weight; grammar clues solve half the blanks before you even translate.',
    keywords: ['PTE Reading', 'collocations', 'grammar clues', 'Fill in the Blanks'],
    mistakes: [
      ['Reading the whole passage slowly from start to finish first', 'Inspect the 2 words immediately before and after each blank'],
      ['Ignoring prepositions paired with specific verbs or adjectives', 'Memorize high-frequency pairs like "attributed to", "result in", "capable of"'],
    ],
    steps: [
      'Identify the required part of speech (noun, verb, adjective, adverb) from surrounding words.',
      'Check singular/plural agreement and tense consistency across the sentence.',
      'Eliminate options that clash with the preposition right after the blank.',
    ],
    takeaway: 'Collocations turn guesswork into fast pattern recognition in PTE Reading.',
  },
  {
    key: 'english-filler-words-replace-with-pauses',
    category: 'Spoken English',
    title: 'How to Drop "Um", "Actually", and "Basically" From Your Spoken English',
    angle: 'Filler words appear when your mouth moves faster than your next thought; replacing them with a 1-second silent pause sounds instantly authoritative.',
    keywords: ['filler words', 'public speaking', 'vocal poise', 'fluency habits'],
    mistakes: [
      ['Trying to speak nonstop without taking a breath', 'Pause cleanly at punctuation boundaries for half a second'],
      ['Repeating "like" or "you know" in formal interviews', 'Record a 60-second answer and tally your top two filler words'],
    ],
    steps: [
      'Record yourself answering "Tell me about your strengths" for 1 minute.',
      'Count every filler word on playback so your brain notices them in real time.',
      'Re-record the same answer replacing every filler with a calm silent pause.',
    ],
    takeaway: 'Silence for half a second sounds thoughtful; "umm" sounds uncertain.',
  },
  {
    key: 'ielts-writing-task-2-topic-sentences',
    category: 'IELTS',
    title: 'Writing Band 7.5+ Topic Sentences in IELTS Task 2 Essays',
    angle: 'An examiner should understand your entire essay position just by reading the first sentence of each paragraph.',
    keywords: ['IELTS Writing Task 2', 'topic sentences', 'coherence', 'essay structure'],
    mistakes: [
      ['Starting a body paragraph with a vague fact instead of a claim', 'State the exact argument the paragraph will prove'],
      ['Packing three unrelated ideas into one body paragraph', 'Stick to one central reason + deep explanation + specific example'],
    ],
    steps: [
      'Draft your thesis and two topic sentences during the first 5 minutes of planning.',
      'Ensure each topic sentence directly answers the prompt keywords.',
      'Check that every following sentence in the paragraph supports that opening claim.',
    ],
    takeaway: 'Strong topic sentences are the backbone of Coherence & Cohesion.',
  },
  {
    key: 'pte-repeat-sentence-memory-chunking',
    category: 'PTE',
    title: 'PTE Repeat Sentence: How to Retain 12-Word Academic Sentences Easily',
    angle: 'You cannot hold 12 separate words in short-term memory, but you can easily hold 3 visual meaning chunks.',
    keywords: ['PTE Repeat Sentence', 'short-term memory', 'meaning chunking', 'listening'],
    mistakes: [
      ['Trying to write down every single word while the audio plays', 'Listen with eyes closed and picture the scene, or jot initials only'],
      ['Stopping midway when you forget one adjective', 'Keep the rhythm intact and finish smoothly without backtracking'],
    ],
    steps: [
      'Group the sentence into Subject Phrase + Action + Detail while listening.',
      'Mirror the speaker’s stress pattern on key nouns and verbs.',
      'Start speaking 1 second after the beep without rushing.',
    ],
    takeaway: 'Visualize the meaning, not the spelling — memory follows imagery.',
  },
  {
    key: 'job-interview-tell-me-about-yourself-english',
    category: 'Spoken English',
    title: 'How to Answer "Tell Me About Yourself" in Crisp, Confident English',
    angle: 'The opening interview question sets the interviewer’s anchor impression in under 90 seconds.',
    keywords: ['job interview', 'self introduction', 'career English', 'HR rounds'],
    mistakes: [
      ['Reciting your family background and school marks for 4 minutes', 'Keep it focused on Present → Past Highlights → Future Fit (60–90s)'],
      ['Sounding rehearsed like a memorized textbook paragraph', 'Use bullet anchors rather than word-for-word memorization'],
    ],
    steps: [
      'Present: 1 sentence on your current role, degree, or core strength.',
      'Past: 2 sentences on a measurable achievement or project you handled.',
      'Future: 1 sentence connecting your skills to why this role excites you.',
    ],
    takeaway: 'A sharp 75-second introduction beats a rambling 4-minute life story.',
  },
  {
    key: 'ielts-listening-map-labelling-directions',
    category: 'IELTS',
    title: 'IELTS Listening Map Questions: Mastering Compass & Turn Vocabulary',
    angle: 'Map labelling in Section 2 is easy marks once you lock onto starting landmarks and directional phrases.',
    keywords: ['IELTS Listening', 'map labelling', 'directions vocabulary', 'Section 2'],
    mistakes: [
      ['Losing orientation when the speaker mentions a place you already passed', 'Keep your finger or cursor on the "You are here" entry point'],
      ['Missing synonyms for "across from", "adjacent to", and "just beyond"', 'Review 15 spatial prepositions before test day'],
    ],
    steps: [
      'Check the compass rose (North/South/East/West) and main entrance before audio starts.',
      'Read all existing building names on the map so you recognize anchors instantly.',
      'Follow the speaker’s path physically on the diagram as they move.',
    ],
    takeaway: 'Track the speaker’s movement step-by-step from the entrance — never guess from memory.',
  },
  {
    key: 'pte-summarize-written-text-one-sentence',
    category: 'PTE',
    title: 'PTE Summarize Written Text: Building Clean 45-Word Single Sentences',
    angle: 'Your summary must be strictly one sentence between 5 and 75 words — clean compound-complex connectors guarantee full form & grammar marks.',
    keywords: ['PTE Summarize Written Text', 'writing templates', 'grammar', 'academic summary'],
    mistakes: [
      ['Writing two sentences separated by a period by mistake', 'Check carefully that there is only one full stop at the very end'],
      ['Copying a whole paragraph without paraphrasing connectors', 'Extract 3 main clauses and join them with ", while" and ", which"'],
    ],
    steps: [
      'Skim the first and last sentence of each paragraph for core ideas.',
      'Draft a single 40–55 word sentence joining the key cause and result.',
      'Spend the last 2 minutes checking commas, spelling, and single-period rule.',
    ],
    takeaway: 'One clear 45-word sentence with zero typos beats a risky 72-word marathon.',
  },
  {
    key: 'polite-disagreement-phrases-english',
    category: 'Spoken English',
    title: 'Polite Ways to Disagree in English Without Sounding Rude',
    angle: 'Direct translations like "No, you are wrong" create friction in global teams; softening phrases keep discussions productive.',
    keywords: ['polite English', 'workplace communication', 'diplomatic phrasing', 'fluency'],
    mistakes: [
      ['Saying "You don’t understand" during a team discussion', 'Use "I see your point; another angle to consider is..."'],
      ['Staying completely silent because you fear sounding blunt', 'Acknowledge the other person first, then introduce your alternative'],
    ],
    steps: [
      'Acknowledge: "That makes sense for short-term speed..."',
      'Pivot: "...however, from a customer support standpoint..."',
      'Propose: "...what if we test a smaller rollout first?"',
    ],
    takeaway: 'Acknowledge first, pivot gently, propose clearly — that is the formula for executive English.',
  },
  {
    key: 'ielts-speaking-pronunciation-word-stress',
    category: 'IELTS',
    title: 'Why Word Stress Matters More Than Accent in IELTS Speaking',
    angle: 'IELTS examiners do not deduct marks for an Indian accent — they score clarity, stress, and effortless comprehension.',
    keywords: ['IELTS Speaking', 'word stress', 'pronunciation', 'clarity'],
    mistakes: [
      ['Forcing an unnatural foreign accent that slows down fluency', 'Speak in your natural voice with crisp syllable stress'],
      ['Stressing the wrong syllable in academic words like "development" or "economy"', 'Mark the stressed syllable in your top 30 IELTS topic words'],
    ],
    steps: [
      'Listen to how content words (nouns, main verbs) receive stronger stress than grammar words.',
      'Practice contrast pairs like PREsent (noun) vs preSENT (verb).',
      'Read 5 lines of news aloud daily focusing on sentence rhythm.',
    ],
    takeaway: 'Clarity and natural stress win Band 8 — never fake an accent.',
  },
  {
    key: 'pte-highlight-incorrect-words-focus',
    category: 'PTE',
    title: 'PTE Highlight Incorrect Words: Avoiding Negative Marking Traps',
    angle: 'Because Highlight Incorrect Words carries negative marking for wrong clicks, precision matters more than speed.',
    keywords: ['PTE Listening', 'negative marking', 'accuracy', 'Highlight Incorrect Words'],
    mistakes: [
      ['Clicking words you are only 50% sure about', 'Skip uncertain clicks — one wrong click cancels one right click'],
      ['Reading ahead of the audio and losing synchronization', 'Keep your mouse cursor moving right underneath the word being spoken'],
    ],
    steps: [
      'Glance at the first line during the 10-second countdown.',
      'Track each spoken word linearly with your pointer on screen.',
      'Click immediately only when the spoken word clearly differs from the printed text.',
    ],
    takeaway: 'Discipline against guessing protects your Listening score from negative marking.',
  },
];

let lastAutoCheckIstDate = '';

/**
 * Returns today's date in Asia/Kolkata (YYYY-MM-DD), matching BlogManager's locale convention.
 */
export function getIstDateString(date = new Date()): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

export function slugifyText(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function deterministicHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Fetches live trending headlines from public Google News RSS feeds (no API key).
 */
async function fetchTrendingRssTopics(): Promise<
  { title: string; category: BlogCategory; sourceName: string; topicKey: string }[]
> {
  const results: { title: string; category: BlogCategory; sourceName: string; topicKey: string }[] = [];

  await Promise.all(
    RSS_QUERIES.map(async ({ category, url }) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3200);
      try {
        const res = await fetch(url, {
          signal: controller.signal,
          headers: { 'User-Agent': 'TESCA-Blog-Bot/1.0' },
          cache: 'no-store',
        });
        if (!res.ok) return;
        const xml = await res.text();
        const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6);
        for (const item of items) {
          const rawTitle = item[1].match(/<title>([\s\S]*?)<\/title>/)?.[1];
          if (!rawTitle) continue;
          const cleanFull = decodeXmlEntities(rawTitle);
          const parts = cleanFull.split(' - ');
          const sourceName = parts.length > 1 ? parts.pop()!.trim() : 'Education News';
          const headline = parts.join(' - ').trim();
          if (headline.length < 18 || headline.length > 130) continue;

          // Keep only safe English alphanumeric headlines relevant to learners
          if (!/[a-zA-Z]{4,}/.test(headline)) continue;
          const topicKey = `trend-${slugifyText(headline).slice(0, 72)}`;
          results.push({ title: headline, category, sourceName, topicKey });
        }
      } catch {
        // RSS timeout or offline — curated bank handles fallback seamlessly
      } finally {
        clearTimeout(timeout);
      }
    })
  );

  return results;
}

function buildTrendingSeed(headline: string, category: BlogCategory, sourceName: string, topicKey: string): TopicSeed {
  const cleanTopic = headline.replace(/\?+$/, '').trim();
  if (category === 'IELTS') {
    return {
      key: topicKey,
      category,
      title: `IELTS Prep Spotlight: What "${cleanTopic}" Means for Test-Takers`,
      angle: `Recent updates highlighted by ${sourceName} around "${cleanTopic}" remind IELTS aspirants to pair exam news with daily band-focused execution.`,
      keywords: ['IELTS trending', 'band 7.5+ prep', 'exam strategy', 'study abroad'],
      mistakes: [
        ['Changing your study plan every time a new headline circulates', 'Keep 80% of your time anchored to Cambridge mock evaluation and error logs'],
        ['Practising only Reading/Listening while postponing Writing feedback', 'Write at least two timed Task 2 essays per week and review cohesion'],
      ],
      steps: [
        'Audit your weakest IELTS module (Listening, Reading, Writing, or Speaking) using one timed mock.',
        'Build a 20-minute daily vocabulary log using topic ideas drawn from current global news.',
        'Practice speaking for 2 minutes on today’s theme using the Past–Present–Future cue-card frame.',
      ],
      takeaway: 'Stay aware of global test trends, but let daily measurable practice drive your final band score.',
    };
  }

  if (category === 'PTE') {
    return {
      key: topicKey,
      category,
      title: `PTE Academic Focus: Navigating "${cleanTopic}" With Smart Strategy`,
      angle: `With discussions around "${cleanTopic}" (via ${sourceName}), PTE candidates need disciplined fluency and template precision more than ever.`,
      keywords: ['PTE Academic', 'AI scoring', '79+ strategy', 'speaking & writing'],
      mistakes: [
        ['Switching templates days before the exam because of social media rumours', 'Lock in one tested framework and master pacing on it'],
        ['Neglecting high-weight integrated tasks like Repeat Sentence and Write From Dictation', 'Allocate 40% of daily prep time to those two high-impact tasks'],
      ],
      steps: [
        'Run 15 Read Aloud and 20 Repeat Sentence drills focusing on steady breath and zero pauses.',
        'Review 25 high-frequency Write From Dictation sentences for plural and article accuracy.',
        'Take one full AI-scored mock each week to verify speaking volume and microphone clarity.',
      ],
      takeaway: 'Consistent acoustic fluency and accurate dictation turn PTE trends into predictable 79+ results.',
    };
  }

  return {
    key: topicKey,
    category: 'Spoken English',
    title: `Spoken English & Career Edge: Lessons From "${cleanTopic}"`,
    angle: `Current conversations around "${cleanTopic}" (reported by ${sourceName}) show why clear, confident English remains the fastest career multiplier.`,
    keywords: ['spoken English', 'career growth', 'interview skills', 'daily practice'],
    mistakes: [
      ['Waiting until an interview call arrives before practicing spoken answers', 'Spend 15 minutes every evening speaking out loud on real workplace topics'],
      ['Memorizing heavy dictionary words you would never use naturally', 'Focus on crisp sentences, active verbs, and confident pacing'],
    ],
    steps: [
      'Summarize today’s main news headline in 4 clear spoken sentences using your phone recorder.',
      'Practice stating an opinion on this topic using PREP: Point → Reason → Example → Point.',
      'Review playback to replace filler words with calm half-second pauses.',
    ],
    takeaway: 'Real-world topics are the best daily gym for fluent, interview-ready English.',
  };
}

function renderArticleHtml(seed: TopicSeed, dateLabel: string): { excerpt: string; content: string } {
  const safeTitle = escapeHtml(seed.title);
  const safeAngle = escapeHtml(seed.angle);
  const safeTakeaway = escapeHtml(seed.takeaway);

  const excerpt = `${seed.angle} A practical ${seed.category} breakdown published for ${dateLabel}.`.slice(0, 220);

  const mistakeItems = seed.mistakes
    .map(
      ([wrong, right]) =>
        `<li><strong>Common Pitfall:</strong> ${escapeHtml(wrong)}<br/><strong>Better Approach:</strong> ${escapeHtml(right)}</li>`
    )
    .join('\n  ');

  const stepItems = seed.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('\n  ');

  const content = `<h2>Why This Matters Right Now (${escapeHtml(dateLabel)})</h2>
<p>${safeAngle}</p>
<p>In our daily coaching sessions at ${escapeHtml(AUTO_BLOG_AUTHOR)}, learners make faster progress when they focus on repeatable habits instead of passive reading. Whether you are preparing for ${escapeHtml(seed.category)} milestones, overseas admissions, or workplace fluency, small daily adjustments compound quickly.</p>

<h3>What Usually Holds Learners Back</h3>
<ul>
  ${mistakeItems}
</ul>

<h3>Today’s 15-Minute Action Plan</h3>
<ol>
  ${stepItems}
</ol>

<h3>Quick Self-Check Before You Finish</h3>
<p>Ask yourself after today’s practice: <em>Can I explain the core idea of "${safeTitle}" out loud in 60 seconds without stopping to translate?</em> If not, run the 3-step drill above once more tomorrow morning.</p>

<blockquote><p><strong>${escapeHtml(AUTO_BLOG_AUTHOR)} Takeaway:</strong> ${safeTakeaway}</p></blockquote>`.trim();

  return { excerpt, content };
}

function isTopicAlreadyUsed(candidateTitle: string, candidateKey: string, existing: ExistingPostRef[]): boolean {
  const normalizedKey = slugifyText(candidateKey);
  const candidateSlug = slugifyText(candidateTitle);
  const candidateWords = new Set(candidateSlug.split('-').filter((w) => w.length > 3));

  for (const post of existing) {
    if (post.topic_key && slugifyText(post.topic_key) === normalizedKey) return true;
    if (post.slug && (post.slug === candidateSlug || post.slug === normalizedKey)) return true;
    if (post.title) {
      const existingSlug = slugifyText(post.title);
      if (existingSlug === candidateSlug) return true;
      // Avoid near-duplicate headlines (>75% overlapping significant words)
      if (candidateWords.size >= 4) {
        const existingWords = new Set(existingSlug.split('-').filter((w) => w.length > 3));
        let overlap = 0;
        for (const w of candidateWords) {
          if (existingWords.has(w)) overlap++;
        }
        if (overlap / candidateWords.size >= 0.75) return true;
      }
    }
  }
  return false;
}

function hasPublishedToday(existing: ExistingPostRef[], todayIst: string): boolean {
  for (const post of existing) {
    if (post.auto_publish_date === todayIst) return true;
    if (post.source_type === 'auto' && post.created_at) {
      const postIst = getIstDateString(new Date(post.created_at));
      if (postIst === todayIst) return true;
    }
    // Fallback if schema migration wasn't applied yet: check slug prefix or created_at IST date
    if (post.slug?.startsWith(`daily-${todayIst}-`)) return true;
  }
  return false;
}

function pickCoverImage(category: BlogCategory, seedKey: string): string {
  const pool = COVER_POOL[category];
  const idx = deterministicHash(seedKey) % pool.length;
  return pool[idx];
}

export interface AutoPublishResult {
  created: boolean;
  reason: string;
  date: string;
  post?: Record<string, unknown>;
  linkedin?: LinkedInShareResult;
}

/**
 * Publishes 1 unique trending/evergreen blog post for today (IST) if not already published.
 * Safe to invoke from GET /api/blogs (lazy daily check) or POST /api/blogs/auto-publish (cron/admin).
 */
export async function ensureDailyAutoBlog(
  adminClient: SupabaseClient,
  options: { force?: boolean; skipMemoryCache?: boolean } = {}
): Promise<AutoPublishResult> {
  const todayIst = getIstDateString();

  if (!options.force && !options.skipMemoryCache && lastAutoCheckIstDate === todayIst) {
    return { created: false, reason: 'already_checked_today', date: todayIst };
  }

  // Load lightweight existing post refs for deduplication + today check
  let existingPosts: ExistingPostRef[] = [];
  const primaryQuery = await adminClient
    .from('blog_posts')
    .select('slug, title, topic_key, source_type, auto_publish_date, created_at')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(250);

  if (primaryQuery.error) {
    // Graceful fallback if new columns aren't migrated yet
    const fallbackQuery = await adminClient
      .from('blog_posts')
      .select('slug, title, created_at')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(250);
    existingPosts = fallbackQuery.data || [];
  } else {
    existingPosts = primaryQuery.data || [];
  }

  if (!options.force && hasPublishedToday(existingPosts, todayIst)) {
    lastAutoCheckIstDate = todayIst;
    return { created: false, reason: 'already_published_today', date: todayIst };
  }

  // Rotate category deterministically by day-of-year so all 3 categories stay balanced
  const dayIndex = Math.floor(Date.now() / 86_400_000);
  const categories: BlogCategory[] = ['Spoken English', 'IELTS', 'PTE'];
  const preferredCategory = categories[dayIndex % categories.length];

  // 1. Try live trending RSS topics (preferred category first, then others)
  let selectedSeed: TopicSeed | null = null;
  const rssCandidates = await fetchTrendingRssTopics();
  const orderedRss = [
    ...rssCandidates.filter((c) => c.category === preferredCategory),
    ...rssCandidates.filter((c) => c.category !== preferredCategory),
  ];

  for (const item of orderedRss) {
    if (!isTopicAlreadyUsed(item.title, item.topicKey, existingPosts)) {
      const synthesized = buildTrendingSeed(item.title, item.category, item.sourceName, item.topicKey);
      if (!isTopicAlreadyUsed(synthesized.title, synthesized.key, existingPosts)) {
        selectedSeed = synthesized;
        break;
      }
    }
  }

  // 2. Fallback to curated evergreen topic bank (preferred category first)
  if (!selectedSeed) {
    const orderedEvergreen = [
      ...EVERGREEN_TOPICS.filter((t) => t.category === preferredCategory),
      ...EVERGREEN_TOPICS.filter((t) => t.category !== preferredCategory),
    ];
    for (const seed of orderedEvergreen) {
      if (!isTopicAlreadyUsed(seed.title, seed.key, existingPosts)) {
        selectedSeed = seed;
        break;
      }
    }
  }

  // 3. Ultimate fallback if entire bank was consumed: generate a dated practice edition
  if (!selectedSeed) {
    const editionKey = `daily-edition-${todayIst}`;
    selectedSeed = {
      key: editionKey,
      category: preferredCategory,
      title: `${preferredCategory} Daily Practice Blueprint (${todayIst})`,
      angle: `A fresh ${preferredCategory} speaking and accuracy routine designed for consistent daily progress without guesswork.`,
      keywords: [preferredCategory, 'daily routine', 'fluency'],
      mistakes: [
        ['Studying passively for hours without active output', 'Spend at least 50% of study time speaking or writing under a timer'],
        ['Skipping error review after mock practice', 'Log your top 3 recurring mistakes and fix them first tomorrow'],
      ],
      steps: [
        `Warm up with 5 minutes of focused ${preferredCategory} reading or listening.`,
        'Complete one 10-minute timed output drill and record your response.',
        'Identify one vocabulary upgrade and use it twice in conversation today.',
      ],
      takeaway: 'Daily 15-minute execution outperforms irregular weekend marathons.',
    };
  }

  const formattedDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });

  const { excerpt, content } = renderArticleHtml(selectedSeed, formattedDate);
  const baseSlug = slugifyText(selectedSeed.title).slice(0, 75) || `daily-post-${todayIst}`;
  const uniqueSlug = existingPosts.some((p) => p.slug === baseSlug)
    ? `daily-${todayIst}-${baseSlug}`.slice(0, 88)
    : baseSlug;

  const insertPayload: Record<string, unknown> = {
    title: selectedSeed.title,
    slug: uniqueSlug,
    excerpt,
    content,
    author: AUTO_BLOG_AUTHOR,
    category: selectedSeed.category,
    image_url: pickCoverImage(selectedSeed.category, selectedSeed.key),
    published: true,
    created_at: new Date().toISOString(),
    source_type: 'auto',
    topic_key: selectedSeed.key,
    auto_publish_date: options.force ? null : todayIst,
    views: 1,
  };

  let insertResult = await adminClient.from('blog_posts').insert(insertPayload).select().single();

  // Resilient fallback if migration SQL hasn't been executed on Supabase yet
  if (insertResult.error && /column|PGRST204|schema/i.test(insertResult.error.message || insertResult.error.code || '')) {
    const legacyPayload: Record<string, unknown> = {
      title: insertPayload.title,
      slug: `daily-${todayIst}-${baseSlug}`.slice(0, 88),
      excerpt: insertPayload.excerpt,
      content: insertPayload.content,
      author: insertPayload.author,
      category: insertPayload.category,
      image_url: insertPayload.image_url,
      published: insertPayload.published,
      created_at: insertPayload.created_at,
    };
    insertResult = await adminClient.from('blog_posts').insert(legacyPayload).select().single();
  }

  if (insertResult.error) {
    // Unique constraint conflict means another concurrent request just published today's post
    if (insertResult.error.code === '23505') {
      lastAutoCheckIstDate = todayIst;
      return { created: false, reason: 'already_published_concurrently', date: todayIst };
    }
    throw insertResult.error;
  }

  lastAutoCheckIstDate = todayIst;

  // Auto-share newly published daily blog to Personal LinkedIn Profile (non-fatal if not connected)
  const linkedin = await tryAutoShareBlogToLinkedIn(
    adminClient,
    insertResult.data as BlogPostForLinkedIn,
  );

  return {
    created: true,
    reason: selectedSeed.key.startsWith('trend-') ? 'published_trending' : 'published_curated',
    date: todayIst,
    post: insertResult.data,
    linkedin,
  };
}
