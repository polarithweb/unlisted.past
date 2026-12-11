import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  ARTICLE_CONSTRAINTS,
  EMPTY_ARTICLE_DRAFT,
  type Article,
  type ArticleEditorDraft,
} from '../types/article';
import {
  deleteArticleBySlug,
  fetchAllArticlesAdmin,
  saveArticle,
  toggleArticlePublication,
  validateDraftForSave,
} from '../lib/articles';
import { slugify, verifyAdminPassphrase } from '../lib/sanitize';
import { generateLlmsTxt, generateSitemapXml } from '../lib/seo';
import { EmblemFrame } from './EmblemFrame';
import { RichTextEditor } from './RichTextEditor';
import { SeoWorkbench } from './SeoWorkbench';

interface AdminViewProps {
  onNavigate: (path: string) => void;
  onArchiveMutated: () => void;
}

const SESSION_UNLOCK_KEY = 'unlisted_past_editorial_session';

function articleToDraft(article: Article): ArticleEditorDraft {
  return {
    slug: article.slug,
    title: article.title,
    subtitle: article.subtitle,
    mythClaim: article.mythClaim,
    contentHtml: article.contentHtml,
    excerpt: article.excerpt,
    coverImageUrl: article.coverImageUrl,
    coverImageAlt: article.coverImageAlt,
    coverImageCaption: article.coverImageCaption,
    era: article.era,
    topic: article.topic,
    authorName: article.authorName,
    seoTitle: article.seoTitle,
    metaDescription: article.metaDescription,
    focusKeyword: article.focusKeyword,
    keywords: [...article.keywords],
    canonicalUrl: article.canonicalUrl,
    robotsIndex: article.robotsIndex,
    status: article.status,
    featured: article.featured,
  };
}

function formatShortDate(date: Date | null): string {
  if (!date) return 'Unpublished';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function AdminView({ onNavigate, onArchiveMutated }: AdminViewProps) {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_UNLOCK_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [articles, setArticles] = useState<Article[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listFilter, setListFilter] = useState<'all' | 'published' | 'draft'>('all');

  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editingPublishedAt, setEditingPublishedAt] = useState<Date | null>(null);
  const [draft, setDraft] = useState<ArticleEditorDraft>(EMPTY_ARTICLE_DRAFT);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [editorSessionKey, setEditorSessionKey] = useState('new-0');

  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    message: string;
    liveSlug?: string;
  } | null>(null);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);

  const loadArticles = useCallback(async () => {
    setLoadingList(true);
    try {
      const items = await fetchAllArticlesAdmin();
      setArticles(items);
    } catch (err) {
      setBanner({
        type: 'error',
        message:
          err instanceof Error
            ? 'Could not sync articles from Firestore. Check your Firebase rules and network.'
            : 'Failed to load articles.',
      });
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    if (unlocked) {
      void loadArticles();
    }
  }, [unlocked, loadArticles]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setVerifying(true);
    try {
      const valid = await verifyAdminPassphrase(passwordInput);
      if (valid) {
        try {
          sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
        } catch {
          // Ignore storage restrictions
        }
        setPasswordInput('');
        setUnlocked(true);
      } else {
        setAuthError('Incorrect password. Passwords are case-sensitive.');
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleLock = () => {
    try {
      sessionStorage.removeItem(SESSION_UNLOCK_KEY);
    } catch {
      // Ignore storage restrictions
    }
    setUnlocked(false);
    setPasswordInput('');
    setAuthError(null);
    setBanner(null);
  };

  const startNewArticle = () => {
    setEditingSlug(null);
    setEditingPublishedAt(null);
    setDraft(EMPTY_ARTICLE_DRAFT);
    setSlugManuallyEdited(false);
    setEditorSessionKey(`new-${Date.now()}`);
    setBanner(null);
    setConfirmDeleteSlug(null);
  };

  const selectArticleToEdit = (article: Article) => {
    setEditingSlug(article.slug);
    setEditingPublishedAt(article.publishedAt);
    setDraft(articleToDraft(article));
    setSlugManuallyEdited(true);
    setEditorSessionKey(`edit-${article.slug}-${Date.now()}`);
    setBanner(null);
    setConfirmDeleteSlug(null);
  };

  const updateDraftField = <K extends keyof ArticleEditorDraft>(
    field: K,
    value: ArticleEditorDraft[K],
  ) => {
    setDraft((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'title' && !slugManuallyEdited && typeof value === 'string') {
        next.slug = slugify(value);
      }
      return next;
    });
  };

  const handleSlugManualEdit = (rawSlug: string) => {
    setSlugManuallyEdited(true);
    setDraft((prev) => ({
      ...prev,
      slug: rawSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-'),
    }));
  };

  const handleSave = async (targetStatus: 'draft' | 'published') => {
    setBanner(null);
    const nextDraft: ArticleEditorDraft = {
      ...draft,
      slug: slugify(draft.slug || draft.title),
      status: targetStatus,
    };

    const validationError = validateDraftForSave(nextDraft);
    if (validationError) {
      setBanner({ type: 'error', message: validationError });
      return;
    }

    // Prevent accidental overwrite of a different existing slug when creating new
    if (!editingSlug && articles.some((a) => a.slug === nextDraft.slug)) {
      setBanner({
        type: 'error',
        message: `A dispatch already exists at /#/post/${nextDraft.slug}. Choose a distinct URL slug or edit the existing article.`,
      });
      return;
    }

    setSaving(true);
    try {
      const savedSlug = await saveArticle(nextDraft, {
        isEditingExisting: Boolean(editingSlug),
        originalSlug: editingSlug ?? undefined,
        existingPublishedAt: editingPublishedAt,
      });

      setEditingSlug(savedSlug);
      setSlugManuallyEdited(true);
      setDraft({ ...nextDraft, slug: savedSlug });
      if (targetStatus === 'published' && !editingPublishedAt) {
        setEditingPublishedAt(new Date());
      } else if (targetStatus === 'draft') {
        setEditingPublishedAt(null);
      }

      await loadArticles();
      onArchiveMutated();

      setBanner({
        type: 'success',
        message:
          targetStatus === 'published'
            ? `Published live at /#/post/${savedSlug}.`
            : `Saved draft "${nextDraft.title}".`,
        liveSlug: targetStatus === 'published' ? savedSlug : undefined,
      });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      let display = 'Could not save to Firestore. Please try again.';
      if (rawMsg.toLowerCase().includes('quota exceeded')) {
        display = 'Firestore daily free quota exceeded. Quota resets at midnight Pacific.';
      } else if (rawMsg.toLowerCase().includes('permission')) {
        display = 'Firestore rejected this write due to security rules.';
      }
      setBanner({ type: 'error', message: display });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (article: Article) => {
    setBanner(null);
    try {
      const nextStatus = await toggleArticlePublication(article);
      await loadArticles();
      onArchiveMutated();
      if (editingSlug === article.slug) {
        setDraft((prev) => ({ ...prev, status: nextStatus }));
      }
      setBanner({
        type: 'success',
        message:
          nextStatus === 'published'
            ? `"${article.title}" is now live.`
            : `"${article.title}" was moved back to drafts.`,
        liveSlug: nextStatus === 'published' ? article.slug : undefined,
      });
    } catch {
      setBanner({ type: 'error', message: 'Unable to update publication status.' });
    }
  };

  const handleDelete = async (slug: string) => {
    setBanner(null);
    try {
      await deleteArticleBySlug(slug);
      setConfirmDeleteSlug(null);
      if (editingSlug === slug) {
        startNewArticle();
      }
      await loadArticles();
      onArchiveMutated();
      setBanner({ type: 'success', message: `Deleted dispatch "${slug}".` });
    } catch {
      setBanner({ type: 'error', message: 'Unable to delete this dispatch.' });
    }
  };

  const filteredList = useMemo(() => {
    if (listFilter === 'all') return articles;
    return articles.filter((a) => a.status === listFilter);
  }, [articles, listFilter]);

  // LOCKED GATE SCREEN
  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#FCFCFB] text-[#141413] flex flex-col justify-between px-6 py-12">
        <div className="max-w-[440px] w-full mx-auto my-auto">
          <div className="border border-[#E5E2DC] bg-white p-8 sm:p-10 space-y-6">
            <div className="flex items-center gap-4 pb-6 border-b border-[#E8E7E3]">
              <EmblemFrame size="card" />
              <div>
                <p className="text-[11px] font-medium text-[#8B1E24] tracking-wide">
                  Private Editorial Desk
                </p>
                <h1 className="font-display text-2xl font-semibold text-[#121212] leading-tight mt-0.5">
                  Unlisted.Past Studio
                </h1>
              </div>
            </div>

            <form onSubmit={handleUnlock} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-passphrase"
                  className="block text-xs font-medium text-[#141413] mb-1.5"
                >
                  Editorial Passphrase (Case-Sensitive)
                </label>
                <div className="relative">
                  <input
                    id="admin-passphrase"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    autoFocus
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      if (authError) setAuthError(null);
                    }}
                    placeholder="Enter studio password"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-[#E5E2DC] bg-[#FCFCFB] text-[#141413] focus:bg-white focus:border-[#7C1D24] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C5A56] hover:text-[#141413] p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {authError && (
                <p role="alert" className="text-xs text-[#7C1D24] font-medium">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={verifying || !passwordInput}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#7C1D24] hover:bg-[#5E151B] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>{verifying ? 'Verifying...' : 'Unlock Editorial Studio'}</span>
              </button>
            </form>

            <div className="pt-4 border-t border-[#E5E2DC] flex items-center justify-between text-xs text-[#5C5A56]">
              <a
                href="#/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/');
                }}
                className="inline-flex items-center gap-1 hover:text-[#141413] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Archive</span>
              </a>
              <span>Priyam Kesh</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // UNLOCKED PUBLISHING STUDIO
  return (
    <div className="min-h-screen bg-[#F6F5F2] text-[#141413]">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E5E2DC]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <span className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-semibold text-[#141413] whitespace-nowrap">
              Unlisted.Past Studio
            </span>
            <span className="hidden sm:inline text-xs text-[#5C5A56] whitespace-nowrap">
              Priyam Kesh · Firebase CMS
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={startNewArticle}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#7C1D24] hover:bg-[#5E151B] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Dispatch</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const xml = generateSitemapXml(articles);
                const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'sitemap.xml';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                setBanner({
                  type: 'success',
                  message: 'Exported sitemap.xml with all published documents for GitHub Pages SEO.',
                });
              }}
              title="Download sitemap.xml for Google Search Console"
              className="px-3 py-2 text-xs font-medium border border-[#E8E7E3] text-[#121212] hover:border-[#121212] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Sitemap</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const llms = generateLlmsTxt(articles);
                const blob = new Blob([llms], { type: 'text/markdown;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'llms.txt';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                setBanner({
                  type: 'success',
                  message:
                    'Exported llms.txt with all published documents for AI search engines (GEO). Upload it to your GitHub Pages root.',
                });
              }}
              title="Download llms.txt for AI crawlers & Generative Engine Optimization"
              className="px-3 py-2 text-xs font-medium border border-[#E8E7E3] text-[#121212] hover:border-[#8B1E24] hover:text-[#8B1E24] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">llms.txt (GEO)</span>
            </button>

            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="px-3 py-2 text-xs font-medium border border-[#E5E2DC] text-[#141413] hover:border-[#141413] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Public Site</span>
            </a>

            <button
              type="button"
              onClick={handleLock}
              title="Lock Editorial Studio"
              className="px-3 py-2 text-xs font-medium border border-[#E5E2DC] text-[#5C5A56] hover:text-[#7C1D24] hover:border-[#7C1D24] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Two-Column Studio Workspace */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Rail: Firestore Dispatches Catalog */}
        <aside className="lg:col-span-4 xl:col-span-3 border border-[#E5E2DC] bg-white">
          <div className="p-4 border-b border-[#E5E2DC] flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#141413]">Dispatches</h2>
              <p className="text-[11px] text-[#5C5A56] tabular-nums">
                {articles.length} total in Firestore
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadArticles()}
              disabled={loadingList}
              title="Refresh from Firestore"
              className="p-2 text-[#5C5A56] hover:text-[#141413] hover:bg-[#F6F5F2] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="grid grid-cols-3 border-b border-[#E5E2DC] text-xs font-medium">
            {(['all', 'published', 'draft'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setListFilter(tab)}
                className={`py-2.5 capitalize transition-colors cursor-pointer ${
                  listFilter === tab
                    ? 'bg-[#141413] text-white'
                    : 'bg-[#FCFCFB] text-[#5C5A56] hover:text-[#141413]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Article List */}
          <div className="divide-y divide-[#E5E2DC] max-h-[70vh] overflow-y-auto">
            {loadingList && articles.length === 0 && (
              <p className="p-6 text-xs text-[#5C5A56]">Syncing archive...</p>
            )}

            {!loadingList && filteredList.length === 0 && (
              <div className="p-6 text-center space-y-2">
                <FileText className="w-5 h-5 text-[#8C8982] mx-auto" />
                <p className="text-xs text-[#5C5A56]">
                  No {listFilter === 'all' ? '' : listFilter} dispatches yet. Compose your first
                  historical essay on the right.
                </p>
              </div>
            )}

            {filteredList.map((item) => {
              const isSelected = editingSlug === item.slug;
              const isConfirmingDelete = confirmDeleteSlug === item.slug;

              return (
                <div
                  key={item.slug}
                  className={`p-4 transition-colors ${
                    isSelected ? 'bg-[#FBF4F4]/70' : 'hover:bg-[#FCFCFB]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectArticleToEdit(item)}
                    className="w-full text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                      <span
                        className={`font-medium ${
                          item.status === 'published' ? 'text-[#14532D]' : 'text-[#5C5A56]'
                        }`}
                      >
                        {item.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                      <span className="text-[#8C8982] tabular-nums">
                        {formatShortDate(item.publishedAt ?? item.updatedAt)}
                      </span>
                    </div>
                    <p className="font-[family-name:var(--font-display)] text-base font-medium text-[#141413] leading-snug line-clamp-2">
                      {item.title}
                    </p>
                    <p className="text-[11px] font-mono text-[#8C8982] truncate mt-1">
                      /#/post/{item.slug}
                    </p>
                  </button>

                  {/* Row Actions */}
                  <div className="mt-3 pt-2.5 border-t border-[#E5E2DC] flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(item)}
                        className="font-medium text-[#141413] hover:text-[#7C1D24] cursor-pointer"
                      >
                        {item.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>

                      {item.status === 'published' && (
                        <a
                          href={`#/post/${item.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/post/${item.slug}`);
                          }}
                          className="inline-flex items-center gap-1 text-[#7C1D24] hover:underline"
                        >
                          <span>View</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.slug)}
                          className="font-medium text-[#7C1D24] hover:underline cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSlug(null)}
                          className="text-[#5C5A56] hover:text-[#141413] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSlug(item.slug)}
                        aria-label={`Delete ${item.title}`}
                        className="text-[#8C8982] hover:text-[#7C1D24] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right Main Column: Composer + Rich Text Editor + SEO Workbench */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          {/* Status Banner */}
          {banner && (
            <div
              role="status"
              className={`border px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs font-medium ${
                banner.type === 'success'
                  ? 'border-[#14532D]/30 bg-[#F4FAF6] text-[#14532D]'
                  : 'border-[#7C1D24]/40 bg-[#FBF4F4] text-[#7C1D24]'
              }`}
            >
              <div className="flex items-center gap-2">
                {banner.type === 'success' && <Check className="w-4 h-4 shrink-0" />}
                <span>{banner.message}</span>
              </div>
              {banner.liveSlug && (
                <a
                  href={`#/post/${banner.liveSlug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/post/${banner.liveSlug}`);
                  }}
                  className="inline-flex items-center gap-1 underline underline-offset-4 whitespace-nowrap"
                >
                  <span>Open Live Article</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {/* Core Editorial Details */}
          <section className="border border-[#E5E2DC] bg-white p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5E2DC]">
              <div>
                <p className="text-[11px] font-medium text-[#7C1D24] tracking-wide">
                  {editingSlug ? `Editing /#/post/${editingSlug}` : 'New Historical Dispatch'}
                </p>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-medium text-[#141413]">
                  Editorial Composer
                </h2>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave('draft')}
                  className="px-4 py-2 text-xs font-medium border border-[#141413] text-[#141413] hover:bg-[#141413] hover:text-white disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Draft'}</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave('published')}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#7C1D24] hover:bg-[#5E151B] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>
                    {saving
                      ? 'Publishing...'
                      : editingSlug && draft.status === 'published'
                        ? 'Update Published'
                        : 'Publish Dispatch'}
                  </span>
                </button>
              </div>
            </div>

            {/* Headline */}
            <div>
              <label htmlFor="post-title" className="block text-xs font-medium text-[#141413] mb-1.5">
                Article Headline
              </label>
              <input
                id="post-title"
                type="text"
                value={draft.title}
                maxLength={ARTICLE_CONSTRAINTS.TITLE_MAX}
                onChange={(e) => updateDraftField('title', e.target.value)}
                placeholder="e.g. The Library of Alexandria Never Burned in One Night"
                className="w-full px-4 py-3 font-[family-name:var(--font-display)] text-xl sm:text-2xl border border-[#E5E2DC] bg-white text-[#141413] placeholder:text-[#A39F98] focus:border-[#7C1D24] focus:outline-none"
              />
            </div>

            {/* Subtitle & Myth Claim */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="post-subtitle"
                  className="block text-xs font-medium text-[#141413] mb-1.5"
                >
                  Editorial Subtitle / Deck (optional)
                </label>
                <input
                  id="post-subtitle"
                  type="text"
                  value={draft.subtitle}
                  maxLength={ARTICLE_CONSTRAINTS.SUBTITLE_MAX}
                  onChange={(e) => updateDraftField('subtitle', e.target.value)}
                  placeholder="A concise deck expanding on the headline..."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E2DC] bg-white text-[#141413] focus:border-[#7C1D24] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="post-myth"
                  className="block text-xs font-medium text-[#141413] mb-1.5"
                >
                  What Most People Believe Wrongly (optional callout)
                </label>
                <input
                  id="post-myth"
                  type="text"
                  value={draft.mythClaim}
                  maxLength={ARTICLE_CONSTRAINTS.MYTH_CLAIM_MAX}
                  onChange={(e) => updateDraftField('mythClaim', e.target.value)}
                  placeholder="e.g. Everyone believes a single catastrophic fire erased ancient science."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E2DC] bg-white text-[#141413] focus:border-[#7C1D24] focus:outline-none"
                />
              </div>
            </div>

            {/* Topic & Author */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="post-topic" className="block text-xs font-medium text-[#141413] mb-1.5">
                  Subject / Category (for SEO &amp; GEO Schema)
                </label>
                <input
                  id="post-topic"
                  type="text"
                  value={draft.topic}
                  maxLength={ARTICLE_CONSTRAINTS.TOPIC_MAX}
                  onChange={(e) => updateDraftField('topic', e.target.value)}
                  placeholder="e.g. Archaeology, Warfare, Science"
                  className="w-full px-3 py-2.5 text-sm border border-[#E5E2DC] bg-white text-[#141413] focus:border-[#7C1D24] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="post-author" className="block text-xs font-medium text-[#141413] mb-1.5">
                  Author Attribution
                </label>
                <input
                  id="post-author"
                  type="text"
                  value={draft.authorName}
                  maxLength={ARTICLE_CONSTRAINTS.AUTHOR_MAX}
                  onChange={(e) => updateDraftField('authorName', e.target.value)}
                  placeholder="Priyam Kesh"
                  className="w-full px-3 py-2.5 text-sm border border-[#E5E2DC] bg-white text-[#141413] focus:border-[#7C1D24] focus:outline-none"
                />
              </div>
            </div>

            {/* Archive Excerpt + Featured toggle */}
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="post-excerpt"
                  className="block text-xs font-medium text-[#141413] mb-1.5"
                >
                  Archive Listing Excerpt (optional — auto-extracted if left blank)
                </label>
                <textarea
                  id="post-excerpt"
                  rows={2}
                  value={draft.excerpt}
                  maxLength={ARTICLE_CONSTRAINTS.EXCERPT_MAX}
                  onChange={(e) => updateDraftField('excerpt', e.target.value)}
                  placeholder="Short editorial hook shown on the Unlisted.Past front page..."
                  className="w-full px-3.5 py-2 text-sm border border-[#E5E2DC] bg-white text-[#141413] focus:border-[#7C1D24] focus:outline-none resize-y"
                />
              </div>

              <label className="inline-flex items-center gap-2.5 text-xs text-[#3E3C39] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.featured}
                  onChange={(e) => updateDraftField('featured', e.target.checked)}
                  className="accent-[#7C1D24]"
                />
                <span>Feature as the Lead Dispatch on the Unlisted.Past front page</span>
              </label>
            </div>
          </section>

          {/* Full Rich Text Editor */}
          <section className="space-y-2">
            <p className="text-xs font-medium text-[#141413]">Essay Body</p>
            <RichTextEditor
              editorKey={editorSessionKey}
              value={draft.contentHtml}
              onChange={(html) => updateDraftField('contentHtml', html)}
            />
          </section>

          {/* Dedicated Per-Blog SEO & Keyword Optimization Area */}
          <SeoWorkbench
            draft={draft}
            slugManuallyEdited={slugManuallyEdited}
            onUpdate={updateDraftField}
            onSlugManualEdit={handleSlugManualEdit}
          />

          {/* Bottom Publish Bar */}
          <div className="border border-[#E5E2DC] bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#5C5A56]">
              Each published dispatch becomes its own GitHub Pages route at{' '}
              <span className="font-mono text-[#141413]">
                /#/post/{slugify(draft.slug || draft.title) || 'your-slug'}
              </span>
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('draft')}
                className="px-4 py-2.5 text-xs font-medium border border-[#141413] text-[#141413] hover:bg-[#141413] hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Draft'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('published')}
                className="px-5 py-2.5 text-xs font-medium text-white bg-[#7C1D24] hover:bg-[#5E151B] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {saving ? 'Publishing...' : 'Publish to Unlisted.Past'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
