export interface BlogImageCandidatePost {
  id?: string | number | null;
  slug?: string | null;
  title?: string | null;
  category?: string | null;
  excerpt?: string | null;
  content?: string | null;
  keywords?: string[] | null;
  image_url?: string | null;
}

interface ImagePoolEntry {
  url: string;
  categories: string[];
  keywords: string[];
}

/**
 * Verified 200 image/jpeg photos from Pexels & Unsplash (both permitted in next.config.ts).
 * Every entry is tagged with sub-topic keywords so posts receive relevant, non-repeating covers.
 */
export const TESCA_NEXT_IMAGE_POOL: ImagePoolEntry[] = [
  // Spoken English — conversation, confidence, interviews, workplace, daily practice
  {
    url: 'https://images.pexels.com/photos/4145153/pexels-photo-4145153.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['Spoken English', 'IELTS'],
    keywords: ['online', 'practice', 'listening', 'headphones', 'speaking', 'daily', 'self-study'],
  },
  {
    url: 'https://images.pexels.com/photos/5905709/pexels-photo-5905709.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['Spoken English'],
    keywords: ['classroom', 'teacher', 'speaking', 'batch', 'trainer', 'discussion'],
  },
  {
    url: 'https://images.pexels.com/photos/3184328/pexels-photo-3184328.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['Spoken English'],
    keywords: ['team', 'office', 'corporate', 'communication', 'meeting', 'career', 'presentation'],
  },
  {
    url: 'https://images.pexels.com/photos/3762800/pexels-photo-3762800.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['Spoken English', 'IELTS'],
    keywords: ['campus', 'library', 'university', 'student', 'reading', 'fluency'],
  },
  {
    url: 'https://images.pexels.com/photos/1181534/pexels-photo-1181534.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['Spoken English'],
    keywords: ['presentation', 'public speaking', 'confidence', 'stage', 'leadership', 'workshop'],
  },
  {
    url: 'https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['Spoken English'],
    keywords: ['interview', 'job', 'corporate', 'hr', 'business', 'workplace', 'collaboration'],
  },
  {
    url: 'https://images.pexels.com/photos/7129713/pexels-photo-7129713.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['Spoken English'],
    keywords: ['tutor', 'coaching', 'speaking', 'pronunciation', 'grammar', 'mentor'],
  },
  {
    url: 'https://images.pexels.com/photos/256417/pexels-photo-256417.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['Spoken English', 'IELTS'],
    keywords: ['vocabulary', 'dictionary', 'words', 'grammar', 'phrases', 'translate', 'think'],
  },
  {
    url: 'https://images.pexels.com/photos/5905902/pexels-photo-5905902.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['Spoken English'],
    keywords: ['notes', 'study', 'notebook', 'writing', 'notebook', 'habit', 'beginner'],
  },
  {
    url: 'https://images.unsplash.com/photo-1507537297725-24a1c029d3ca?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['Spoken English', 'IELTS'],
    keywords: ['interview', 'one-on-one', 'counsellor', 'cue card', 'feedback', 'speaking'],
  },
  {
    url: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['Spoken English'],
    keywords: ['group discussion', 'peers', 'students', 'conversation', 'team', 'club'],
  },
  {
    url: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['Spoken English'],
    keywords: ['job', 'interview', 'career', 'office', 'corporate', 'promotion', 'salary'],
  },
  {
    url: 'https://images.unsplash.com/photo-1552664730-d307ca884978?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['Spoken English'],
    keywords: ['meeting', 'presentation', 'client', 'professional', 'business english'],
  },
  {
    url: 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['Spoken English'],
    keywords: ['youth', 'college', 'seminar', 'speaking', 'confidence', 'hesitation'],
  },

  // IELTS — Band 7/8+, Writing Task 1/2, Speaking Cue Cards, Listening, Reading
  {
    url: 'https://images.pexels.com/photos/1438072/pexels-photo-1438072.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['IELTS', 'Spoken English'],
    keywords: ['ielts', 'students', 'study abroad', 'university', 'band', 'campus'],
  },
  {
    url: 'https://images.pexels.com/photos/5212702/pexels-photo-5212702.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['IELTS'],
    keywords: ['ielts', 'trainer', 'cambridge', 'coaching', 'speaking', 'mock test'],
  },
  {
    url: 'https://images.pexels.com/photos/210661/pexels-photo-210661.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['IELTS'],
    keywords: ['ielts', 'writing', 'task 2', 'essay', 'pen', 'grammar', 'cohesion'],
  },
  {
    url: 'https://images.pexels.com/photos/3771074/pexels-photo-3771074.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['IELTS'],
    keywords: ['ielts', 'reading', 'library', 'passage', 'skimming', 'academic'],
  },
  {
    url: 'https://images.pexels.com/photos/590022/pexels-photo-590022.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['IELTS'],
    keywords: ['ielts', 'task 1', 'chart', 'graph', 'data', 'report', 'band 8'],
  },
  {
    url: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['IELTS', 'Spoken English'],
    keywords: ['reading', 'books', 'ielts', 'vocabulary', 'collocation', 'academic'],
  },
  {
    url: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['IELTS'],
    keywords: ['exam', 'writing', 'essay', 'mock', 'time management', 'notes'],
  },
  {
    url: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['IELTS'],
    keywords: ['library', 'reading', 'research', 'academic', 'books', 'uk', 'canada'],
  },
  {
    url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['IELTS', 'Spoken English'],
    keywords: ['abroad', 'students', 'college', 'degree', 'visa', 'admission'],
  },
  {
    url: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['IELTS', 'Spoken English'],
    keywords: ['lecture', 'classroom', 'listening', 'academic', 'notes'],
  },
  {
    url: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['IELTS', 'Spoken English'],
    keywords: ['class', 'board', 'training', 'grammar', 'batch', 'surat'],
  },
  {
    url: 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['IELTS'],
    keywords: ['uk', 'university', 'study abroad', 'oxford', 'campus', 'student visa'],
  },

  // PTE — Computer-based test, AI scoring, Read Aloud, Repeat Sentence, WFD
  {
    url: 'https://images.pexels.com/photos/5212343/pexels-photo-5212343.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['PTE', 'Spoken English'],
    keywords: ['pte', 'computer', 'mock', 'trainer', 'guidance', 'score'],
  },
  {
    url: 'https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['PTE'],
    keywords: ['pte', 'dictation', 'strategy', 'laptop', 'practice', '65', '79'],
  },
  {
    url: 'https://images.pexels.com/photos/669615/pexels-photo-669615.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['PTE'],
    keywords: ['pte', 'describe image', 'graph', 'chart', 'template', 'scorecard'],
  },
  {
    url: 'https://images.pexels.com/photos/261909/pexels-photo-261909.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['PTE'],
    keywords: ['pte', 'reading', 'fill in the blanks', 'academic', 'notes'],
  },
  {
    url: 'https://images.pexels.com/photos/3184306/pexels-photo-3184306.jpeg?auto=compress&cs=tinysrgb&w=1200',
    categories: ['PTE', 'Spoken English'],
    keywords: ['pte', 'canada', 'australia', 'pr', 'visa', 'laptop'],
  },
  {
    url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['PTE'],
    keywords: ['pte', 'computer', 'online test', 'ai scoring', 'typing', 'dictation'],
  },
  {
    url: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['PTE'],
    keywords: ['pte', 'lab', 'screen', 'software', 'mock test', 'algorithm'],
  },
  {
    url: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['PTE', 'Spoken English'],
    keywords: ['laptop', 'remote', 'digital', 'online class', 'study'],
  },

  // Study Abroad Destinations & Visas (when posts cover UK/Canada/Australia/USA/Germany/Visa links)
  {
    url: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['IELTS', 'PTE'],
    keywords: ['uk', 'london', 'britain', 'ukvi', 'visa'],
  },
  {
    url: 'https://images.unsplash.com/photo-1517935706615-2717063c2225?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['IELTS', 'PTE'],
    keywords: ['canada', 'toronto', 'ircc', 'pr', 'pgwp', 'visa'],
  },
  {
    url: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['PTE', 'IELTS'],
    keywords: ['australia', 'sydney', 'melbourne', 'subclass 500', 'pr'],
  },
  {
    url: 'https://images.unsplash.com/photo-1562774053-701939374585?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['IELTS', 'Spoken English'],
    keywords: ['usa', 'university', 'f1', 'america', 'campus'],
  },
  {
    url: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?fm=jpg&q=80&w=1200&fit=crop',
    categories: ['IELTS', 'PTE'],
    keywords: ['abroad', 'flight', 'visa', 'travel', 'departure', 'intake'],
  },
];

function fnv1aHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function stripHtml(html: string): string {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Selects a unique cover photo matched to the post's topic/keywords and
 * excluding any URL already present in `usedUrls`.
 */
export function pickUniqueBlogImage(
  post: BlogImageCandidatePost,
  usedUrls: Set<string> = new Set(),
): string {
  const existing = post.image_url ? String(post.image_url).trim() : '';
  if (
    existing &&
    /^https?:\/\//i.test(existing) &&
    !/\/og-image\.jpg$/i.test(existing) &&
    !usedUrls.has(existing)
  ) {
    return existing;
  }

  const category = String(post.category || 'Spoken English').trim();
  const titleText = String(post.title || '').toLowerCase();
  const excerptText = String(post.excerpt || '').toLowerCase();
  const kwText = Array.isArray(post.keywords) ? post.keywords.join(' ').toLowerCase() : '';
  const bodySnippet = stripHtml(post.content || '').slice(0, 600).toLowerCase();
  const fullText = `${titleText} ${kwText} ${excerptText} ${bodySnippet}`;
  const highWeightText = `${titleText} ${kwText}`;

  const seed = fnv1aHash(String(post.slug || post.title || category || 'tesca-next'));

  const scored = TESCA_NEXT_IMAGE_POOL.map((entry, idx) => {
    let score = 0;
    if (entry.categories.includes(category)) score += 8;
    for (const kw of entry.keywords) {
      if (highWeightText.includes(kw)) score += 6;
      else if (fullText.includes(kw)) score += 2;
    }
    const tie = ((seed + idx * 2654435761) >>> 0) % 1000;
    return { url: entry.url, score, tie };
  });

  scored.sort((a, b) => (b.score !== a.score ? b.score - a.score : b.tie - a.tie));

  const unusedRelevant = scored.find((c) => c.score > 0 && !usedUrls.has(c.url));
  if (unusedRelevant) return unusedRelevant.url;

  const anyUnused = scored.find((c) => !usedUrls.has(c.url));
  if (anyUnused) return anyUnused.url;

  return scored[0]?.url || TESCA_NEXT_IMAGE_POOL[0].url;
}
