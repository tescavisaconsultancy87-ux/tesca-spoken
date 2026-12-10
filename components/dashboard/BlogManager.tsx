'use client';

import { useState, useEffect } from 'react';
import { Search, Plus, Trash2, FileText, Eye, EyeOff, X, Calendar, User, Sparkles } from 'lucide-react';
import { db } from '@/lib/db';
import { supabase, ensureSupabaseClient } from '@/lib/supabaseClient';
import { invalidateBlogCache } from '@/lib/blogCache';
import RichTextEditor from '@/components/RichTextEditor';
import { useAuth } from '@/context/AuthContext';
import toast from '@/lib/toast';
import {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogBackdrop,
  AlertDialogPopup,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogClose,
} from '@/components/animate-ui/primitives/base/alert-dialog';

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  author: string;
  category?: string;
  image_url: string;
  published: boolean;
  created_at: string;
  author_id?: string;
  views?: number;
  source_type?: string;
}

const CATEGORIES = ['Spoken English', 'IELTS', 'PTE'] as const;

export default function BlogManager() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isAdding, setIsAdding] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [autoPublishing, setAutoPublishing] = useState(false);
  const [deletePostId, setDeletePostId] = useState<string | null>(null);

  const loadPosts = async () => {
    try {
      const data = await db.getBlogPosts();
      setPosts(data);
    } catch (err) {
      console.error('Failed to load blog posts', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const canManage = (post: BlogPost) => {
    if (user?.role === 'admin') return true;
    if (post.author_id && user?.id && post.author_id === user.id) return true;
    if (post.author && user?.name && post.author.toLowerCase() === user.name.toLowerCase()) return true;
    if (post.author && user?.email && post.author.toLowerCase() === user.email.toLowerCase()) return true;
    return false;
  };

  const [form, setForm] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    author: '',
    category: '',
    image_url: '',
    published: true,
    postedAt: new Date().toLocaleDateString('en-CA'),
  });

  const [imageError, setImageError] = useState<string | null>(null);

  const resetForm = () => {
    setForm({
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      author: user?.name || '',
      category: '',
      image_url: '',
      published: true,
      postedAt: new Date().toLocaleDateString('en-CA'),
    });
    setEditingPost(null);
    setImageError(null);
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setImageError(null);
    if (!file) return;

    // Check size <= 2MB
    if (file.size > 2 * 1024 * 1024) {
      const msg = 'Image size must be less than 2 MB.';
      setImageError(msg);
      toast.error(msg, 'Image Validation');
      e.target.value = '';
      return;
    }

    // Check type is JPG, PNG, or WebP
    const isJpg = file.type === 'image/jpeg' || file.type === 'image/jpg';
    const isPng = file.type === 'image/png';
    const isWebp = file.type === 'image/webp';

    if (!isJpg && !isPng && !isWebp) {
      const msg = 'Only JPG, JPEG, PNG, and WebP images are allowed.';
      setImageError(msg);
      toast.error(msg, 'Image Validation');
      e.target.value = '';
      return;
    }

    setUploadingImage(true);

    // Try direct upload to Supabase storage 'tesca-assets'
    try {
      await ensureSupabaseClient();
      if (supabase) {
        const ext = file.name.split('.').pop() || 'jpg';
        const key = `blog-covers/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from('tesca-assets').upload(key, file, {
          contentType: file.type,
          cacheControl: '31536000',
          upsert: false,
        });

        if (!uploadError) {
          const { data: publicUrlData } = supabase.storage.from('tesca-assets').getPublicUrl(key);
          if (publicUrlData?.publicUrl) {
            setForm((prev) => ({
              ...prev,
              image_url: publicUrlData.publicUrl,
            }));
            setUploadingImage(false);
            return;
          }
        }
      }
    } catch (err) {
      console.warn('Storage direct upload failed, using fallback base64 reader:', err);
    }

    // Fallback to base64 data URL (the backend API will upload to storage)
    const reader = new FileReader();
    reader.onloadend = () => {
      setForm((prev) => ({
        ...prev,
        image_url: reader.result as string,
      }));
      setUploadingImage(false);
    };
    reader.onerror = () => {
      setImageError('Failed to read image file.');
      toast.error('Failed to read image file.', 'Image Error');
      setUploadingImage(false);
    };
    reader.readAsDataURL(file);
  };

  const openAdd = () => {
    resetForm();
    setIsAdding(true);
  };

  const openEdit = (post: BlogPost) => {
    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      author: post.author,
      category: post.category || '',
      image_url: post.image_url || '',
      published: post.published,
      postedAt: new Date(post.created_at).toLocaleDateString('en-CA'),
    });
    setEditingPost(post);
    setIsAdding(true);
  };

  const getTextLength = (html: string) => {
    if (!html) return 0;
    const plainText = html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ');
    return plainText.length;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setImageError(null);

    // Validate past date (compare date strings only, ignore time)
    const today = new Date().toLocaleDateString('en-CA');
    if (form.postedAt > today) {
      toast.error('Blog post date cannot be in the future. Please select today or a past date.', 'Invalid Date');
      return;
    }

    // 1. Title validation
    if (!form.title.trim() || form.title.trim().length < 5) {
      toast.error('Blog title must be at least 5 characters long.', 'Validation Error');
      return;
    }

    // 2. Category validation (MANDATORY)
    if (!form.category || !form.category.trim()) {
      toast.error('Please select a category for this blog post.', 'Category Required');
      return;
    }

    // 3. Featured Image validation (MANDATORY)
    if (!form.image_url || !form.image_url.trim()) {
      const msg = 'Featured image is mandatory for all blog posts. Please upload an image.';
      setImageError(msg);
      toast.error(msg, 'Image Required');
      return;
    }

    // 4. Excerpt / Summary validation
    if (!form.excerpt.trim() || form.excerpt.trim().length < 15) {
      toast.error('Please provide a meaningful summary/excerpt (at least 15 characters).', 'Validation Error');
      return;
    }

    // 5. Article Content validation (At least 200 characters including spaces)
    const contentLength = getTextLength(form.content);
    if (contentLength < 200) {
      toast.error(
        `Article content must be at least 200 characters long including spaces. Current text length: ${contentLength} characters (${200 - contentLength} more needed).`,
        'Article Too Short'
      );
      return;
    }

    setSaving(true);
    try {
      const selectedDate = new Date(form.postedAt + 'T12:00:00.000Z');
      const isoDate = isNaN(selectedDate.getTime())
        ? (editingPost ? editingPost.created_at : new Date().toISOString())
        : selectedDate.toISOString();

      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim() || form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        excerpt: form.excerpt.trim(),
        content: form.content.trim(),
        author: form.author.trim() || user?.name || (user?.role === 'admin' ? 'TESCA Team' : 'TESCA Tutor'),
        category: form.category.trim(),
        image_url: form.image_url,
        published: form.published,
        created_at: isoDate,
        author_id: editingPost ? editingPost.author_id : user?.id,
      };


      if (editingPost) {
        await db.updateBlogPost(editingPost.id, payload);
        toast.success('Blog post updated successfully', 'Post Updated');
      } else {
        await db.createBlogPost(payload);
        toast.success('New blog post created successfully', 'Post Created');
      }

      resetForm();
      setIsAdding(false);
      await loadPosts();
    } catch (err: any) {
      console.error('Failed to save blog post:', err);
      toast.error(err.message || 'Failed to save blog post', 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (deletePostId) {
      try {
        await db.deleteBlogPost(deletePostId);
        setDeletePostId(null);
        toast.success('Blog post deleted successfully', 'Post Removed');
        await loadPosts();
      } catch (err: any) {
        toast.error(err.message || 'Failed to delete blog post', 'Delete Error');
      }
    }
  };

  const handleTogglePublish = async (id: string, current: boolean) => {
    try {
      await db.updateBlogPost(id, { published: !current });
      toast.info(!current ? 'Blog post published' : 'Blog post reverted to draft', 'Post Status');
      await loadPosts();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update publish status', 'Error');
    }
  };

  const handleAutoPublishNow = async () => {
    setAutoPublishing(true);
    try {
      await ensureSupabaseClient();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (supabase) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          headers['Authorization'] = `Bearer ${session.access_token}`;
        }
      }

      const res = await fetch('/api/blogs/auto-publish', {
        method: 'POST',
        headers,
        body: JSON.stringify({ force: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to auto-publish post');
      }
      invalidateBlogCache();
      const baseMsg = json.post?.title
        ? `Published: "${json.post.title}"`
        : 'Auto-blog post published!';
      const liSuffix =
        json.linkedin?.ok && !json.linkedin?.skipped ? ' (Shared to LinkedIn)' : '';
      toast.success(`${baseMsg}${liSuffix}`, 'Auto-Blog Published');
      if (json.linkedin?.reauthRequired) {
        toast.info(
          'LinkedIn token expired — reconnect in Admin -> LinkedIn Auto-Post.',
          'LinkedIn Reauth Needed',
        );
      }
      await loadPosts();
    } catch (err: any) {
      toast.error(err.message || 'Failed to auto-publish blog post', 'Auto-Blog Error');
    } finally {
      setAutoPublishing(false);
    }
  };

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

  const filtered = posts
    .filter((post) => {
      if (user?.role === 'admin') return true;
      return post.published || canManage(post);
    })
    .filter((post) => {
      if (selectedCategory === 'All') return true;
      const postCat = post.category || 'Spoken English';
      return postCat === selectedCategory;
    })
    .filter((p) =>
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.excerpt?.toLowerCase().includes(searchQuery.toLowerCase())
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-800 tracking-tight">Blog Manager</h1>
          <p className="text-xs text-gray-400 font-semibold mt-0.5">Create, edit, and publish blog posts</p>
        </div>
        {!isAdding && (
          <div className="flex items-center gap-2.5 flex-wrap self-start sm:self-auto">
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={handleAutoPublishNow}
                disabled={autoPublishing}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition-all disabled:opacity-60"
                title="Generate and publish 1 unique trending post now (also runs automatically once per day)"
              >
                {autoPublishing ? (
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {autoPublishing ? 'Generating...' : 'Auto-Post Now'}
              </button>
            )}
            <button
              onClick={openAdd}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-3 bg-primary hover:bg-primary-600 text-white rounded-xl text-xs font-bold transition-all shadow-soft"
            >
              <Plus className="h-4 w-4" />
              New Post
            </button>
          </div>
        )}
      </div>

      {isAdding ? (
        <div className="bg-white border border-gray-100 rounded-3xl p-6 w-full max-w-4xl shadow-soft animate-scale-up">
          <div className="flex justify-between items-center pb-4 border-b border-gray-50">
            <h3 className="text-base font-bold text-gray-800">
              {editingPost ? 'Edit Post' : 'New Blog Post'}
            </h3>
            <button onClick={() => { setIsAdding(false); resetForm(); }} className="p-1 rounded-lg text-gray-400 hover:bg-gray-50">
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5 col-span-2 sm:col-span-1">
                <label className="text-xs font-bold text-gray-500">Title *</label>
                <input
                  type="text"
                  placeholder="e.g. 5 Tips to Improve Spoken English"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5 text-xs text-gray-800 focus:bg-white focus:border-primary outline-none"
                  required
                />
              </div>
              <div className="space-y-1.5 col-span-2 sm:col-span-1">
                <label className="text-xs font-bold text-gray-500">Slug (auto-generated if empty)</label>
                <input
                  type="text"
                  placeholder="e.g. 5-tips-improve-spoken-english"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5 text-xs text-gray-800 focus:bg-white focus:border-primary outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500">
                  Category <span className="text-rose-500 font-bold">*</span>
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className={`w-full border rounded-xl px-4 py-2.5 text-xs outline-none transition-all ${
                    !form.category
                      ? 'bg-amber-50/40 border-amber-200 text-gray-500 focus:bg-white focus:border-primary'
                      : 'bg-gray-50 border-gray-100 text-gray-800 focus:bg-white focus:border-primary'
                  }`}
                  required
                >
                  <option value="" disabled>
                    -- Select Category * --
                  </option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="text-gray-800">
                      {cat}
                    </option>
                  ))}
                </select>
                {!form.category && (
                  <p className="text-[10px] text-amber-600 font-medium mt-1">⚠️ Category selection is mandatory</p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500">Author *</label>
                <input
                  type="text"
                  placeholder="e.g. TESCA Team"
                  value={form.author}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5 text-xs text-gray-800 focus:bg-white focus:border-primary outline-none"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 flex items-center gap-1">
                  Featured Image <span className="text-rose-500 font-bold">*</span> (Max 2 MB)
                </label>
                <div className="flex items-center gap-3">
                  {form.image_url ? (
                    <div className="relative h-[38px] w-[38px] rounded-xl overflow-hidden border border-gray-200 group shrink-0">
                      <img src={form.image_url} alt="Preview" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, image_url: '' })}
                        className="absolute inset-0 bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="blog-image-upload"
                      className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-gray-50 border border-dashed border-gray-300 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-100/50 cursor-pointer truncate ${uploadingImage ? 'opacity-60 cursor-wait' : ''}`}
                    >
                      {uploadingImage ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent shrink-0" />
                      ) : (
                        <Plus className="h-4 w-4 text-gray-400 shrink-0" />
                      )}
                      <span className="truncate">{uploadingImage ? 'Uploading Image...' : 'Upload Image *'}</span>
                    </label>
                  )}
                  <input
                    type="file"
                    id="blog-image-upload"
                    accept="image/png, image/jpeg, image/jpg, image/webp"
                    onChange={handleImageChange}
                    disabled={uploadingImage}
                    className="hidden"
                  />
                </div>
                {imageError ? (
                  <p className="text-[10px] text-rose-500 font-semibold mt-1">{imageError}</p>
                ) : !form.image_url && (
                  <p className="text-[10px] text-amber-600 font-medium mt-1">⚠️ Required to save</p>
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500">Post Date *</label>
              <input
                type="date"
                value={form.postedAt}
                max={new Date().toLocaleDateString('en-CA')}
                onChange={(e) => setForm({ ...form, postedAt: e.target.value })}
                className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5 text-xs text-gray-800 focus:bg-white focus:border-primary outline-none"
                required
              />
              <p className="text-[10px] text-gray-400">Select today or a past date</p>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500">Excerpt / Summary * (Min. 15 characters)</label>
              <textarea
                placeholder="Brief description for the blog listing..."
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5 text-xs text-gray-800 focus:bg-white focus:border-primary outline-none h-20 resize-none"
                required
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-[#4F6C8D] uppercase tracking-wider">
                  Article Content <span className="text-rose-500">*</span>
                </label>
              </div>
              <RichTextEditor
                value={form.content}
                onChange={(val) => setForm({ ...form, content: val })}
                placeholder="Write your professional blog post content here... Minimum 200 characters required."
              />
              {(() => {
                const currentLen = getTextLength(form.content);
                const isValid = currentLen >= 200;
                return (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] pt-1 gap-1">
                    <span className="text-gray-400">Article text must be at least 200 characters including spaces.</span>
                    <span className={`font-bold px-2.5 py-0.5 rounded-md text-[10px] w-fit ${isValid ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-amber-50 text-amber-600 border border-amber-100'}`}>
                      {isValid ? `✓ ${currentLen} characters (Meets 200 character minimum)` : `⚠️ ${currentLen} / 200 min characters (${200 - currentLen} more needed)`}
                    </span>
                  </div>
                );
              })()}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="published"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <label htmlFor="published" className="text-xs font-bold text-gray-600">
                Publish immediately
              </label>
            </div>
            <div className="flex gap-3 justify-end pt-4 border-t border-gray-50">
              <button
                type="button"
                onClick={() => { setIsAdding(false); resetForm(); }}
                disabled={saving}
                className="px-4 py-2.5 rounded-xl border border-gray-150 text-gray-500 text-xs font-bold hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingImage}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-600 disabled:opacity-50 shadow-soft"
              >
                {saving && <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                {saving ? 'Saving...' : editingPost ? 'Update Post' : 'Create Post'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="flex items-center gap-2 bg-white border border-gray-100 rounded-xl px-4 py-2.5 w-full sm:w-[260px] shadow-soft">
              <Search className="h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search posts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent text-xs text-gray-700 outline-none placeholder:text-gray-400"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {['All', ...CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 border ${
                    selectedCategory === cat
                      ? 'bg-primary text-white border-primary shadow-soft'
                      : 'bg-white border-gray-100 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-gray-400">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-gray-400">
              <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-xs font-semibold">No blog posts found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map((post) => (
                <div
                  key={post.id}
                  className={`bg-white border rounded-2xl p-5 shadow-soft hover:shadow-soft-lg transition-all duration-300 ${
                    !post.published ? 'opacity-60 bg-gray-50/55' : 'border-gray-100/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-bold text-gray-800 truncate">{post.title}</h3>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">{post.excerpt}</p>
                      <div className="flex items-center gap-3 mt-2.5 text-[10px] text-gray-400 font-semibold flex-wrap">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(post.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {post.author}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${getCategoryStyle(post.category)}`}>
                          {post.category || 'Spoken English'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          post.published
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                            : 'bg-amber-50 text-amber-700 border border-amber-100'
                        }`}>
                          {post.published ? 'Published' : 'Draft'}
                        </span>
                        {post.source_type === 'auto' && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-sky-50 text-sky-700 border border-sky-100">
                            Auto Daily
                          </span>
                        )}
                        <span className="flex items-center gap-1" title="Total reads">
                          <Eye className="h-3 w-3" />
                          {post.views ?? 0} reads
                        </span>
                      </div>
                    </div>
                    {canManage(post) && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => openEdit(post)}
                          className="p-1.5 rounded-lg border border-gray-100 hover:border-primary-100 text-primary hover:bg-primary-50"
                          title="Edit"
                        >
                          <FileText className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleTogglePublish(post.id, post.published)}
                          className={`p-1.5 rounded-lg border text-xs font-bold transition-all ${
                            post.published
                              ? 'border-gray-100 hover:bg-gray-50 text-gray-500'
                              : 'border-emerald-100 hover:bg-emerald-50 text-emerald-600'
                          }`}
                          title={post.published ? 'Unpublish' : 'Publish'}
                        >
                          {post.published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          onClick={() => setDeletePostId(post.id)}
                          className="p-1.5 rounded-lg border border-gray-100 hover:border-rose-100 text-rose-600 hover:bg-rose-50"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <AlertDialog open={deletePostId !== null} onOpenChange={(open) => { if (!open) setDeletePostId(null); }}>
        <AlertDialogPortal>
          <AlertDialogBackdrop className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
          <AlertDialogPopup from="bottom" className="sm:max-w-md border bg-white rounded-3xl p-6 shadow-2xl">
            <AlertDialogHeader>
              <div className="mx-auto h-12 w-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mb-4 border border-rose-100 shadow-soft">
                <Trash2 className="h-6 w-6" />
              </div>
              <AlertDialogTitle className="text-lg font-bold text-center text-gray-800">
                Delete Post?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-center text-gray-500 mt-2">
                Are you sure you want to delete this blog post? This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="mt-6 flex justify-end gap-3 w-full">
              <AlertDialogClose className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer border border-gray-200">
                Cancel
              </AlertDialogClose>
              <button
                type="button"
                onClick={handleDelete}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-soft"
              >
                Delete Post
              </button>
            </AlertDialogFooter>
          </AlertDialogPopup>
        </AlertDialogPortal>
      </AlertDialog>
    </div>
  );
}
