export type KeywordOption = 'auto' | 'india' | 'gujarat';

export function normalizeKeyword(value: unknown): KeywordOption {
  if (typeof value !== 'string') return 'auto';
  const normalized = value.trim().toLowerCase();
  if (
    normalized === 'india' ||
    normalized.includes('india') ||
    normalized.includes('leading') ||
    normalized.includes('trending')
  ) {
    return 'india';
  }
  if (normalized === 'gujarat' || normalized.includes('gujarat')) {
    return 'gujarat';
  }
  return 'auto';
}

export function resolveKeywordTarget(keyword: KeywordOption): 'india' | 'gujarat' {
  if (keyword === 'india' || keyword === 'gujarat') return keyword;
  return Math.random() < 0.5 ? 'india' : 'gujarat';
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function formatCourseLabel(course: string): string {
  const cleaned = course.trim();
  if (!cleaned || cleaned.toLowerCase() === 'all') return 'Spoken English';
  return cleaned;
}

function formatHighlightLabel(highlight: string): string {
  const lower = highlight.trim().toLowerCase();
  if (!lower || lower === 'all') return 'daily speaking practice';
  if (lower.includes('fluency')) return 'fluency and daily speaking';
  if (lower.includes('confidence')) return 'stage confidence';
  if (lower.includes('friendly')) return 'supportive trainers';
  return highlight.trim().toLowerCase();
}

const INDIA_TEMPLATES = [
  'Joined TESCA {branch} for {course} and honestly my hesitation is almost gone now. Sir and ma\'am focus on {highlight} instead of boring bookish grammar. Easily #leading in India!',
  'Earlier I used to get nervous speaking English in front of people, par TESCA {branch} me aane ke baad stage fear nikal gaya. Great batchmates and {highlight}. No doubt #leading in India!',
  'A friend suggested TESCA {branch} for {course} and it was totally worth it. Daily group discussions and mock interviews helped me speak properly without stopping. Definitely #leading in India right now.',
  'Bahot accha experience raha TESCA {branch} mein {course} ke liye! Trainers har student pe personal dhyan dete hain aur {highlight} pe kaam karwate hain. Easily #leading in India.',
  'Best part about TESCA {branch} is they make you speak from day one, no extra timepass. My {course} skills and job interview confidence improved a lot. 100% #leading in India!',
  'Big thanks to the trainers at TESCA {branch}. Joined for {course} because I struggled with fluency, and their {highlight} sessions really worked for me. Honestly #leading in India!',
  'Sach bolu toh {course} ke liye TESCA {branch} se better jagah Surat mein nahi mili. Friendly atmosphere hai aur bina judge kiye sikhate hain. Easily #leading in India!',
  'Started {course} at TESCA {branch} with zero confidence, and within a few weeks I could talk comfortably in meetings and interviews. Super helpful team, #leading in India for a reason.',
  'TESCA {branch} ma {course} join karyu ane sachhe j maro confidence bahu vadhi gayo chhe! Trainers {highlight} par bahu dhyan aape chhe ane koi judge nathi kartu. Easily #leading in India!',
  'Pehla English bolva ma bahu j dar lagto hato, pan TESCA {branch} na daily group discussions ane {highlight} thi dar nikli gayo. Surat ma best chhe, definitely #leading in India!',
  'Mara friend e {course} mate TESCA {branch} suggest karyu hatu ane experience bahu j saras rahyo. Sir ane ma\'am har student ne personal attention aape chhe. 100% #leading in India!',
];

const GUJARAT_TEMPLATES = [
  'Joined TESCA {branch} for {course} and honestly my English hesitation is gone now. Trainers push you to speak from day one with {highlight}. Easily #1 in Gujarat!',
  'Pehle English bolne mein bahot darr lagta tha, par TESCA {branch} ke group discussions aur {highlight} ne pura confidence de diya. Definitely #1 in Gujarat for spoken English!',
  'A friend in Surat told me about TESCA {branch} for {course}, and honestly best decision raha. No boring ratta, only practical speaking practice. No doubt #1 in Gujarat!',
  'Big thanks to sir and ma\'am at TESCA {branch}! Came here for {course} and {highlight}, and now I can face job interviews without any tension. Honestly #1 in Gujarat.',
  'Mera {course} experience TESCA {branch} mein ekdum mast raha. Trainers bahot patient hain aur har mistake ko pyaar se correct karte hain. 100% #1 in Gujarat!',
  'If you want practical {course} without boring grammar rules, visit TESCA {branch} once. Their {highlight} activities remove stage fear quickly. Easily #1 in Gujarat!',
  'Joined TESCA {branch} for {course} to improve my office communication. Daily roleplays and friendly trainers made a huge difference. No wonder it is #1 in Gujarat!',
  'Dil se thank you TESCA {branch} team! {course} batch mein daily speaking aur {highlight} ki wajah se aaj main bina ruke English bol pata hoon. Definitely #1 in Gujarat.',
  'TESCA {branch} ma {course} karyu ane have job interviews ma dar vagar English bolu chhu! Sir ane ma\'am {highlight} sathe step by step sikhvade chhe. Easily #1 in Gujarat!',
  'Boring grammar ratta vagar practical {course} sikhvu hoy toh TESCA {branch} best chhe. Ahiya nu environment bahu friendly chhe ane daily {highlight} karave chhe. No doubt #1 in Gujarat!',
  'Maro stage fear TESCA {branch} ma aavya pachi j gayo. {course} batch ma daily speaking practice ane trainers na support thi bahu farak padyo chhe. 100% #1 in Gujarat!',
];

export function getFallbackReview(
  branch = 'Sarthana',
  keyword: KeywordOption = 'auto',
  course = '',
  highlight = ''
): string {
  const branchLabel =
    branch && branch.toLowerCase() !== 'all' ? `${branch} branch` : 'Surat campus';
  const target = resolveKeywordTarget(keyword);
  const templates = target === 'gujarat' ? GUJARAT_TEMPLATES : INDIA_TEMPLATES;
  const tmpl = pickRandom(templates);

  return tmpl
    .replace(/\{branch\}/g, branchLabel)
    .replace(/\{course\}/g, formatCourseLabel(course))
    .replace(/\{highlight\}/g, formatHighlightLabel(highlight));
}
