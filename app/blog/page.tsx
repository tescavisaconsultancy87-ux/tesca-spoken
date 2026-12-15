'use client';

import { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FloatingActions from '@/components/FloatingActions';
import WaveDivider from '@/components/WaveDivider';
import { db } from '@/lib/db';
import { Calendar, User, ArrowRight, Loader2 } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import BlogReaderStats, { useLiveBlogReaders } from '@/components/BlogReaderStats';

import {
  getCachedBlogPosts,
  setCachedBlogPosts,
  isBlogCacheFresh,
  type BlogPostItem,
} from '@/lib/blogCache';
import { pickUniqueBlogImage } from '@/lib/blogImages';

const CATEGORIES = ['Spoken English', 'IELTS', 'PTE'] as const;

export default function BlogPage() {
  const [openingSlug, setOpeningSlug] = useState<string | null>(null);
  const liveReadersBySlug = useLiveBlogReaders();
  const [posts, setPosts] = useState<BlogPostItem[]>(() => {
    if (typeof window !== 'undefined') {
      const cached = getCachedBlogPosts();
      if (cached && cached.length > 0) {
        return cached.filter((p) => p.published);
      }
    }
    return [];
  });

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [loading, setLoading] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const cached = getCachedBlogPosts();
      return !cached || cached.length === 0;
    }
    return true;
  });

  useEffect(() => {
    let isMounted = true;

    async function loadWithSWR() {
      // 1. Instantly display cached posts if available
      const cached = getCachedBlogPosts();
      if (cached && cached.length > 0) {
        setPosts(cached.filter((p) => p.published));
        setLoading(false);

        // If cache was refreshed within the fresh threshold, avoid hitting the DB
        if (isBlogCacheFresh()) {
          return;
        }
      }

      // 2. Background revalidation: check for newly posted or updated blogs
      try {
        const data = await db.getBlogPosts();
        if (!isMounted) return;

        const published = (data || []).filter((p: BlogPostItem) => p.published);
        setCachedBlogPosts(published);
        setPosts(published);
      } catch (err) {
        console.error('Failed to background revalidate blog posts', err);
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
  }, []);

  const getCategoryStyle = (cat?: string) => {
    switch (cat) {
      case 'IELTS':
        return 'bg-indigo-50/95 text-indigo-700 border-indigo-200/80';
      case 'PTE':
        return 'bg-purple-50/95 text-purple-700 border-purple-200/80';
      case 'Spoken English':
      default:
        return 'bg-teal-50/95 text-teal-700 border-teal-200/80';
    }
  };

  const resolvedImageBySlug = (() => {
    const used = new Set<string>();
    const map = new Map<string, string>();
    const oldestFirst = [...posts].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    for (const p of oldestFirst) {
      const chosen = pickUniqueBlogImage(p, used);
      used.add(chosen);
      map.set(p.slug, chosen);
    }
    return map;
  })();

  const filteredPosts = posts.filter((post) => {
    if (selectedCategory === 'All') return true;
    const postCat = post.category || 'Spoken English';
    return postCat === selectedCategory;
  });

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-primary-50 via-white to-secondary-50 pt-40 pb-0 lg:pt-48 lg:pb-0">
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <div className="absolute -top-20 right-0 h-72 w-72 rounded-full bg-primary/5 blur-3xl" />
            <div className="absolute bottom-0 -left-20 h-60 w-60 rounded-full bg-secondary/5 blur-3xl" />
          </div>

          <div className="container-x relative z-10 text-center max-w-3xl mx-auto space-y-6 pb-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary-50 border border-primary-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary">
              Our Blog
            </span>
            <h1 className="font-heading text-4xl font-bold leading-tight text-ink sm:text-5xl lg:text-6xl">
              Tips, Guides & Insights
              <br />
              <span className="gradient-text">for Better English</span>
            </h1>
            <p className="max-w-xl mx-auto text-lg leading-relaxed text-ink-muted">
              Expert advice, study strategies, and success stories to help you on your English learning journey.
            </p>
          </div>
          <WaveDivider position="bottom" fillColor="text-white" variant={1} className="mt-6" />
        </section>

        {/* Blog List */}
        <section className="relative bg-white py-16 lg:py-24">
          <div className="container-x">
            {/* Category Filter Tabs */}
            <div className="flex items-center justify-center gap-2 mb-12 flex-wrap">
              {['All', ...CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all duration-200 border ${
                    selectedCategory === cat
                      ? 'bg-primary text-white border-primary shadow-soft scale-105'
                      : 'bg-white text-ink-muted border-[#E8EDF3] hover:border-primary/30 hover:text-primary'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="py-12 text-center text-ink-muted">
                <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <p className="mt-2 text-xs font-semibold">Loading posts...</p>
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="py-20 text-center">
                <p className="text-ink-muted text-sm font-semibold">No blog posts found in this category.</p>
              </div>
            ) : (
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
                {filteredPosts.map((post) => (
                  <Link
                    key={post.id}
                    href={`/blog/${post.slug}`}
                    onClick={() => setOpeningSlug(post.slug)}
                    className={`group relative flex flex-col overflow-hidden rounded-[24px] border bg-white shadow-soft transition-all duration-300 ease-out hover:-translate-y-2 ${
                      openingSlug === post.slug
                        ? 'border-primary ring-2 ring-primary/40 shadow-[0_20px_40px_rgba(6,119,121,0.2)] scale-[1.01]'
                        : 'border-[#E8EDF3] hover:shadow-[0_20px_40px_rgba(15,118,110,0.12)]'
                    }`}
                  >
                    <div className="relative aspect-square w-full overflow-hidden bg-slate-50 border-b border-[#E8EDF3]/50">
                      <div className="absolute top-3 left-3 z-10">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold shadow-sm backdrop-blur-md border ${getCategoryStyle(post.category)}`}>
                          {post.category || 'Spoken English'}
                        </span>
                      </div>
                      <Image
                        src={resolvedImageBySlug.get(post.slug) || pickUniqueBlogImage(post)}
                        alt={post.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 330px"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

                      {/* Instant click confirmation overlay */}
                      {openingSlug === post.slug && (
                        <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center text-white animate-in fade-in duration-200">
                          <Loader2 className="h-8 w-8 animate-spin text-white mb-2" />
                          <span className="text-xs font-bold tracking-wide">Opening article...</span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 p-6 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-3 text-[10px] text-ink-muted font-semibold mb-3">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(post.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {post.author}
                          </span>
                        </div>

                        <h3 className="font-heading text-base font-bold text-ink leading-snug group-hover:text-primary transition-colors line-clamp-2">
                          {post.title}
                        </h3>

                        <p className="text-sm text-ink-muted mt-2 leading-relaxed line-clamp-3">
                          {post.excerpt}
                        </p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                        {openingSlug === post.slug ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary animate-pulse">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            Opening article...
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-primary group-hover:gap-1.5 transition-all">
                            Read More
                            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                          </span>
                        )}
                        <BlogReaderStats
                          slug={post.slug}
                          initialViews={post.views ?? 0}
                          liveCountOverride={liveReadersBySlug[post.slug] || 0}
                          compact
                        />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
      <FloatingActions />
    </div>
  );
}
