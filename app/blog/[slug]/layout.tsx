import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { pickUniqueBlogImage } from '@/lib/blogImages';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;

  try {
    const post = await db.getBlogPostBySlug(slug);

    if (post) {
      const resolvedImage = post.image_url || pickUniqueBlogImage(post);
      return {
        title: `${post.title} — TESCA Spoken English Blog`,
        description: post.excerpt?.substring(0, 160) || 'Read this article from the TESCA Spoken English blog.',
        alternates: {
          canonical: `https://tesca.co/blog/${slug}`,
        },
        openGraph: {
          title: post.title,
          description: post.excerpt?.substring(0, 160) || 'Read this article from the TESCA Spoken English blog.',
          url: `https://tesca.co/blog/${slug}`,
          type: 'article',
          publishedTime: post.created_at,
          authors: [post.author || 'TESCA Spoken English'],
          images: [{ url: resolvedImage, width: 1200, height: 630 }],
        },
        twitter: {
          card: 'summary_large_image',
          title: post.title,
          description: post.excerpt?.substring(0, 160) || 'Read this article from the TESCA Spoken English blog.',
          images: [resolvedImage],
        },
      };
    }
  } catch (err) {
    console.error('Failed to load blog post metadata:', err);
  }

  return {
    title: 'Blog Post — TESCA Spoken English',
    description: 'Read expert articles on spoken English and exam preparation.',
    alternates: {
      canonical: `https://tesca.co/blog/${slug}`,
    },
  };
}

export default function BlogPostLayout({ children }: { children: React.ReactNode }) {
  return children;
}
