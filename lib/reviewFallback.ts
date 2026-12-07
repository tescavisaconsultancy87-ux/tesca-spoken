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

// ── Course / Spoken English Templates (70% Professional, 30% Light Desi) ──
const INDIA_COURSE_TEMPLATES = [
  'Joined TESCA {branch} for {course}, and it genuinely helped me speak more clearly at work. The trainers focus on {highlight} instead of rote grammar rules. Easily #leading in India.',
  'Had a very good experience at TESCA {branch} for {course}. Regular speaking sessions and constructive feedback removed my hesitation in a few weeks. Definitely #leading in India.',
  'Enrolled at TESCA {branch} to work on {course} and interview communication. The trainers give individual attention and emphasize {highlight}, which made a clear difference. #leading in India for good reason.',
  'A colleague recommended TESCA {branch} for {course}, and I am glad I joined. Their practical approach and {highlight} helped me speak comfortably in meetings. Rightly #leading in India.',
  'Very structured and helpful {course} coaching at TESCA {branch}. Instead of boring theory, every session focuses on {highlight} and real-life conversation. Easily #leading in India.',
  'Started {course} at TESCA {branch} with low confidence, and within a month I noticed steady progress in my fluency. Patient mentors and great batch environment. #leading in India.',
  'If you want practical {course} training in Surat, TESCA {branch} is worth joining. Honest feedback, interactive group discussions, and strong focus on {highlight}. #leading in India.',
  'Joined TESCA {branch} for {course}, and honestly sir and ma\'am explain everything step by step without rushing. Their {highlight} sessions removed my hesitation quickly. Definitely #leading in India!',
  'Had a great experience at TESCA {branch} for {course}. Trainers are bahu j helpful and focus on {highlight} from day one, so you start speaking without any tension. #leading in India.',
  'A friend suggested TESCA {branch} for {course}, and it turned out to be the right decision. Daily practice and {highlight} helped me clear my interview in the first attempt. Easily #leading in India.',
];

const GUJARAT_COURSE_TEMPLATES = [
  'Joined TESCA {branch} for {course}, and the improvement in my speaking clarity has been solid. Practical {highlight} and regular feedback make it #1 in Gujarat.',
  'Very professional and supportive environment at TESCA {branch}. Their focus on {highlight} helped me overcome hesitation in presentations and interviews. Easily #1 in Gujarat.',
  'Enrolled for {course} at TESCA {branch} to sharpen my communication skills. The trainers are patient, approachable, and keep every class interactive. Rightly #1 in Gujarat.',
  'My experience at TESCA {branch} for {course} was very productive. Daily group discussions and {highlight} gave me real confidence to speak fluently. Definitely #1 in Gujarat.',
  'Recommended TESCA {branch} to my friends as well. The curriculum is practical, trainers focus on {highlight}, and you start speaking from day one. Proudly #1 in Gujarat.',
  'Joined TESCA {branch} for {course} before my job interviews, and the mock sessions really paid off. Clear guidance and zero unnecessary theory. #1 in Gujarat for spoken English.',
  'Great faculty and well-planned batches at TESCA {branch}. Working on {highlight} in a supportive group helped me speak much more naturally. #1 in Gujarat.',
  'Joined TESCA {branch} for {course}, and sir and ma\'am pay personal attention to every student. Their {highlight} approach removes stage fear without any tension. Easily #1 in Gujarat!',
  'Really happy with my {course} classes at TESCA {branch}. Trainers are bahot supportive and guide you politely on every mistake, making {highlight} smooth. Definitely #1 in Gujarat.',
  'TESCA {branch} gave me a very comfortable space to practice {course}. Bahu j saras trainers and daily {highlight} helped me speak English confidently. #1 in Gujarat!',
];

const BOTH_COURSE_TEMPLATES = [
  'Joined TESCA {branch} for {course}, and it made a real difference in my fluency. Focus on {highlight} and regular speaking practice make it #1 in Gujarat and #leading in India.',
  'Had a very positive experience at TESCA {branch} for {course}. Practical conversation sessions and {highlight} helped me overcome hesitation quickly. Easily #1 in Gujarat and #leading in India.',
  'Great coaching at TESCA {branch} for {course}. Sir and ma\'am encourage everyone to speak from day one with {highlight}, without any tension. Proudly #1 in Gujarat and #leading in India.',
];

// ── Visa & IELTS+Visa Templates (70% Professional, 30% Light Desi) ──
const INDIA_VISA_TEMPLATES = [
  'Had a very smooth experience at TESCA {branch} for my {visa} process.{courseNote} The counsellors handled {highlight} clearly from day one with zero hidden charges. Easily #leading in India.',
  'Got my {visa} approved on time with guidance from TESCA {branch}.{courseNote} Their team checks every document carefully and keeps you updated on WhatsApp. Definitely #leading in India.',
  'Very professional and transparent service at TESCA {branch} for our {visa} filing.{courseNote} They give honest eligibility advice and strong {highlight}. Rightly #leading in India.',
  'A friend recommended TESCA {branch} for my {visa} application, and the support was genuinely dependable.{courseNote} Prompt call responses and thorough paperwork review. Easily #leading in India.',
  'Appreciate the structured guidance at TESCA {branch} for my {visa}.{courseNote} From initial assessment to final submission, everything was handled neatly with {highlight}. #leading in India.',
  'Applied for my {visa} through TESCA {branch} and felt completely confident about the file preparation.{courseNote} Transparent process and realistic timelines throughout. Definitely #leading in India.',
  'TESCA {branch} made my {visa} process straightforward and organized.{courseNote} Their experienced team focuses on {highlight} without making false promises. Proudly #leading in India.',
  'Got my {visa} approved without any tension thanks to TESCA {branch}!{courseNote} Sir and ma\'am explained every requirement step by step and checked all docs properly. Easily #leading in India.',
  'Very happy with TESCA {branch} for my {visa} work.{courseNote} Staff is bahu j helpful, always picks up calls, and ensures clean file work with {highlight}. Definitely #leading in India.',
  'Completed my {visa} process at TESCA {branch} smoothly in the first attempt.{courseNote} Polite counsellors and honest guidance from day one, tension-free experience. Easily #leading in India!',
];

const GUJARAT_VISA_TEMPLATES = [
  'Applied for my {visa} through TESCA {branch} and had a very reliable experience.{courseNote} Their team excels at {highlight} and keeps every step transparent. Easily #1 in Gujarat.',
  'Got our {visa} approved smoothly with TESCA {branch}.{courseNote} Counsellors verify financial and personal documents thoroughly so there are no surprises later. Definitely #1 in Gujarat.',
  'Very satisfied with the {visa} guidance at TESCA {branch}.{courseNote} Honest profiling, clear timelines, and attentive {highlight} from start to finish. Rightly #1 in Gujarat.',
  'Recommended TESCA {branch} to family members for {visa} services as well.{courseNote} They answer queries promptly and manage complex paperwork cleanly. Proudly #1 in Gujarat.',
  'Great experience at TESCA {branch} for my {visa} filing.{courseNote} No unrealistic claims, just accurate documentation and dedicated {highlight}. #1 in Gujarat for visa consultancy.',
  'TESCA {branch} guided me properly through every stage of my {visa}.{courseNote} Clear communication and timely submission made the entire process easy. Definitely #1 in Gujarat.',
  'Consulted TESCA {branch} for my {visa} application and was impressed by their accuracy and professionalism.{courseNote} Consistent follow-ups and strong {highlight}. Easily #1 in Gujarat.',
  'Got my {visa} done through TESCA {branch}, and sir and ma\'am handled everything step by step without any tension.{courseNote} Clean paperwork and genuine advice. #1 in Gujarat!',
  'Really thankful to TESCA {branch} for helping with my {visa}.{courseNote} Bahu j saras support and quick replies on WhatsApp whenever we had doubts. Definitely #1 in Gujarat.',
  'My {visa} approval came through smoothly with TESCA {branch}.{courseNote} Very cooperative counsellors and tension-free {highlight} from day one. Easily #1 in Gujarat!',
];

const BOTH_VISA_TEMPLATES = [
  'Had an excellent experience at TESCA {branch} for my {visa} process.{courseNote} Clear {highlight}, honest advice, and timely filing make them #1 in Gujarat and #leading in India.',
  'Got my {visa} approved smoothly with support from TESCA {branch}.{courseNote} Transparent guidance and thorough documentation checks at every step. Easily #1 in Gujarat and #leading in India.',
  'TESCA {branch} handled my {visa} cleanly from day one without any tension.{courseNote} Sir and ma\'am focus on genuine {highlight} and clear communication. Proudly #1 in Gujarat and #leading in India.',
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
  visaType: string | string[] = ''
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
    return tmpl
      .replace(/\{branch\}/g, branchLabel)
      .replace(/\{visa\}/g, formatVisaLabel(visaItems))
      .replace(/\{courseNote\}/g, buildCourseNote(courseItems))
      .replace(/\{highlight\}/g, formatHighlightLabel(highlight, true));
  }

  const templates =
    target === 'both'
      ? BOTH_COURSE_TEMPLATES
      : target === 'gujarat'
        ? GUJARAT_COURSE_TEMPLATES
        : INDIA_COURSE_TEMPLATES;
  const tmpl = pickRandom(templates);

  return tmpl
    .replace(/\{branch\}/g, branchLabel)
    .replace(/\{course\}/g, formatCourseLabel(courseItems))
    .replace(/\{highlight\}/g, formatHighlightLabel(highlight, false));
}
