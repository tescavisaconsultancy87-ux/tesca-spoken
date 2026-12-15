'use client';

import { useState, useEffect } from 'react';
import { useParams, notFound } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FloatingActions from '@/components/FloatingActions';
import WaveDivider from '@/components/WaveDivider';
import { db } from '@/lib/db';
import { Calendar, User, ArrowLeft } from 'lucide-react';
import Image from 'next/image';
import BlogReaderStats from '@/components/BlogReaderStats';

import { getCachedBlogPostBySlug, type BlogPostItem } from '@/lib/blogCache';
import { pickUniqueBlogImage } from '@/lib/blogImages';

export default function BlogPostPage() {
  const params = useParams();
  const slug = typeof params?.slug === 'string' ? params.slug : Array.isArray(params?.slug) ? params.slug[0] : '';

  const [post, setPost] = useState<BlogPostItem | null>(() => {
    if (typeof window !== 'undefined' && slug) {
      return getCachedBlogPostBySlug(slug);
    }
    return null;
  });

  const [loading, setLoading] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && slug) {
      return !getCachedBlogPostBySlug(slug);
    }
    return true;
  });

  useEffect(() => {
    if (!slug) return;
    let isMounted = true;

    async function loadWithSWR() {
      // If we already have the post cached, ensure it's rendered
      const cached = getCachedBlogPostBySlug(slug);
      if (cached) {
        setPost(cached);
        setLoading(false);
      }

      // Background revalidation or fetch
      try {
        const found = await db.getBlogPostBySlug(slug);
        if (!isMounted) return;
        if (found) {
          setPost(found);
        }
      } catch (err) {
        console.error('Failed to load blog post', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadWithSWR();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  const getCategoryStyle = (cat?: string) => {
    switch (cat) {
      case 'IELTS':
        return 'bg-indigo-50 text-indigo-700 border-indigo-100';
      case 'PTE':
        return 'bg-purple-50 text-purple-700 border-purple-100';
      case 'Spoken English':
      default:
        return 'bg-teal-50 text-teal-700 border-teal-100';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <main>
          <div className="pt-40 pb-20 text-center text-ink-muted">
            <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p className="mt-2 text-xs font-semibold">Loading post...</p>
          </div>
        </main>
        <Footer />
        <FloatingActions />
      </div>
    );
  }

  if (!post) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <article>
            {/* Hero */}
            <section className="relative overflow-hidden bg-gradient-to-br from-primary-50 via-white to-secondary-50 pt-40 pb-0 lg:pt-48 lg:pb-0">
              <div className="container-x relative z-10 max-w-3xl mx-auto pb-8">
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-600 transition-colors mb-8"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Blog
                </Link>

                <div className="space-y-4">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${getCategoryStyle(post.category)}`}>
                    {post.category || 'Spoken English'}
                  </span>

                  <h1 className="font-heading text-3xl font-bold leading-tight text-ink sm:text-4xl lg:text-5xl">
                    {post.title}
                  </h1>

                  <div className="flex items-center gap-4 flex-wrap text-sm text-ink-muted font-medium">
                    <span className="flex items-center gap-1.5">
                      <User className="h-4 w-4" />
                      {post.author}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4" />
                      {new Date(post.created_at).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                    <BlogReaderStats slug={post.slug} initialViews={post.views ?? 0} trackView />
                  </div>
                </div>
              </div>
              <WaveDivider position="bottom" fillColor="text-white" variant={1} className="mt-4" />
            </section>

            {/* Featured Image */}
            <div className="container-x max-w-md mx-auto -mt-8 relative z-20">
              <div className="relative aspect-square rounded-3xl overflow-hidden border border-black/5 shadow-soft-lg">
                <Image
                  src={post.image_url || pickUniqueBlogImage(post)}
                  alt={post.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 448px"
                  priority
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Content */}
            <section className="relative bg-white py-16 lg:py-20">
              <div className="container-x max-w-3xl mx-auto">
                {(() => {
                  const displayContent = (post.content && post.content.trim().length > 0) ? post.content : (post.excerpt || '');
                  
                  if (/<[a-z][\s\S]*>/i.test(displayContent)) {
                    return (
                      <div 
                        className="prose prose-sm sm:prose-base max-w-none prose-headings:font-heading prose-headings:text-ink prose-p:text-ink-muted prose-a:text-primary prose-strong:text-ink prose-ul:list-disc prose-ol:list-decimal"
                        dangerouslySetInnerHTML={{ __html: displayContent }}
                      />
                    );
                  }
                  
                  return (
                    <div className="prose prose-sm sm:prose-base max-w-none prose-headings:font-heading prose-headings:text-ink prose-p:text-ink-muted prose-a:text-primary prose-strong:text-ink">
                      {displayContent.split('\n').map((line, i) => {
                        if (line.startsWith('## ')) {
                          return <h2 key={i} className="text-xl font-bold text-ink mt-8 mb-4">{line.replace('## ', '')}</h2>;
                        }
                        if (line.startsWith('### ')) {
                          return <h3 key={i} className="text-lg font-bold text-ink mt-6 mb-3">{line.replace('### ', '')}</h3>;
                        }
                        if (line.startsWith('- ')) {
                          return <li key={i} className="text-ink-muted ml-4">{line.replace('- ', '')}</li>;
                        }
                        if (line.trim() === '') {
                          return <br key={i} />;
                        }
                        return <p key={i} className="text-ink-muted leading-relaxed mb-4">{line}</p>;
                      })}
                    </div>
                  );
                })()}

                <div className="mt-12 pt-8 border-t border-slate-100">
                  <Link
                    href="/blog"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-600 transition-colors"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to all posts
                  </Link>
                </div>
              </div>
            </section>
          </article>
      </main>
      <Footer />
      <FloatingActions />
    </div>
  );
}
