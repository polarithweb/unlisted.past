import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Article } from '../types/article';
import { EmblemFrame } from './EmblemFrame';
import { isSafeHttpUrl } from '../lib/sanitize';

interface HomeViewProps {
  articles: Article[];
  loading: boolean;
  error: string | null;
  onNavigate: (path: string) => void;
  onRetry: () => void;
}

function formatEditorialDate(date: Date | null): string {
  if (!date) return 'Undated';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function DocumentCover({
  article,
  aspectClass = 'aspect-[16/10]',
}: {
  article: Article;
  aspectClass?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const validCover = isSafeHttpUrl(article.coverImageUrl) && !imgError;

  if (validCover) {
    return (
      <div className={`w-full ${aspectClass} overflow-hidden bg-[#F7F7F5]`}>
        <img
          src={article.coverImageUrl}
          alt={article.coverImageAlt || article.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`w-full ${aspectClass} bg-[#F7F7F5] p-6 flex flex-col justify-between border-b border-[#E8E7E3]`}
    >
      <div className="text-[11px] font-medium text-[#8B1E24]">Unlisted.Past</div>
      <p className="font-display text-lg italic text-[#121212] leading-snug line-clamp-3 my-auto py-3">
        &ldquo;{article.mythClaim || article.subtitle || article.title}&rdquo;
      </p>
      <span className="text-[11px] text-[#6E6D6A]">Historical Document</span>
    </div>
  );
}

export function HomeView({ articles, loading, error, onNavigate, onRetry }: HomeViewProps) {
  const leadArticle = useMemo(() => {
    if (articles.length === 0) return null;
    const explicitFeatured = articles.find((a) => a.featured);
    return explicitFeatured ?? articles[0];
  }, [articles]);

  const gridArticles = useMemo(() => {
    if (!leadArticle) return [];
    return articles.filter((a) => a.slug !== leadArticle.slug);
  }, [articles, leadArticle]);

  return (
    <main className="bg-white">
      {/* Compact, High-Impact Editorial Hero */}
      <section className="max-w-[1140px] mx-auto px-6 pt-12 pb-10 md:pt-16 md:pb-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-medium text-[#6E6D6A]">
              Created by{' '}
              <a
                href="#/about"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/about');
                }}
                className="text-[#121212] hover:text-[#8B1E24] underline underline-offset-4 decoration-[#D6D4CE] transition-colors"
              >
                Priyam Kesh
              </a>
              , Founder &amp; CEO of{' '}
              <a
                href="https://polarithweb.github.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8B1E24] hover:text-[#6D151A] underline underline-offset-4 decoration-[#D6D4CE] transition-colors"
              >
                Polarith Web
              </a>
            </p>

            <h1 className="font-display text-4xl sm:text-5xl md:text-[54px] font-semibold text-[#121212] leading-[1.06] tracking-[-0.03em]">
              History as you know it—{' '}
              <span className="italic font-normal text-[#8B1E24]">you know all wrong.</span>
            </h1>

            <p className="text-[15px] sm:text-base text-[#40403E] leading-[1.7] max-w-xl">
              Primary-source documents dismantling the historical myths textbooks and popular
              culture repeat without checking.
            </p>
          </div>

          <div className="hidden sm:flex items-center shrink-0">
            <EmblemFrame size="hero" />
          </div>
        </div>
      </section>

      {/* Documents Feed — Starts Immediately After Hero (No Search Bar or Era Filters) */}
      <section id="archive-catalog" aria-label="Historical Documents" className="border-t border-[#E8E7E3]">
        <div className="max-w-[1140px] mx-auto px-6 py-10 md:py-12">
          <div className="flex items-baseline justify-between gap-4 pb-8">
            <h2 className="font-display text-2xl sm:text-[28px] font-semibold text-[#121212] tracking-[-0.02em]">
              Documents
            </h2>
            <span className="text-xs text-[#6E6D6A] tabular-nums">
              {loading
                ? 'Syncing...'
                : `${articles.length} ${articles.length === 1 ? 'document' : 'documents'}`}
            </span>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7 animate-pulse">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="space-y-3">
                  <div className="aspect-[16/10] bg-[#F2F1EE] rounded-lg" />
                  <div className="h-3 w-28 bg-[#ECEBE7] rounded" />
                  <div className="h-6 w-5/6 bg-[#ECEBE7] rounded" />
                  <div className="h-4 w-full bg-[#F2F1EE] rounded" />
                </div>
              ))}
            </div>
          )}

          {/* Error State */}
          {!loading && error && (
            <div className="rounded-lg border border-[#E8E7E3] bg-[#F7F7F5] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-[#40403E]">{error}</p>
              <button
                type="button"
                onClick={onRetry}
                className="px-4 py-2 text-xs font-medium text-white bg-[#121212] hover:bg-[#8B1E24] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty Documents State */}
          {!loading && !error && articles.length === 0 && (
            <div className="rounded-xl border border-dashed border-[#D8D6D0] bg-[#FAF9F7] px-6 py-16 text-center">
              <div className="max-w-md mx-auto space-y-4">
                <div className="flex justify-center">
                  <EmblemFrame size="card" />
                </div>
                <h3 className="font-display text-2xl font-medium text-[#121212]">
                  No documents published yet
                </h3>
                <p className="text-sm text-[#6E6D6A] leading-relaxed">
                  Verified historical documents researched by Priyam Kesh will appear right here as
                  soon as they are published.
                </p>
              </div>
            </div>
          )}

          {/* Published Documents Feed */}
          {!loading && !error && leadArticle && (
            <div className="space-y-10">
              {/* Featured / Latest Document */}
              <article
                itemScope
                itemType="https://schema.org/Article"
                className="rounded-xl border border-[#E8E7E3] bg-white overflow-hidden hover:border-[#C9C7C1] transition-colors"
              >
                <a
                  href={`#/post/${leadArticle.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/post/${leadArticle.slug}`);
                  }}
                  className="group grid grid-cols-1 lg:grid-cols-12 items-stretch"
                >
                  <div className="lg:col-span-6">
                    <DocumentCover
                      article={leadArticle}
                      aspectClass="aspect-[16/10] lg:h-full"
                    />
                  </div>

                  <div className="lg:col-span-6 p-7 sm:p-9 flex flex-col justify-between">
                    <div className="space-y-3.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6E6D6A] tabular-nums">
                        <time
                          itemProp="datePublished"
                          dateTime={(leadArticle.publishedAt ?? leadArticle.createdAt)?.toISOString()}
                        >
                          {formatEditorialDate(leadArticle.publishedAt ?? leadArticle.createdAt)}
                        </time>
                        <span aria-hidden="true">·</span>
                        <span>{leadArticle.readingTimeMinutes} min read</span>
                      </div>

                      <h3
                        itemProp="headline"
                        className="font-display text-2xl sm:text-3xl font-semibold text-[#121212] leading-[1.15] tracking-[-0.02em] group-hover:text-[#8B1E24] transition-colors"
                      >
                        {leadArticle.title}
                      </h3>

                      {leadArticle.mythClaim && (
                        <p className="text-sm italic text-[#6E6D6A] font-serif">
                          Common myth: &ldquo;{leadArticle.mythClaim}&rdquo;
                        </p>
                      )}

                      <p
                        itemProp="description"
                        className="text-sm sm:text-[15px] text-[#40403E] leading-[1.7] line-clamp-3"
                      >
                        {leadArticle.excerpt}
                      </p>
                    </div>

                    <div className="pt-6 mt-6 border-t border-[#E8E7E3] flex items-center justify-between text-xs">
                      <span itemProp="author" className="text-[#6E6D6A]">
                        By {leadArticle.authorName}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#8B1E24] group-hover:translate-x-0.5 transition-transform">
                        Read Document <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </a>
              </article>

              {/* Document Grid */}
              {gridArticles.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                  {gridArticles.map((article) => (
                    <article
                      key={article.slug}
                      itemScope
                      itemType="https://schema.org/Article"
                      className="rounded-xl border border-[#E8E7E3] bg-white overflow-hidden hover:border-[#C9C7C1] transition-colors flex flex-col"
                    >
                      <a
                        href={`#/post/${article.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/post/${article.slug}`);
                        }}
                        className="group flex flex-col h-full"
                      >
                        <DocumentCover article={article} aspectClass="aspect-[16/10]" />

                        <div className="p-6 flex flex-col flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6E6D6A] tabular-nums mb-2.5">
                            <time
                              itemProp="datePublished"
                              dateTime={(article.publishedAt ?? article.createdAt)?.toISOString()}
                            >
                              {formatEditorialDate(article.publishedAt ?? article.createdAt)}
                            </time>
                            <span aria-hidden="true">·</span>
                            <span>{article.readingTimeMinutes} min read</span>
                          </div>

                          <h3
                            itemProp="headline"
                            className="font-display text-xl font-semibold text-[#121212] leading-snug mb-2.5 group-hover:text-[#8B1E24] transition-colors"
                          >
                            {article.title}
                          </h3>

                          <p
                            itemProp="description"
                            className="text-sm text-[#6E6D6A] leading-relaxed line-clamp-3 mb-5"
                          >
                            {article.excerpt}
                          </p>

                          <div className="mt-auto pt-4 border-t border-[#E8E7E3] flex items-center justify-between text-xs text-[#6E6D6A]">
                            <span itemProp="author">{article.authorName}</span>
                            <span className="font-medium text-[#121212] group-hover:text-[#8B1E24] transition-colors">
                              Read &rarr;
                            </span>
                          </div>
                        </div>
                      </a>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Clean, Compact Founder Attribution Strip */}
      <section className="border-t border-[#E8E7E3] bg-[#FAF9F7]">
        <div className="max-w-[1140px] mx-auto px-6 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-[#8B1E24]">Creator &amp; Researcher</p>
            <p className="font-display text-xl font-semibold text-[#121212]">
              Created by Priyam Kesh, Founder &amp; CEO of{' '}
              <a
                href="https://polarithweb.github.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8B1E24] underline underline-offset-4 hover:text-[#6D151A] transition-colors"
              >
                Polarith Web
              </a>
            </p>
            <p className="text-sm text-[#40403E] leading-relaxed">
              Every document on Unlisted.Past is independently researched from primary records to
              challenge widely repeated historical misconceptions.
            </p>
          </div>

          <a
            href="#/about"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/about');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-[#121212] bg-white border border-[#E8E7E3] hover:border-[#121212] rounded-md transition-colors whitespace-nowrap self-start md:self-center shrink-0"
          >
            <span>About &amp; Methodology</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>
    </main>
  );
}
