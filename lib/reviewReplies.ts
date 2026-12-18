import type { ReviewLanguage } from './reviewFallback';

export const TESCA_BRANCHES = [
  {
    id: 'sarthana',
    name: 'Sarthana',
    reviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJs1mzR4ZP4DsR_nxj9fVK9hE',
  },
  {
    id: 'mota-varachha',
    name: 'Mota Varachha',
    reviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJ--Crp_9P4DsRkebwB7VAwdc',
  },
  {
    id: 'hirabaug',
    name: 'Hirabaug',
    reviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJqWBkuQRP4DsRBkUta6iHrtQ',
  },
  {
    id: 'yogichowk',
    name: 'Yogichowk',
    reviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJRRqbCQBP4DsRIA3B-fYSDXk',
  },
] as const;

export interface OwnerReplyTimingSuggestion {
  windowLabel: string;
  tip: string;
}

const WAIT_WINDOWS: OwnerReplyTimingSuggestion[] = [
  {
    windowLabel: 'Wait 4 to 9 hours',
    tip: 'Avoid replying within seconds so every branch response reads genuine and human.',
  },
  {
    windowLabel: 'Wait 7 to 15 hours',
    tip: 'Same-day staggered replies help keep your Google Business Profile active naturally.',
  },
  {
    windowLabel: 'Wait 12 to 24 hours',
    tip: 'Replying the next day spreads timestamps organically across different clients.',
  },
  {
    windowLabel: 'Wait 18 to 36 hours',
    tip: 'Varied reply gaps prevent patterned responses when multiple students review together.',
  },
];

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function cleanOwnerReplyName(name: unknown): string {
  return String(name || '')
    .replace(/[^\p{L}\p{N}\s.'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

export function getRandomReplyWaitWindow(): OwnerReplyTimingSuggestion {
  return pickRandom(WAIT_WINDOWS);
}

function resolveTopicPhrase(topic: string, language: ReviewLanguage): string {
  const clean = topic.trim();
  if (!clean) {
    if (language === 'gu') return 'તમારા સ્પોકન ઇંગ્લિશ, IELTS અને વિઝા માર્ગદર્શન';
    if (language === 'hi') return 'आपके स्पोकन इंग्लिश, IELTS और वीज़ा मार्गदर्शन';
    return 'your coaching and visa guidance';
  }
  if (language === 'gu') return `તમારા ${clean}`;
  if (language === 'hi') return `आपके ${clean}`;
  return `your ${clean}`;
}

export function getFallbackOwnerReply(opts: {
  reviewerName: string;
  branch?: string;
  topic?: string;
  language?: ReviewLanguage;
}): string {
  const name = cleanOwnerReplyName(opts.reviewerName) || 'Friend';
  const branch = (opts.branch || 'Sarthana').trim() || 'Sarthana';
  const lang: ReviewLanguage =
    opts.language === 'gu' || opts.language === 'hi' ? opts.language : 'en';
  const topicPhrase = resolveTopicPhrase(opts.topic || '', lang);

  if (lang === 'gu') {
    const guTemplates = [
      `ખૂબ ખૂબ આભાર, ${name}! અમારી TESCA ${branch} (સુરત) ટીમ પર ${topicPhrase} માટે વિશ્વાસ મૂક્યો તેનો અમને આનંદ છે. સુરત અને ગુજરાતના વિદ્યાર્થીઓને સાચી અને પારદર્શક સલાહ આપવી એ અમારો ધ્યેય છે. આગળની સફળતા માટે શુભકામનાઓ!`,
      `${name}, તમારા પ્રતિભાવ બદલ હૃદયપૂર્વક ધન્યવાદ! ${topicPhrase} દરમિયાન અમારા ટ્રેનર્સ અને કાઉન્સેલર્સનું માર્ગદર્શન ઉપયોગી રહ્યું તે જાણીને ખુશી થઈ. TESCA ${branch}, સુરત તરફથી ખૂબ શુભેચ્છાઓ!`,
      `તમારા પ્રોત્સાહક શબ્દો બદલ આભાર, ${name}! ${topicPhrase} વિશે તમારો અનુભવ સરળ રહ્યો તે અમારા માટે મોટી વાત છે. કોઈ પણ મદદ માટે અમારી ${branch} શાખાનો સંપર્ક કરતા રહેજો!`,
    ];
    return pickRandom(guTemplates);
  }

  if (lang === 'hi') {
    const hiTemplates = [
      `बहुत-बहुत धन्यवाद, ${name}! सूरत की TESCA ${branch} टीम पर ${topicPhrase} के लिए भरोसा करने के लिए हम आभारी हैं. गुजरात के छात्रों को स्पष्ट और सही मार्गदर्शन देना हमारी प्राथमिकता है. उज्ज्वल भविष्य की शुभकामनाएँ!`,
      `${name}, इस प्यारे रिव्यू के लिए दिल से शुक्रिया! यह जानकर खुशी हुई कि ${topicPhrase} में हमारे ट्रेनर्स और काउंसलर्स की गाइडेंस आपके काम आई. TESCA ${branch}, सूरत की ओर से शुभकामनाएँ!`,
      `आपके प्रोत्साहन के लिए धन्यवाद, ${name}! ${topicPhrase} का सफर हमारे साथ अच्छा रहा, यह जानकर पूरी टीम खुश है. आगे भी किसी सलाह के लिए हमारी ${branch} ब्रांच हमेशा आपके साथ है!`,
    ];
    return pickRandom(hiTemplates);
  }

  const enTemplates = [
    `Thank you, ${name}, for your kind words! We are delighted our guidance around ${topicPhrase} at TESCA ${branch}, Surat made a real difference for you. Wishing you continued confidence and success ahead!`,
    `We sincerely appreciate your feedback, ${name}! Helping you with ${topicPhrase} was a pleasure for our trainers and counsellors at TESCA ${branch} in Surat, Gujarat. Stay in touch anytime!`,
    `Thank you so much for sharing this, ${name}! Your trust in TESCA ${branch} (Surat) for ${topicPhrase} encourages our team every day. Best wishes for all your upcoming goals!`,
    `Grateful for your review, ${name}! Glad to hear ${topicPhrase} felt structured and supportive at our ${branch} branch in Surat. Congratulations and best regards from the TESCA team!`,
  ];
  return pickRandom(enTemplates);
}
