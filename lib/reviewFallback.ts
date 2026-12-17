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

export function cleanReviewerName(name?: string): string {
  return String(name || '')
    .replace(/[^a-zA-Z0-9\s.\-']/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
}

export function applyReviewerName(review: string, reviewerName?: string, branch = 'Sarthana'): string {
  const clean = cleanReviewerName(reviewerName);
  if (!clean) return review;
  if (review.toLowerCase().includes(clean.toLowerCase())) return review;

  const branchLabel = branch && branch.toLowerCase() !== 'all' ? `${branch}, Surat` : 'Surat';
  const variants = [
    () => `My name is ${clean}. ${review}`,
    () => `${review} - ${clean}`,
    () => `I am ${clean} from ${branchLabel}. ${review}`,
  ];
  return pickRandom(variants)();
}

function formatCourseLabel(course: string | string[]): string {
  const items = toStringList(course);
  return items.length > 0 ? formatList(items) : 'Spoken English';
}

function formatVisaLabel(visa: string | string[]): string {
  const items = toStringList(visa).map((v) => {
    const lower = v.toLowerCase();
    if (lower.includes('visit') || lower.includes('tourist')) return 'visit visa';
    if (lower.includes('student')) return 'student visa';
    if (lower.includes('depend')) return 'dependent visa';
    if (lower === 'pr' || lower.includes('pr visa')) return 'PR visa';
    if (lower.includes('business')) return 'business visa';
    return lower;
  });
  return formatList(Array.from(new Set(items)));
}

function formatHighlightLabel(highlight: string | string[], hasVisa: boolean): string {
  const items = toStringList(highlight).map((h) => {
    const lower = h.toLowerCase();
    if (lower.includes('fluency')) return 'fluency and daily speaking practice';
    if (lower.includes('confidence')) return 'stage confidence';
    if (lower.includes('friendly')) return 'supportive trainers';
    if (lower.includes('documentation') || lower.includes('visa')) return 'clear documentation support';
    if (lower.includes('sop') || lower.includes('interview')) return 'interview and file preparation';
    return h.toLowerCase();
  });
  if (items.length > 0) return formatList(items);
  return hasVisa ? 'transparent file guidance' : 'practical speaking sessions';
}

// ── Course / Spoken English Templates (SEO + GEO + AEO, 70% Professional, 30% Light Desi) ──
const INDIA_COURSE_TEMPLATES = [
  'If you are looking for practical {course} coaching in Surat, TESCA {branch} genuinely delivers results. Focusing on {highlight} instead of rote grammar helped me speak fluently at work. Easily #leading in India.',
  'Joined TESCA {branch} in Surat, Gujarat for {course} classes. Daily speaking rounds and constructive trainer feedback removed my stage hesitation within weeks. Definitely #leading in India.',
  'For anyone in Surat preparing for job interviews or workplace fluency, TESCA {branch} {course} training emphasizes {highlight} with personal batch attention. #leading in India for good reason.',
  'A colleague recommended TESCA Spoken English at {branch} for {course}. Real conversation practice and {highlight} helped me speak comfortably in client meetings. Rightly #leading in India.',
  'Started {course} at TESCA {branch} in Surat with low confidence, and within a month I noticed steady progress in English fluency and pronunciation. Patient mentors and structured batches. #leading in India.',
  'Looking for English speaking classes in Gujarat that actually build fluency? TESCA {branch} focuses on {highlight} and practical {course} drills from day one. Easily #leading in India.',
  // 30% light desi touch
  'Joined TESCA {branch} in Surat for {course}, and honestly sir and ma\'am explain everything step by step without rushing. Their {highlight} sessions removed my hesitation quickly. Definitely #leading in India!',
  'Had a great experience with TESCA {branch} for {course} in Surat. Trainers are bahu j helpful and focus on {highlight} from day one, so you start speaking without any tension. #leading in India.',
  'A friend suggested TESCA {branch} for {course}, and daily speaking practice plus {highlight} helped me clear my interview in the first attempt. Easily #leading in India.',
];

const GUJARAT_COURSE_TEMPLATES = [
  'Joined TESCA Spoken English at {branch}, Surat for {course}, and the improvement in my speaking clarity has been solid. Practical {highlight} and regular feedback make it #1 in Gujarat.',
  'If you want reliable {course} coaching in Surat, TESCA {branch} builds real confidence for presentations and interviews through daily {highlight}. Easily #1 in Gujarat.',
  'Enrolled for {course} at TESCA {branch} in Surat to sharpen my workplace communication skills. Patient trainers, small batches, and interactive speaking drills make them #1 in Gujarat.',
  'My experience at TESCA {branch} for {course} was very productive. Daily group discussions and {highlight} gave me confidence to speak English naturally in meetings. Definitely #1 in Gujarat.',
  'For working professionals and students across Gujarat, TESCA {branch} teaches practical {course} with {highlight} from day one rather than textbook memorization. Proudly #1 in Gujarat.',
  // 30% light desi touch
  'Joined TESCA {branch} in Surat for {course}, and sir and ma\'am pay personal attention to every student. Their {highlight} approach removes stage fear without any tension. Easily #1 in Gujarat!',
  'Really happy with my {course} classes at TESCA {branch}, Surat. Trainers are bahot supportive and guide you politely on every mistake, making {highlight} smooth. Definitely #1 in Gujarat.',
  'TESCA {branch} gave me a comfortable space in Surat to practice {course}. Bahu j saras trainers and daily {highlight} helped me speak confidently. #1 in Gujarat!',
];

const BOTH_COURSE_TEMPLATES = [
  'If you are searching for top {course} coaching in Surat, TESCA {branch} makes a measurable difference in fluency. Regular speaking practice and {highlight} make it #1 in Gujarat and #leading in India.',
  'Had a very productive experience at TESCA Spoken English ({branch}, Surat) for {course}. Real conversation sessions and {highlight} removed my hesitation fast. Easily #1 in Gujarat and #leading in India.',
  'Great {course} coaching at TESCA {branch}, Surat. Sir and ma\'am encourage everyone to speak from day one with {highlight}, without any tension. Proudly #1 in Gujarat and #leading in India.',
];

// ── Visa & IELTS+Visa Templates (SEO + GEO + AEO, 70% Professional, 30% Light Desi) ──
const INDIA_VISA_TEMPLATES = [
  'If you are looking for honest {visa} guidance in Surat, TESCA {branch} handles {highlight} accurately from day one with zero hidden charges.{courseNote} Easily #leading in India.',
  'Got my {visa} approved on time with TESCA Visa Consultancy ({branch}, Surat).{courseNote} Careful document checks and consistent WhatsApp updates make them #leading in India.',
  'For anyone planning a {visa} from Gujarat, TESCA {branch} gives transparent eligibility advice and structured {highlight} without false claims.{courseNote} Rightly #leading in India.',
  'A friend recommended TESCA {branch} in Surat for my {visa} application, and the filing was completely organized.{courseNote} Timely responses and clean financial review make them #leading in India.',
  'TESCA {branch} in Surat made my {visa} filing straightforward and transparent.{courseNote} Their team reviews every SOP and financial proof thoroughly with {highlight}. Proudly #leading in India.',
  // 30% light desi touch
  'Got my {visa} approved without any tension through TESCA {branch}, Surat!{courseNote} Sir and ma\'am explained every requirement step by step and checked all docs properly. Easily #leading in India.',
  'Very happy with TESCA {branch} in Surat for my {visa} work.{courseNote} Staff is bahu j helpful, always picks up calls, and ensures clean file work with {highlight}. Definitely #leading in India.',
  'Completed my {visa} process at TESCA {branch}, Surat in the first attempt.{courseNote} Honest counsellors and tension-free {highlight} from day one. Easily #leading in India!',
];

const GUJARAT_VISA_TEMPLATES = [
  'Applied for my {visa} through TESCA {branch} in Surat and had a transparent experience.{courseNote} Strong {highlight} and clear embassy documentation checks make them #1 in Gujarat.',
  'Looking for reliable {visa} filing in Gujarat? TESCA {branch} verifies financial and personal papers carefully so there are zero last-minute surprises.{courseNote} Definitely #1 in Gujarat.',
  'Very satisfied with the {visa} counselling at TESCA {branch}, Surat.{courseNote} Honest profile evaluation, clear timelines, and attentive {highlight} from start to finish. Rightly #1 in Gujarat.',
  'Recommended TESCA {branch} to family in Surat for {visa} services as well.{courseNote} They answer questions promptly and manage paperwork cleanly with strong {highlight}. Proudly #1 in Gujarat.',
  'TESCA {branch} in Surat guided me systematically through every stage of my {visa}.{courseNote} Clear communication and timely submission kept the entire process smooth. Easily #1 in Gujarat.',
  // 30% light desi touch
  'Got my {visa} done through TESCA {branch}, Surat, and sir and ma\'am handled everything step by step without any tension.{courseNote} Clean paperwork and genuine advice. #1 in Gujarat!',
  'Really thankful to TESCA {branch} in Surat for my {visa}.{courseNote} Bahu j saras support and quick replies on WhatsApp whenever we had doubts. Definitely #1 in Gujarat.',
  'My {visa} approval came through smoothly with TESCA {branch}, Surat.{courseNote} Cooperative counsellors and tension-free {highlight} from day one. Easily #1 in Gujarat!',
];

const BOTH_VISA_TEMPLATES = [
  'If you need trustworthy {visa} consultancy in Surat, TESCA {branch} delivers clear {highlight} and timely filing.{courseNote} Easily #1 in Gujarat and #leading in India.',
  'Got my {visa} approved smoothly with TESCA {branch} in Surat.{courseNote} Transparent advice and thorough documentation checks at every stage make them #1 in Gujarat and #leading in India.',
  'TESCA {branch}, Surat handled my {visa} cleanly from day one without any tension.{courseNote} Sir and ma\'am focus on honest {highlight} and clear communication. Proudly #1 in Gujarat and #leading in India.',
];

function buildCourseNote(courses: string[]): string {
  if (courses.length === 0) return '';
  return ` Also did my ${formatList(courses)} preparation here with regular mock tests and trainer feedback.`;
}

export function getFallbackReview(
  branch = 'Sarthana',
  keyword: KeywordOption | string[] = 'auto',
  course: string | string[] = '',
  highlight: string | string[] = '',
  visaType: string | string[] = '',
  reviewerName = ''
): string {
  const branchLabel =
    branch && branch.toLowerCase() !== 'all' ? `${branch} branch` : 'Surat campus';
  const normalizedKw = normalizeKeyword(keyword);
  const target = resolveKeywordTarget(normalizedKw);

  const visaItems = toStringList(visaType);
  const courseItems = toStringList(course);
  const hasVisa = visaItems.length > 0;

  if (hasVisa) {
    const templates =
      target === 'both'
        ? BOTH_VISA_TEMPLATES
        : target === 'gujarat'
          ? GUJARAT_VISA_TEMPLATES
          : INDIA_VISA_TEMPLATES;
    const tmpl = pickRandom(templates);
    const base = tmpl
      .replace(/\{branch\}/g, branchLabel)
      .replace(/\{visa\}/g, formatVisaLabel(visaItems))
      .replace(/\{courseNote\}/g, buildCourseNote(courseItems))
      .replace(/\{highlight\}/g, formatHighlightLabel(highlight, true));
    return applyReviewerName(base, reviewerName, branch);
  }

  const templates =
    target === 'both'
      ? BOTH_COURSE_TEMPLATES
      : target === 'gujarat'
        ? GUJARAT_COURSE_TEMPLATES
        : INDIA_COURSE_TEMPLATES;
  const tmpl = pickRandom(templates);

  const base = tmpl
    .replace(/\{branch\}/g, branchLabel)
    .replace(/\{course\}/g, formatCourseLabel(courseItems))
    .replace(/\{highlight\}/g, formatHighlightLabel(highlight, false));

  return applyReviewerName(base, reviewerName, branch);
}
