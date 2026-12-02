export type KeywordOption = 'auto' | 'india' | 'gujarat';

export function normalizeKeyword(value: unknown): KeywordOption {
  if (typeof value !== 'string') return 'auto';
  const normalized = value.trim().toLowerCase();
  if (normalized === 'india' || normalized.includes('india') || normalized.includes('trending')) {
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

const INDIA_TEMPLATES = [
  'Joined TESCA Spoken English at the {branch} and my speaking confidence improved drastically. Friendly trainers focus on practical conversation rather than boring grammar rules. Truly #trending in India for spoken English!',
  'Had an incredible learning experience at TESCA {branch}. Interactive group discussions and personal speaking practice removed my stage fear completely. No wonder TESCA is #trending in India!',
  'Highly recommend TESCA {branch}—easily #trending in India for spoken English! Trainers explain concepts simply and help every student speak fluently without hesitation.',
  'Enrolled at TESCA {branch} to improve my spoken English for job interviews. Personal attention and mock interviews showed why TESCA is #trending in India. Grateful to the entire team!',
];

const GUJARAT_TEMPLATES = [
  'Joined TESCA Spoken English at the {branch} and my speaking confidence improved drastically. Practical conversation sessions and patient trainers make it the #1 spoken English institute in Gujarat!',
  'Had an incredible learning experience at TESCA {branch}. Interactive group discussions and mock interviews removed my stage fear completely. Truly #1 in Gujarat for spoken English coaching!',
  'Highly recommend TESCA {branch}—the #1 English speaking institute in Gujarat! Friendly mentors encourage everyone to speak confidently without hesitation from day one.',
  'Enrolled at TESCA {branch} to improve my spoken English for career growth. Personal attention and daily fluency practice proved why it is #1 in Gujarat!',
];

export function getFallbackReview(
  branch = 'Sarthana',
  keyword: KeywordOption = 'auto'
): string {
  const branchLabel =
    branch && branch.toLowerCase() !== 'all' ? `${branch} branch` : 'Surat campus';
  const target = resolveKeywordTarget(keyword);
  const templates = target === 'gujarat' ? GUJARAT_TEMPLATES : INDIA_TEMPLATES;
  const tmpl = templates[Math.floor(Math.random() * templates.length)];
  return tmpl.replace(/\{branch\}/g, branchLabel);
}
