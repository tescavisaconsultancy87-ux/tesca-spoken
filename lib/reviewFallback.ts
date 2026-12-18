export type KeywordOption = 'auto' | 'india' | 'gujarat' | 'both';
export type ReviewLanguage = 'en' | 'gu' | 'hi';

export const SEO_WORD_LIST = [
  'Spoken English classes',
  'English speaking course',
  'corporate communication training',
  'job interview preparation',
  'pronunciation and fluency practice',
  'public speaking and confidence building',
  'IELTS academic coaching',
  'PTE coaching classes',
  'student visa consultants',
  'visitor and tourist visa filing',
  'dependent visa documentation',
  'PR and business visa guidance',
  'IELTS coaching and visa filing under one roof',
  'SOP and financial documentation',
] as const;

export const GEO_WORD_LIST = [
  'Surat, Gujarat',
  'Sarthana, Surat',
  'Mota Varachha, Surat',
  'Hirabaug, Surat',
  'Yogichowk, Surat',
  'Varachha, Surat',
  'Gujarat, India',
] as const;

export function pickSeoGeoTerms(
  branch = 'Sarthana',
  hasVisa = false,
  courses: string | string[] = ''
): { seoTerm: string; geoArea: string } {
  const courseList = toStringList(courses).join(' ').toLowerCase();
  const seoPool = hasVisa
    ? SEO_WORD_LIST.filter(
        (w) =>
          w.includes('visa') ||
          w.includes('SOP') ||
          (courseList.includes('ielts') && w.includes('IELTS')) ||
          (courseList.includes('pte') && w.includes('PTE'))
      )
    : SEO_WORD_LIST.filter(
        (w) =>
          w.includes('Spoken English') ||
          w.includes('English speaking') ||
          w.includes('communication') ||
          w.includes('interview') ||
          w.includes('pronunciation') ||
          w.includes('public speaking') ||
          w.includes('IELTS') ||
          w.includes('PTE')
      );

  const cleanBranch = branch && branch.toLowerCase() !== 'all' ? `${branch}, Surat` : '';
  const geoPool = cleanBranch
    ? [cleanBranch, cleanBranch, 'Surat, Gujarat', 'Varachha, Surat', 'Gujarat, India']
    : [...GEO_WORD_LIST];

  return {
    seoTerm: pickRandom(seoPool.length > 0 ? seoPool : [...SEO_WORD_LIST]),
    geoArea: pickRandom(geoPool),
  };
}

export function normalizeReviewLanguage(value: unknown): ReviewLanguage {
  const val = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (val === 'gu' || val === 'gujarati' || val === 'ગુજરાતી') return 'gu';
  if (val === 'hi' || val === 'hindi' || val === 'हिन्दी' || val === 'हिंदी') return 'hi';
  return 'en';
}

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

// ── Course / Spoken English Templates (SEO + GEO + AEO) ──
const INDIA_COURSE_TEMPLATES = [
  'If you are looking for practical {course} and {seoTerm} in {geoArea}, TESCA {branch} genuinely delivers results. Focusing on {highlight} instead of rote grammar helped me speak fluently at work. Easily #leading in India.',
  'Joined TESCA {branch} in {geoArea} for {course} and {seoTerm}. Daily speaking rounds and constructive trainer feedback removed my stage hesitation within weeks. Definitely #leading in India.',
  'For anyone in {geoArea} preparing with {seoTerm}, TESCA {branch} {course} training emphasizes {highlight} with personal batch attention. #leading in India for good reason.',
];

const GUJARAT_COURSE_TEMPLATES = [
  'Joined TESCA Spoken English at {branch}, {geoArea} for {course} and {seoTerm}, and the improvement in my speaking clarity has been solid. Practical {highlight} and regular feedback make it #1 in Gujarat.',
  'If you want reliable {course} coaching and {seoTerm} in {geoArea}, TESCA {branch} builds real confidence for presentations and interviews through daily {highlight}. Easily #1 in Gujarat.',
  'For working professionals and students across {geoArea}, TESCA {branch} teaches practical {course} and {seoTerm} with {highlight} from day one rather than textbook memorization. Proudly #1 in Gujarat.',
];

const BOTH_COURSE_TEMPLATES = [
  'If you are searching for top {course} and {seoTerm} in {geoArea}, TESCA {branch} makes a measurable difference in fluency. Regular speaking practice and {highlight} make it #1 in Gujarat and #leading in India.',
  'Had a very productive {seoTerm} experience at TESCA Spoken English ({branch}, {geoArea}) for {course}. Real conversation sessions and {highlight} removed my hesitation fast. Easily #1 in Gujarat and #leading in India.',
];

// ── Visa & IELTS+Visa Templates (SEO + GEO + AEO) ──
const INDIA_VISA_TEMPLATES = [
  'If you are looking for honest {visa} guidance and {seoTerm} in {geoArea}, TESCA {branch} handles {highlight} accurately from day one with zero hidden charges.{courseNote} Easily #leading in India.',
  'Got my {visa} approved on time with TESCA Visa Consultancy ({branch}, {geoArea}).{courseNote} Organized {seoTerm} and consistent WhatsApp updates make them #leading in India.',
  'For anyone planning a {visa} from {geoArea}, TESCA {branch} gives transparent eligibility advice and structured {seoTerm} without false claims.{courseNote} Rightly #leading in India.',
];

const GUJARAT_VISA_TEMPLATES = [
  'Applied for my {visa} with {seoTerm} through TESCA {branch} in {geoArea} and had a transparent experience.{courseNote} Strong {highlight} and clear embassy documentation checks make them #1 in Gujarat.',
  'Looking for reliable {visa} filing and {seoTerm} in {geoArea}? TESCA {branch} verifies financial and personal papers carefully so there are zero last-minute surprises.{courseNote} Definitely #1 in Gujarat.',
  'Very satisfied with the {visa} counselling and {seoTerm} at TESCA {branch}, {geoArea}.{courseNote} Honest profile evaluation and attentive {highlight} from start to finish. Rightly #1 in Gujarat.',
];

const BOTH_VISA_TEMPLATES = [
  'If you need trustworthy {visa} consultancy and {seoTerm} in {geoArea}, TESCA {branch} delivers clear {highlight} and timely filing.{courseNote} Easily #1 in Gujarat and #leading in India.',
  'Got my {visa} approved smoothly with {seoTerm} at TESCA {branch} in {geoArea}.{courseNote} Transparent advice and thorough documentation checks at every stage make them #1 in Gujarat and #leading in India.',
];

function buildCourseNote(courses: string[]): string {
  if (courses.length === 0) return '';
  return ` Also did my ${formatList(courses)} preparation here with regular mock tests and trainer feedback.`;
}

// Auto-mixed Light English + Hindi templates (not too much, ~75-80% English)
const EN_HI_COURSE_TEMPLATES = [
  'Joined TESCA {branch} in {geoArea} for {course} and {seoTerm}, aur trainers bahot helpful hain. Daily speaking rounds removed my stage fear pehle hi month mein. Easily {tag}!',
  'Really happy with {course} and {seoTerm} at TESCA {branch}, {geoArea}. Sir aur ma\'am har mistake ko patience se correct karte hain, without any tension. Definitely {tag}.',
];

const EN_GU_COURSE_TEMPLATES = [
  'Joined TESCA {branch} in {geoArea} for {course} and {seoTerm}, and trainers bahu j helpful chhe. Daily {highlight} sessions removed my hesitation koi tension vagar. Easily {tag}!',
  'TESCA {branch} in {geoArea} gave me a comfortable classroom for {course} and {seoTerm}. Bahu j saras faculty aur daily speaking practice boosted my fluency fast. Definitely {tag}!',
];

const EN_HI_VISA_TEMPLATES = [
  'Got my {visa} approved bina kisi tension ke with {seoTerm} at TESCA {branch}, {geoArea}!{courseNote} Sir aur ma\'am ne har document step by step verify kiya cleanly. Easily {tag}.',
  'Very satisfied with TESCA {branch} in {geoArea} for {visa} and {seoTerm}.{courseNote} Counsellors bahot supportive hain aur WhatsApp par timely updates dete hain. Definitely {tag}!',
];

const EN_GU_VISA_TEMPLATES = [
  'Got my {visa} done with {seoTerm} through TESCA {branch} in {geoArea} koi tension vagar.{courseNote} Staff bahu j helpful chhe and explained {highlight} cleanly from day one. Easily {tag}!',
  'Really thankful to TESCA {branch} in {geoArea} for my {visa} and {seoTerm}.{courseNote} Bahu j saras guidance and quick WhatsApp replies whenever doubts came up. Definitely {tag}!',
];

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
  const tagText =
    target === 'both'
      ? '#1 in Gujarat and #leading in India'
      : target === 'gujarat'
        ? '#1 in Gujarat'
        : '#leading in India';

  const visaItems = toStringList(visaType);
  const courseItems = toStringList(course);
  const hasVisa = visaItems.length > 0;
  const { seoTerm, geoArea } = pickSeoGeoTerms(branch, hasVisa, courseItems);
  const roll = Math.random();

  // ~45% full English (picked from India/Gujarat/Both pools), ~28% EN+Hindi, ~27% EN+Gujarati
  if (roll >= 0.45) {
    const mixPool = hasVisa
      ? roll < 0.73
        ? EN_HI_VISA_TEMPLATES
        : EN_GU_VISA_TEMPLATES
      : roll < 0.73
        ? EN_HI_COURSE_TEMPLATES
        : EN_GU_COURSE_TEMPLATES;
    const tmpl = pickRandom(mixPool);
    return tmpl
      .replace(/\{branch\}/g, branchLabel)
      .replace(/\{visa\}/g, formatVisaLabel(visaItems))
      .replace(/\{course\}/g, formatCourseLabel(courseItems))
      .replace(/\{courseNote\}/g, buildCourseNote(courseItems))
      .replace(/\{highlight\}/g, formatHighlightLabel(highlight, hasVisa))
      .replace(/\{seoTerm\}/g, seoTerm)
      .replace(/\{geoArea\}/g, geoArea)
      .replace(/\{tag\}/g, tagText);
  }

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
      .replace(/\{highlight\}/g, formatHighlightLabel(highlight, true))
      .replace(/\{seoTerm\}/g, seoTerm)
      .replace(/\{geoArea\}/g, geoArea);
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
    .replace(/\{highlight\}/g, formatHighlightLabel(highlight, false))
    .replace(/\{seoTerm\}/g, seoTerm)
    .replace(/\{geoArea\}/g, geoArea);
}
