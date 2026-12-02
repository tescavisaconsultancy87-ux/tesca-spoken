export type KeywordOption = 'auto' | 'surat' | 'gujarat';

export function normalizeKeyword(value: unknown): KeywordOption {
  if (typeof value !== 'string') return 'auto';
  const normalized = value.trim().toLowerCase();
  if (normalized === 'surat' || normalized.includes('surat')) return 'surat';
  if (normalized === 'gujarat' || normalized.includes('gujarat')) return 'gujarat';
  return 'auto';
}

export function resolveKeywordTarget(keyword: KeywordOption): 'surat' | 'gujarat' {
  if (keyword === 'surat' || keyword === 'gujarat') return keyword;
  return Math.random() < 0.5 ? 'surat' : 'gujarat';
}

const SURAT_TEMPLATES = [
  'Joined TESCA Spoken English at the {branch} and my speaking confidence improved drastically. Friendly trainers focus on practical conversation rather than boring grammar rules. Truly the #1 spoken English institute in Surat!',
  'Had an incredible learning experience at TESCA {branch}. Interactive group discussions and personal speaking practice removed my stage fear completely. Hands down #1 in Surat for spoken English!',
  'Highly recommend TESCA {branch}—easily the #1 English speaking institute in Surat! Trainers explain concepts simply and help every student speak fluently without hesitation.',
  'Enrolled at TESCA {branch} to improve my spoken English for job interviews. Personal attention and mock interviews proved why it is #1 in Surat. Grateful to the entire team!',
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
  const templates = target === 'gujarat' ? GUJARAT_TEMPLATES : SURAT_TEMPLATES;
  const tmpl = templates[Math.floor(Math.random() * templates.length)];
  return tmpl.replace(/\{branch\}/g, branchLabel);
}
