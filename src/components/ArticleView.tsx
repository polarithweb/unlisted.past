import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Link2 } from 'lucide-react';
import type { Article } from '../types/article';
import { fetchArticleBySlug } from '../lib/articles';
import { isSafeHttpUrl, sanitizeEditorialHtml } from '../lib/sanitize';
import { applyArticleSeo } from '../lib/seo';

interface ArticleViewProps {
  slug: string;
  allPublished: Article[];
  onNavigate: (path: string) => void;
}

function formatEditorialDate(date: Date | null): string {
  if (!date) return 'Undated';
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function ArticleView({ slug, allPublished, onNavigate }: ArticleViewProps) {
  const cachedArticle = useMemo(
    () => allPublished.find((item) => item.slug === slug) ?? null,
    [allPublished, slug],
  );

  const [article, setArticle] = useState<Article | null>(cachedArticle);
  const [loading, setLoading] = useState<boolean>(!cachedArticle);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [coverError, setCoverError] = useState(false);
  const [readProgress, setReadProgress] = useState(0);

  const articleBodyRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    setCoverError(false);
    setNotFound(false);
    setError(null);

    if (cachedArticle) {
      setArticle(cachedArticle);
      setLoading(false);
      applyArticleSeo(cachedArticle);
      return;
    }

    setLoading(true);
    fetchArticleBySlug(slug)
      .then((found) => {
        if (!active) return;
        if (!found || found.status !== 'published') {
          setArticle(null);
          setNotFound(true);
        } else {
          setArticle(found);
          applyArticleSeo(found);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load this document.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, cachedArticle]);

  useEffect(() => {
    const updateProgress = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(1, Math.max(0, scrollTop / docHeight)));
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [article?.slug]);

  const sanitizedHtml = useMemo(
    () => (article ? sanitizeEditorialHtml(article.contentHtml) : ''),
    [article],
  );

  const relatedArticles = useMemo(() => {
    if (!article) return [];
    const others = allPublished.filter((a) => a.slug !== article.slug);
    const sameEra = others.filter((a) => a.era === article.era);
    const rest = others.filter((a) => a.era !== article.era);
    return [...sameEra, ...rest].slice(0, 2);
  }, [article, allPublished]);

  const handleCopyLink = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const temp = document.createElement('textarea');
        temp.value = shareUrl;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-[740px] mx-auto px-6 py-16 animate-pulse space-y-5">
        <div className="h-3 w-36 bg-[#ECEBE7] rounded" />
        <div className="h-12 w-full bg-[#ECEBE7] rounded" />
        <div className="h-12 w-3/4 bg-[#ECEBE7] rounded" />
        <div className="h-px bg-[#E8E7E3] my-6" />
        <div className="space-y-3">
          <div className="h-4 w-full bg-[#F2F1EE] rounded" />
          <div className="h-4 w-full bg-[#F2F1EE] rounded" />
          <div className="h-4 w-5/6 bg-[#F2F1EE] rounded" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="max-w-[680px] mx-auto px-6 py-20">
        <div className="rounded-xl border border-[#E8E7E3] bg-[#FAF9F7] p-8">
          <p className="text-xs font-medium text-[#8B1E24] mb-2">Retrieval Error</p>
          <h1 className="font-display text-2xl font-semibold text-[#121212] mb-2">
            Could not open this document
          </h1>
          <p className="text-sm text-[#6E6D6A] mb-6">
            Please check your connection or return to the documents archive.
          </p>
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#121212] hover:bg-[#8B1E24] rounded-md transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Documents</span>
          </a>
        </div>
      </main>
    );
  }

  if (notFound || !article) {
    return (
      <main className="max-w-[680px] mx-auto px-6 py-20">
        <div className="rounded-xl border border-[#E8E7E3] bg-[#FAF9F7] p-8">
          <p className="text-xs font-medium text-[#8B1E24] mb-2">Document Not Found</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#121212] mb-2">
            This historical record does not exist
          </h1>
          <p className="text-sm text-[#6E6D6A] leading-relaxed mb-6">
            The document at <span className="font-mono text-[#121212]">/#/post/{slug}</span> may
            have been removed or is not yet published.
          </p>
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#121212] hover:bg-[#8B1E24] rounded-md transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Documents</span>
          </a>
        </div>
      </main>
    );
  }

  const hasCover = isSafeHttpUrl(article.coverImageUrl) && !coverError;

  return (
    <>
      {/* Fixed Oxblood Reading Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[3px] z-50 bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-[#8B1E24] origin-left will-change-transform transition-transform duration-75 ease-out"
          style={{ transform: `scaleX(${readProgress})` }}
        />
      </div>

      <article
        ref={articleBodyRef}
        itemScope
        itemType="https://schema.org/Article"
        className="bg-white pb-20"
      >
        <header className="max-w-[760px] mx-auto px-6 pt-10 md:pt-14 pb-8">
          <div className="mb-7 flex items-center justify-between gap-4">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E6D6A] hover:text-[#121212] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Documents</span>
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md border border-[#E8E7E3] bg-white text-[#121212] hover:border-[#8B1E24] hover:text-[#8B1E24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#8B1E24]" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6E6D6A] tabular-nums mb-4">
            <time
              itemProp="datePublished"
              dateTime={(article.publishedAt ?? article.createdAt)?.toISOString()}
            >
              {formatEditorialDate(article.publishedAt ?? article.createdAt)}
            </time>
            <span aria-hidden="true">·</span>
            <span>{article.readingTimeMinutes} min read</span>
          </div>

          <h1
            itemProp="headline"
            className="font-display text-3xl sm:text-4xl md:text-[46px] font-semibold text-[#121212] leading-[1.08] tracking-[-0.025em] mb-4"
          >
            {article.title}
          </h1>

          {article.subtitle && (
            <p
              itemProp="description"
              className="text-base sm:text-lg text-[#40403E] leading-relaxed mb-6"
            >
              {article.subtitle}
            </p>
          )}

          {article.mythClaim && (
            <div className="my-7 py-5 px-6 rounded-lg bg-[#FAF9F7] border border-[#E8E7E3]">
              <p className="text-xs font-medium text-[#8B1E24] mb-1.5">
                What Most People Believe Wrongly
              </p>
              <p className="font-display italic text-lg sm:text-xl text-[#121212] leading-snug">
                &ldquo;{article.mythClaim}&rdquo;
              </p>
            </div>
          )}

          <div className="pt-5 border-t border-[#E8E7E3] flex flex-wrap items-center justify-between gap-4 text-xs text-[#6E6D6A]">
            <div itemProp="author" itemScope itemType="https://schema.org/Person">
              <span className="text-[#121212] font-medium">
                By <span itemProp="name">{article.authorName}</span>
              </span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span>Unlisted.Past</span>
            </div>
            <div className="tabular-nums">{article.wordCount.toLocaleString()} words</div>
          </div>
        </header>

        {hasCover && (
          <figure className="max-w-[920px] mx-auto px-6 mb-12">
            <div className="overflow-hidden rounded-lg border border-[#E8E7E3] bg-[#F7F7F5]">
              <img
                src={article.coverImageUrl}
                alt={article.coverImageAlt || article.title}
                referrerPolicy="no-referrer"
                onError={() => setCoverError(true)}
                className="w-full max-h-[540px] object-cover"
              />
            </div>
            {article.coverImageCaption && (
              <figcaption className="mt-2.5 text-xs text-[#6E6D6A]">
                {article.coverImageCaption}
              </figcaption>
            )}
          </figure>
        )}

        <section className="max-w-[700px] mx-auto px-6 pb-12">
          <div
            itemProp="articleBody"
            className="editorial-prose"
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
          />
        </section>

        <footer className="max-w-[700px] mx-auto px-6">
          {article.keywords.length > 0 && (
            <div
              itemProp="keywords"
              className="py-5 border-t border-[#E8E7E3] text-xs text-[#6E6D6A] leading-relaxed"
            >
              <span className="font-medium text-[#121212] mr-2">Topics &amp; Keywords:</span>
              {article.keywords.map((kw, idx) => (
                <span key={kw}>
                  {kw}
                  {idx < article.keywords.length - 1 && (
                    <span className="mx-2 text-[#C8C6C0]" aria-hidden="true">
                      ·
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}

          <div className="py-7 border-t border-b border-[#E8E7E3] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#8B1E24]">Researched By</p>
              <p className="font-display text-lg font-semibold text-[#121212]">
                {article.authorName}
              </p>
              <p className="text-xs text-[#6E6D6A] max-w-md leading-relaxed">
                Created by Priyam Kesh, Founder &amp; CEO of{' '}
                <a
                  href="https://polarithweb.github.io/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#8B1E24] underline underline-offset-4 hover:text-[#6D151A] transition-colors"
                >
                  Polarith Web
                </a>
                . Software Developer and independent historical researcher.
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-[#121212] text-[#121212] hover:bg-[#121212] hover:text-white transition-colors whitespace-nowrap self-start sm:self-center cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
              <span>{copied ? 'Link Copied' : 'Share Document'}</span>
            </button>
          </div>

          {relatedArticles.length > 0 && (
            <div className="pt-12">
              <p className="text-xs font-medium text-[#6E6D6A] mb-5">Continue Reading</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {relatedArticles.map((rel) => (
                  <a
                    key={rel.slug}
                    href={`#/post/${rel.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/post/${rel.slug}`);
                    }}
                    className="group block rounded-lg border border-[#E8E7E3] p-5 hover:border-[#C9C7C1] transition-colors"
                  >
                    <p className="text-xs text-[#6E6D6A] mb-1.5 tabular-nums">
                      {formatEditorialDate(rel.publishedAt ?? rel.createdAt)} ·{' '}
                      {rel.readingTimeMinutes} min read
                    </p>
                    <h3 className="font-display text-lg font-semibold text-[#121212] group-hover:text-[#8B1E24] transition-colors leading-snug mb-2">
                      {rel.title}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6E6D6A] group-hover:text-[#121212]">
                      Read Document <ArrowRight className="w-3 h-3" />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </footer>
      </article>
    </>
  );
}
