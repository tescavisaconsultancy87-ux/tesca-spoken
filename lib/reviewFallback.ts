export type KeywordOption = 'auto' | 'india' | 'gujarat' | 'both';

export function normalizeKeyword(value: unknown): KeywordOption {
  if (Array.isArray(value)) {
    const targets = normalizeKeywords(value);
    if (targets.includes('india') && targets.includes('gujarat')) return 'both';
    if (targets.includes('india')) return 'india';
    if (targets.includes('gujarat')) return 'gujarat';
    return 'auto';
  }
  if (typeof value !== 'string') return 'auto';
  const normalized = value.trim().toLowerCase();
  const hasIndia =
    normalized === 'india' ||
    normalized.includes('india') ||
    normalized.includes('leading') ||
    normalized.includes('trending');
  const hasGujarat = normalized === 'gujarat' || normalized.includes('gujarat');

  if (hasIndia && hasGujarat) return 'both';
  if (hasIndia) return 'india';
  if (hasGujarat) return 'gujarat';
  return 'auto';
}

export function normalizeKeywords(value: unknown): Array<'india' | 'gujarat'> {
  const list = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : [];

  const result = new Set<'india' | 'gujarat'>();
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const normalized = item.trim().toLowerCase();
    if (!normalized || normalized === 'auto') continue;
    if (
      normalized === 'india' ||
      normalized.includes('india') ||
      normalized.includes('leading') ||
      normalized.includes('trending')
    ) {
      result.add('india');
    }
    if (normalized === 'gujarat' || normalized.includes('gujarat')) {
      result.add('gujarat');
    }
  }
  return Array.from(result);
}

export function resolveKeywordTarget(keyword: KeywordOption): 'india' | 'gujarat' | 'both' {
  if (keyword === 'india' || keyword === 'gujarat' || keyword === 'both') return keyword;
  return Math.random() < 0.5 ? 'india' : 'gujarat';
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function formatList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function toStringList(input: string | string[]): string[] {
  const raw = Array.isArray(input) ? input : input.split(',');
  return raw
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item.toLowerCase() !== 'all');
}

function formatCourseLabel(course: string | string[]): string {
  const items = toStringList(course);
  return items.length > 0 ? formatList(items) : 'Spoken English';
}

function formatHighlightLabel(highlight: string | string[]): string {
  const items = toStringList(highlight).map((h) => {
    const lower = h.toLowerCase();
    if (lower.includes('fluency')) return 'fluency and daily speaking practice';
    if (lower.includes('confidence')) return 'stage confidence';
    if (lower.includes('friendly')) return 'supportive trainers';
    return h.toLowerCase();
  });
  return items.length > 0 ? formatList(items) : 'practical speaking sessions';
}

// 70% professional English, 30% light desi/Hinglish/Gujlish touch
const INDIA_TEMPLATES = [
  'Joined TESCA {branch} for {course}, and it genuinely helped me speak more clearly at work. The trainers focus on {highlight} instead of rote grammar rules. Easily #leading in India.',
  'Had a very good experience at TESCA {branch} for {course}. Regular speaking sessions and constructive feedback removed my hesitation in a few weeks. Definitely #leading in India.',
  'Enrolled at TESCA {branch} to work on {course} and interview communication. The trainers give individual attention and emphasize {highlight}, which made a clear difference. #leading in India for good reason.',
  'A colleague recommended TESCA {branch} for {course}, and I am glad I joined. Their practical approach and {highlight} helped me speak comfortably in meetings. Rightly #leading in India.',
  'Very structured and helpful {course} coaching at TESCA {branch}. Instead of boring theory, every session focuses on {highlight} and real-life conversation. Easily #leading in India.',
  'Started {course} at TESCA {branch} with low confidence, and within a month I noticed steady progress in my fluency. Patient mentors and great batch environment. #leading in India.',
  'If you want practical {course} training in Surat, TESCA {branch} is worth joining. Honest feedback, interactive group discussions, and strong focus on {highlight}. #leading in India.',
  // 30% light desi touch
  'Joined TESCA {branch} for {course}, and honestly sir and ma\'am explain everything step by step without rushing. Their {highlight} sessions removed my hesitation quickly. Definitely #leading in India!',
  'Had a great experience at TESCA {branch} for {course}. Trainers are bahu j helpful and focus on {highlight} from day one, so you start speaking without any tension. #leading in India.',
  'A friend suggested TESCA {branch} for {course}, and it turned out to be the right decision. Daily practice and {highlight} helped me clear my interview in the first attempt. Easily #leading in India.',
];

const GUJARAT_TEMPLATES = [
  'Joined TESCA {branch} for {course}, and the improvement in my speaking clarity has been solid. Practical {highlight} and regular feedback make it #1 in Gujarat.',
  'Very professional and supportive environment at TESCA {branch}. Their focus on {highlight} helped me overcome hesitation in presentations and interviews. Easily #1 in Gujarat.',
  'Enrolled for {course} at TESCA {branch} to sharpen my communication skills. The trainers are patient, approachable, and keep every class interactive. Rightly #1 in Gujarat.',
  'My experience at TESCA {branch} for {course} was very productive. Daily group discussions and {highlight} gave me real confidence to speak fluently. Definitely #1 in Gujarat.',
  'Recommended TESCA {branch} to my friends as well. The curriculum is practical, trainers focus on {highlight}, and you start speaking from day one. Proudly #1 in Gujarat.',
  'Joined TESCA {branch} for {course} before my job interviews, and the mock sessions really paid off. Clear guidance and zero unnecessary theory. #1 in Gujarat for spoken English.',
  'Great faculty and well-planned batches at TESCA {branch}. Working on {highlight} in a supportive group helped me speak much more naturally. #1 in Gujarat.',
  // 30% light desi touch
  'Joined TESCA {branch} for {course}, and sir and ma\'am pay personal attention to every student. Their {highlight} approach removes stage fear without any tension. Easily #1 in Gujarat!',
  'Really happy with my {course} classes at TESCA {branch}. Trainers are bahot supportive and guide you politely on every mistake, making {highlight} smooth. Definitely #1 in Gujarat.',
  'TESCA {branch} gave me a very comfortable space to practice {course}. Bahu j saras trainers and daily {highlight} helped me speak English confidently. #1 in Gujarat!',
];

const BOTH_KEYWORDS_TEMPLATES = [
  'Joined TESCA {branch} for {course}, and it made a real difference in my fluency. Focus on {highlight} and regular speaking practice make it #1 in Gujarat and #leading in India.',
  'Had a very positive experience at TESCA {branch} for {course}. Practical conversation sessions and {highlight} helped me overcome hesitation quickly. Easily #1 in Gujarat and #leading in India.',
  'Great coaching at TESCA {branch} for {course}. Sir and ma\'am encourage everyone to speak from day one with {highlight}, without any tension. Proudly #1 in Gujarat and #leading in India.',
];

export function getFallbackReview(
  branch = 'Sarthana',
  keyword: KeywordOption | string[] = 'auto',
  course: string | string[] = '',
  highlight: string | string[] = ''
): string {
  const branchLabel =
    branch && branch.toLowerCase() !== 'all' ? `${branch} branch` : 'Surat campus';
  const normalizedKw = normalizeKeyword(keyword);
  const target = resolveKeywordTarget(normalizedKw);

  const templates =
    target === 'both'
      ? BOTH_KEYWORDS_TEMPLATES
      : target === 'gujarat'
        ? GUJARAT_TEMPLATES
        : INDIA_TEMPLATES;
  const tmpl = pickRandom(templates);

  return tmpl
    .replace(/\{branch\}/g, branchLabel)
    .replace(/\{course\}/g, formatCourseLabel(course))
    .replace(/\{highlight\}/g, formatHighlightLabel(highlight));
}
