import { useMemo, useState } from 'react';
import { Check, CircleAlert, Globe, Plus, Share2, X } from 'lucide-react';
import { ARTICLE_CONSTRAINTS, type ArticleEditorDraft } from '../types/article';
import { isSafeHttpUrl, slugify, stripHtmlToText } from '../lib/sanitize';

interface SeoWorkbenchProps {
  draft: ArticleEditorDraft;
  slugManuallyEdited: boolean;
  onUpdate: <K extends keyof ArticleEditorDraft>(field: K, value: ArticleEditorDraft[K]) => void;
  onSlugManualEdit: (slug: string) => void;
}

export function SeoWorkbench({
  draft,
  slugManuallyEdited,
  onUpdate,
  onSlugManualEdit,
}: SeoWorkbenchProps) {
  const [keywordInput, setKeywordInput] = useState('');
  const [previewTab, setPreviewTab] = useState<'google' | 'social'>('google');

  const effectiveSlug = slugify(draft.slug || draft.title) || 'your-document-slug';
  const effectiveSeoTitle = (draft.seoTitle.trim() || draft.title.trim() || 'Untitled Document')
    .slice(0, 120);
  const effectiveMetaDesc =
    draft.metaDescription.trim() ||
    draft.excerpt.trim() ||
    stripHtmlToText(draft.contentHtml).slice(0, 160) ||
    'Write a compelling 120–160 character meta description summarizing the historical myth you are overturning.';

  const seoTitleLen = effectiveSeoTitle.length;
  const metaDescLen = draft.metaDescription.trim().length;

  const keywordStats = useMemo(() => {
    const focus = draft.focusKeyword.trim().toLowerCase();
    const plainBody = stripHtmlToText(draft.contentHtml).toLowerCase();
    const words = plainBody ? plainBody.split(/\s+/).filter(Boolean) : [];
    if (!focus || words.length === 0) {
      return { occurrences: 0, density: '0.0%' };
    }
    const escaped = focus.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matches = plainBody.match(new RegExp(escaped, 'gi')) ?? [];
    const focusWords = focus.split(/\s+/).filter(Boolean).length;
    const densityVal = ((matches.length * focusWords) / Math.max(1, words.length)) * 100;
    return {
      occurrences: matches.length,
      density: `${densityVal.toFixed(1)}%`,
    };
  }, [draft.focusKeyword, draft.contentHtml]);

  const addKeywordsFromText = (raw: string) => {
    const incoming = raw
      .split(',')
      .map((item) => item.trim().slice(0, ARTICLE_CONSTRAINTS.KEYWORD_ITEM_MAX))
      .filter(Boolean);
    if (incoming.length === 0) return;
    const merged = Array.from(new Set([...draft.keywords, ...incoming])).slice(
      0,
      ARTICLE_CONSTRAINTS.KEYWORDS_MAX_COUNT,
    );
    onUpdate('keywords', merged);
    setKeywordInput('');
  };

  const removeKeyword = (target: string) => {
    onUpdate(
      'keywords',
      draft.keywords.filter((k) => k !== target),
    );
  };

  const checklist = useMemo(() => {
    const focus = draft.focusKeyword.trim().toLowerCase();
    const plainBody = stripHtmlToText(draft.contentHtml).toLowerCase();
    const titleLower = effectiveSeoTitle.toLowerCase();
    const descLower = draft.metaDescription.trim().toLowerCase();
    const hasHeading = /<h[23][^>]*>/i.test(draft.contentHtml);
    const slugHasKeyword =
      Boolean(focus) &&
      effectiveSlug.includes(slugify(focus.split(/\s+/).slice(0, 2).join(' ')) || '___');

    return [
      {
        label: 'SEO title within optimal 30–60 character snippet window',
        passed: seoTitleLen >= 30 && seoTitleLen <= 60,
      },
      {
        label: 'Meta description written within 120–160 characters',
        passed: metaDescLen >= 120 && metaDescLen <= 160,
      },
      {
        label: 'Focus keyword appears in Headline or SEO title',
        passed: Boolean(focus) && titleLower.includes(focus),
      },
      {
        label: 'Focus keyword appears in Meta description or Body',
        passed: Boolean(focus) && (descLower.includes(focus) || plainBody.includes(focus)),
      },
      {
        label: 'Clean URL slug includes focus keyword phrase',
        passed:
          ARTICLE_CONSTRAINTS.SLUG_PATTERN.test(effectiveSlug) &&
          effectiveSlug !== 'your-document-slug' &&
          (!focus || slugHasKeyword),
      },
      {
        label: 'At least 3 SEO keywords / subject tags added',
        passed: draft.keywords.length >= 3,
      },
      {
        label: 'Structured H2/H3 subheadings used for readability & crawlability',
        passed: hasHeading,
      },
      ...(draft.coverImageUrl.trim()
        ? [
            {
              label: 'Cover image includes descriptive alt text',
              passed: draft.coverImageAlt.trim().length >= 5,
            },
          ]
        : []),
    ];
  }, [draft, effectiveSeoTitle, effectiveSlug, seoTitleLen, metaDescLen]);

  const passedCount = checklist.filter((c) => c.passed).length;

  return (
    <section className="rounded-lg border border-[#E8E7E3] bg-white overflow-hidden">
      <div className="border-b border-[#E8E7E3] bg-[#FAF9F7] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#121212]">
            SEO &amp; Keyword Studio
          </h3>
          <p className="text-xs text-[#6E6D6A]">
            Powers Google SERP metadata, OpenGraph, Twitter Cards, BlogPosting &amp; ClaimReview
            Schema.org JSON-LD.
          </p>
        </div>
        <span className="text-xs font-medium text-[#121212] tabular-nums whitespace-nowrap">
          {passedCount} / {checklist.length} SEO checks met
        </span>
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        {/* Live Google SERP & Social Card Preview Switcher */}
        <div className="rounded-lg border border-[#E8E7E3] bg-[#FAF9F7] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#E8E7E3] flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#6E6D6A]">Live Search &amp; Share Preview</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPreviewTab('google')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded inline-flex items-center gap-1 cursor-pointer ${
                  previewTab === 'google'
                    ? 'bg-[#121212] text-white'
                    : 'text-[#6E6D6A] hover:text-[#121212]'
                }`}
              >
                <Globe className="w-3 h-3" />
                <span>Google SERP</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab('social')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded inline-flex items-center gap-1 cursor-pointer ${
                  previewTab === 'social'
                    ? 'bg-[#121212] text-white'
                    : 'text-[#6E6D6A] hover:text-[#121212]'
                }`}
              >
                <Share2 className="w-3 h-3" />
                <span>Social Card</span>
              </button>
            </div>
          </div>

          {previewTab === 'google' ? (
            <div className="p-4 sm:p-5 bg-white">
              <p className="text-xs text-[#6E6D6A] truncate mb-1">
                polarithweb.github.io &rsaquo; unlisted.past &rsaquo; # &rsaquo; post &rsaquo;{' '}
                {effectiveSlug}
              </p>
              <p className="text-base sm:text-lg font-medium text-[#1a0dab] leading-snug line-clamp-1 mb-1">
                {effectiveSeoTitle} — Unlisted.Past
              </p>
              <p className="text-xs sm:text-[13px] text-[#4d5156] leading-relaxed line-clamp-2">
                {effectiveMetaDesc}
              </p>
            </div>
          ) : (
            <div className="p-4 sm:p-5 bg-white">
              <div className="max-w-md rounded-lg border border-[#E8E7E3] overflow-hidden">
                <div className="aspect-[1.91/1] bg-[#F5F1E8] overflow-hidden flex items-center justify-center">
                  {isSafeHttpUrl(draft.coverImageUrl) ? (
                    <img
                      src={draft.coverImageUrl}
                      alt={draft.coverImageAlt || effectiveSeoTitle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-display text-lg text-[#121212]">Unlisted.Past</span>
                  )}
                </div>
                <div className="p-3.5 bg-[#FAF9F7] border-t border-[#E8E7E3]">
                  <p className="text-[11px] text-[#6E6D6A] uppercase tracking-wider">
                    polarithweb.github.io/unlisted.past
                  </p>
                  <p className="text-sm font-semibold text-[#121212] line-clamp-1 mt-0.5">
                    {effectiveSeoTitle}
                  </p>
                  <p className="text-xs text-[#6E6D6A] line-clamp-2 mt-1">{effectiveMetaDesc}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* URL Slug + Focus Keyword */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="seo-slug" className="text-xs font-medium text-[#121212]">
                URL Slug (GitHub Pages Hash Route)
              </label>
              <span className="text-[11px] text-[#6E6D6A]">
                {slugManuallyEdited ? 'Custom' : 'Auto from title'}
              </span>
            </div>
            <div className="flex items-center rounded-md border border-[#E8E7E3] bg-white focus-within:border-[#8B1E24] overflow-hidden">
              <span className="px-2.5 py-2 text-xs text-[#6E6D6A] bg-[#F7F7F5] border-r border-[#E8E7E3] whitespace-nowrap">
                /#/post/
              </span>
              <input
                id="seo-slug"
                type="text"
                value={draft.slug}
                maxLength={ARTICLE_CONSTRAINTS.SLUG_MAX}
                onChange={(e) => onSlugManualEdit(e.target.value)}
                placeholder="library-of-alexandria-myth"
                className="w-full px-3 py-2 text-xs text-[#121212] font-mono focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="seo-focus-keyword" className="text-xs font-medium text-[#121212]">
                Focus Keyword / Keyphrase
              </label>
              <span className="text-[11px] text-[#6E6D6A] tabular-nums">
                In body: {keywordStats.occurrences}&times; ({keywordStats.density})
              </span>
            </div>
            <input
              id="seo-focus-keyword"
              type="text"
              value={draft.focusKeyword}
              maxLength={ARTICLE_CONSTRAINTS.FOCUS_KEYWORD_MAX}
              onChange={(e) => onUpdate('focusKeyword', e.target.value)}
              placeholder="e.g. Library of Alexandria real cause"
              className="w-full px-3 py-2 text-sm rounded-md border border-[#E8E7E3] bg-white text-[#121212] focus:border-[#8B1E24] focus:outline-none"
            />
          </div>
        </div>

        {/* SEO Title & Meta Description */}
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="seo-title" className="text-xs font-medium text-[#121212]">
                SEO Title Override (optional — defaults to Headline)
              </label>
              <span
                className={`text-[11px] tabular-nums font-medium ${
                  seoTitleLen >= 30 && seoTitleLen <= 60 ? 'text-[#14532D]' : 'text-[#6E6D6A]'
                }`}
              >
                {seoTitleLen} chars (optimal 30–60)
              </span>
            </div>
            <input
              id="seo-title"
              type="text"
              value={draft.seoTitle}
              maxLength={ARTICLE_CONSTRAINTS.SEO_TITLE_MAX}
              onChange={(e) => onUpdate('seoTitle', e.target.value)}
              placeholder="Concise search-optimized title..."
              className="w-full px-3 py-2 text-sm rounded-md border border-[#E8E7E3] bg-white text-[#121212] focus:border-[#8B1E24] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="seo-meta-desc" className="text-xs font-medium text-[#121212]">
                Meta Description
              </label>
              <span
                className={`text-[11px] tabular-nums font-medium ${
                  metaDescLen >= 120 && metaDescLen <= 160 ? 'text-[#14532D]' : 'text-[#6E6D6A]'
                }`}
              >
                {metaDescLen} chars (optimal 120–160)
              </span>
            </div>
            <textarea
              id="seo-meta-desc"
              rows={3}
              value={draft.metaDescription}
              maxLength={ARTICLE_CONSTRAINTS.META_DESC_MAX}
              onChange={(e) => onUpdate('metaDescription', e.target.value)}
              placeholder="Summarize the historical myth and primary-source truth in 1–2 crisp sentences for search snippets..."
              className="w-full px-3 py-2 text-sm rounded-md border border-[#E8E7E3] bg-white text-[#121212] focus:border-[#8B1E24] focus:outline-none resize-y"
            />
          </div>
        </div>

        {/* Keywords Manager */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="seo-keywords-input" className="text-xs font-medium text-[#121212]">
              SEO Keywords &amp; Subject Tags
            </label>
            <span className="text-[11px] text-[#6E6D6A] tabular-nums">
              {draft.keywords.length} / {ARTICLE_CONSTRAINTS.KEYWORDS_MAX_COUNT}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              id="seo-keywords-input"
              type="text"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  addKeywordsFromText(keywordInput);
                }
              }}
              placeholder="Add keywords separated by commas or press Enter..."
              className="flex-1 px-3 py-2 text-sm rounded-md border border-[#E8E7E3] bg-white text-[#121212] focus:border-[#8B1E24] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => addKeywordsFromText(keywordInput)}
              className="px-3.5 py-2 text-xs font-medium rounded-md border border-[#121212] text-[#121212] hover:bg-[#121212] hover:text-white transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          {draft.keywords.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {draft.keywords.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md bg-[#F7F7F5] border border-[#E8E7E3] text-[#121212]"
                >
                  <span>{kw}</span>
                  <button
                    type="button"
                    onClick={() => removeKeyword(kw)}
                    aria-label={`Remove keyword ${kw}`}
                    className="text-[#6E6D6A] hover:text-[#8B1E24] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Cover & OpenGraph Image Metadata */}
        <div className="pt-5 border-t border-[#E8E7E3] space-y-4">
          <p className="text-xs font-medium text-[#121212]">
            Cover &amp; Social Share Image (OpenGraph / Twitter Card)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cover-url" className="block text-xs text-[#6E6D6A] mb-1">
                Cover Image URL (https://...)
              </label>
              <input
                id="cover-url"
                type="url"
                value={draft.coverImageUrl}
                maxLength={ARTICLE_CONSTRAINTS.COVER_URL_MAX}
                onChange={(e) => onUpdate('coverImageUrl', e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm rounded-md border border-[#E8E7E3] bg-white text-[#121212] focus:border-[#8B1E24] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cover-alt" className="block text-xs text-[#6E6D6A] mb-1">
                Image Alt Text (Accessibility &amp; Image SEO)
              </label>
              <input
                id="cover-alt"
                type="text"
                value={draft.coverImageAlt}
                maxLength={ARTICLE_CONSTRAINTS.COVER_ALT_MAX}
                onChange={(e) => onUpdate('coverImageAlt', e.target.value)}
                placeholder="Describe the historical subject shown..."
                className="w-full px-3 py-2 text-sm rounded-md border border-[#E8E7E3] bg-white text-[#121212] focus:border-[#8B1E24] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label htmlFor="cover-caption" className="block text-xs text-[#6E6D6A] mb-1">
              Figure Caption (optional)
            </label>
            <input
              id="cover-caption"
              type="text"
              value={draft.coverImageCaption}
              maxLength={ARTICLE_CONSTRAINTS.COVER_CAPTION_MAX}
              onChange={(e) => onUpdate('coverImageCaption', e.target.value)}
              placeholder="Source attribution or archival plate note..."
              className="w-full px-3 py-2 text-sm rounded-md border border-[#E8E7E3] bg-white text-[#121212] focus:border-[#8B1E24] focus:outline-none"
            />
          </div>
        </div>

        {/* Canonical URL & Search Engine Indexing */}
        <div className="pt-5 border-t border-[#E8E7E3] grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div>
            <label htmlFor="canonical-url" className="block text-xs text-[#6E6D6A] mb-1">
              Canonical URL Override (optional)
            </label>
            <input
              id="canonical-url"
              type="url"
              value={draft.canonicalUrl}
              maxLength={ARTICLE_CONSTRAINTS.CANONICAL_URL_MAX}
              onChange={(e) => onUpdate('canonicalUrl', e.target.value)}
              placeholder="Leave blank for automatic /#/post/ URL"
              className="w-full px-3 py-2 text-xs rounded-md border border-[#E8E7E3] bg-white text-[#121212] focus:border-[#8B1E24] focus:outline-none"
            />
          </div>

          <label className="flex items-start gap-3 pt-2 md:pt-5 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.robotsIndex}
              onChange={(e) => onUpdate('robotsIndex', e.target.checked)}
              className="mt-0.5 accent-[#8B1E24]"
            />
            <span className="text-xs text-[#40403E] leading-relaxed">
              <strong className="text-[#121212] font-medium block">
                Allow Search Engine Indexing (index, follow)
              </strong>
              Uncheck to mark this document as <code>noindex, nofollow</code>.
            </span>
          </label>
        </div>

        {/* Deterministic SEO Readiness Checklist */}
        <div className="pt-5 border-t border-[#E8E7E3]">
          <p className="text-xs font-medium text-[#121212] mb-3">SEO Readiness Audit</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
            {checklist.map((item) => (
              <li key={item.label} className="flex items-start gap-2">
                {item.passed ? (
                  <Check className="w-3.5 h-3.5 text-[#14532D] shrink-0 mt-0.5" />
                ) : (
                  <CircleAlert className="w-3.5 h-3.5 text-[#9B9A96] shrink-0 mt-0.5" />
                )}
                <span className={item.passed ? 'text-[#121212]' : 'text-[#6E6D6A]'}>
                  {item.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
