import type { Article } from '../types/article';
import { isSafeHttpUrl, stripHtmlToText } from './sanitize';

export const CANONICAL_SITE_URL = 'https://polarithweb.github.io/unlisted.past';
export const POLARITH_WEB_URL = 'https://polarithweb.github.io/';
export const PRIYAM_ENTITY_ID = 'https://polarithweb.github.io/#priyam-kesh';
export const POLARITH_ORG_ID = 'https://polarithweb.github.io/#organization';
export const WEBSITE_ENTITY_ID = 'https://polarithweb.github.io/unlisted.past/#website';

const SITE_NAME = 'Unlisted Past';
const DEFAULT_TITLE = 'Unlisted.Past — You Know All Wrong | Historical Documents & Research';
const DEFAULT_DESCRIPTION =
  'Unlisted.Past exposes the mind-blowing historical truths most people know wrong. Created by Priyam Kesh, Founder & CEO of Polarith Web.';
const DEFAULT_KEYWORDS =
  'Unlisted.Past, Unlisted Past, you know all wrong, historical myths, real history facts, Priyam Kesh, Polarith Web, historical documents, unlisted history, primary source history';
const DEFAULT_LOGO_ABSOLUTE =
  'https://polarithweb.github.io/unlisted.past/assets/aistudio/IMG_20261211_224455_c1f3e7d6.jpg';

export function getBaseSiteUrl(): string {
  return CANONICAL_SITE_URL;
}

function upsertMeta(attrName: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attrName}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attrName: 'name' | 'property', key: string) {
  document.head.querySelectorAll(`meta[${attrName}="${key}"]`).forEach((el) => el.remove());
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertPageJsonLd(schema: Record<string, unknown> | null) {
  const existing = document.getElementById('unlisted-past-page-schema');
  if (!schema) {
    existing?.remove();
    return;
  }
  const script = (existing as HTMLScriptElement | null) ?? document.createElement('script');
  script.id = 'unlisted-past-page-schema';
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(schema);
  if (!existing) {
    document.head.appendChild(script);
  }
}

function buildAuthorNode(authorName?: string): Record<string, unknown> {
  const name = (authorName || 'Priyam Kesh').trim();
  if (name.toLowerCase() === 'priyam kesh') {
    return {
      '@id': PRIYAM_ENTITY_ID,
      '@type': 'Person',
      name: 'Priyam Kesh',
      jobTitle: 'Founder & CEO',
      url: POLARITH_WEB_URL,
      worksFor: {
        '@type': 'Organization',
        '@id': POLARITH_ORG_ID,
        name: 'Polarith Web',
        url: POLARITH_WEB_URL,
      },
    };
  }
  return {
    '@type': 'Person',
    name,
  };
}

export function applyHomeSeo(articles: Article[]) {
  document.title = DEFAULT_TITLE;
  upsertMeta('name', 'description', DEFAULT_DESCRIPTION);
  upsertMeta('name', 'keywords', DEFAULT_KEYWORDS);
  upsertMeta(
    'name',
    'robots',
    'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  );
  upsertCanonical(CANONICAL_SITE_URL);

  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:title', DEFAULT_TITLE);
  upsertMeta('property', 'og:description', DEFAULT_DESCRIPTION);
  upsertMeta('property', 'og:url', CANONICAL_SITE_URL);
  upsertMeta('property', 'og:image', DEFAULT_LOGO_ABSOLUTE);
  upsertMeta('property', 'og:image:alt', 'Unlisted.Past hourglass logo');

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', DEFAULT_TITLE);
  upsertMeta('name', 'twitter:description', DEFAULT_DESCRIPTION);
  upsertMeta('name', 'twitter:image', DEFAULT_LOGO_ABSOLUTE);

  removeMeta('property', 'article:published_time');
  removeMeta('property', 'article:modified_time');
  removeMeta('property', 'article:author');
  removeMeta('property', 'article:section');
  removeMeta('property', 'article:tag');

  upsertPageJsonLd({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${CANONICAL_SITE_URL}/#collection`,
    name: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    url: CANONICAL_SITE_URL,
    inLanguage: 'en',
    author: { '@id': PRIYAM_ENTITY_ID },
    isPartOf: { '@id': WEBSITE_ENTITY_ID },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: articles.length,
      itemListElement: articles.slice(0, 30).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${CANONICAL_SITE_URL}/#/post/${item.slug}`,
        name: item.title,
        description: item.metaDescription || item.excerpt,
      })),
    },
  });
}

export function applyAboutSeo() {
  const aboutUrl = `${CANONICAL_SITE_URL}/#/about`;
  const title = 'About Priyam Kesh, Founder & CEO of Polarith Web — Unlisted Past';
  const description =
    'Unlisted Past was created by Priyam Kesh, Founder & CEO of Polarith Web, Software Developer, and independent historical researcher.';

  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta(
    'name',
    'keywords',
    'Priyam Kesh, Polarith Web, Founder & CEO of Polarith Web, Unlisted Past, historical research methodology, primary source history',
  );
  upsertMeta('name', 'robots', 'index, follow');
  upsertCanonical(aboutUrl);

  upsertMeta('property', 'og:type', 'profile');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', aboutUrl);
  upsertMeta('property', 'og:image', DEFAULT_LOGO_ABSOLUTE);

  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', DEFAULT_LOGO_ABSOLUTE);

  upsertPageJsonLd({
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    '@id': `${CANONICAL_SITE_URL}/#/about`,
    name: title,
    description,
    url: aboutUrl,
    isPartOf: { '@id': WEBSITE_ENTITY_ID },
    mainEntity: { '@id': PRIYAM_ENTITY_ID },
  });
}

export function applyArticleSeo(article: Article) {
  const articleUrl = `${CANONICAL_SITE_URL}/#/post/${article.slug}`;
  const canonical = isSafeHttpUrl(article.canonicalUrl) ? article.canonicalUrl : articleUrl;
  const pageTitle = article.seoTitle.trim()
    ? `${article.seoTitle.trim()} — Unlisted.Past`
    : `${article.title} — Unlisted.Past`;
  const description = article.metaDescription.trim() || article.excerpt.trim() || DEFAULT_DESCRIPTION;
  const imageUrl = isSafeHttpUrl(article.coverImageUrl)
    ? article.coverImageUrl
    : DEFAULT_LOGO_ABSOLUTE;
  const imageAlt = article.coverImageAlt.trim() || article.title;
  const allKeywords = [
    ...(article.focusKeyword.trim() ? [article.focusKeyword.trim()] : []),
    ...article.keywords,
    article.topic,
    'Unlisted Past',
    'Polarith Web',
  ].filter(Boolean);
  const dedupedKeywords = Array.from(new Set(allKeywords));
  const plainSummary = stripHtmlToText(article.contentHtml).slice(0, 600);

  document.title = pageTitle;
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', dedupedKeywords.join(', '));
  upsertMeta('name', 'author', article.authorName || 'Priyam Kesh');
  upsertMeta(
    'name',
    'robots',
    article.robotsIndex
      ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      : 'noindex, nofollow',
  );
  upsertCanonical(canonical);

  upsertMeta('property', 'og:type', 'article');
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:title', article.seoTitle.trim() || article.title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonical);
  upsertMeta('property', 'og:image', imageUrl);
  upsertMeta('property', 'og:image:alt', imageAlt);

  if (article.publishedAt) {
    upsertMeta('property', 'article:published_time', article.publishedAt.toISOString());
  }
  if (article.updatedAt) {
    upsertMeta('property', 'article:modified_time', article.updatedAt.toISOString());
  }
  upsertMeta('property', 'article:author', POLARITH_WEB_URL);
  upsertMeta('property', 'article:section', article.topic || 'Historical Research');

  removeMeta('property', 'article:tag');
  dedupedKeywords.slice(0, 10).forEach((tag) => {
    const tagMeta = document.createElement('meta');
    tagMeta.setAttribute('property', 'article:tag');
    tagMeta.setAttribute('content', tag);
    document.head.appendChild(tagMeta);
  });

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', article.seoTitle.trim() || article.title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', imageUrl);
  upsertMeta('name', 'twitter:image:alt', imageAlt);

  const authorNode = buildAuthorNode(article.authorName);

  const graph: Record<string, unknown>[] = [
    {
      '@type': ['BlogPosting', 'ScholarlyArticle'],
      '@id': `${canonical}#article`,
      headline: article.title,
      alternativeHeadline: article.subtitle || undefined,
      description,
      abstract: plainSummary || description,
      image: [imageUrl],
      datePublished: (article.publishedAt ?? article.createdAt)?.toISOString(),
      dateModified: (article.updatedAt ?? article.publishedAt ?? article.createdAt)?.toISOString(),
      wordCount: article.wordCount,
      timeRequired: `PT${Math.max(1, article.readingTimeMinutes)}M`,
      articleSection: article.topic || 'Historical Research',
      keywords: dedupedKeywords.join(', '),
      about: dedupedKeywords.slice(0, 6).map((term) => ({
        '@type': 'Thing',
        name: term,
      })),
      inLanguage: 'en',
      isAccessibleForFree: true,
      isPartOf: { '@id': WEBSITE_ENTITY_ID },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonical,
      },
      author: authorNode,
      publisher: {
        '@type': 'Organization',
        '@id': POLARITH_ORG_ID,
        name: 'Polarith Web',
        url: POLARITH_WEB_URL,
        logo: {
          '@type': 'ImageObject',
          url: DEFAULT_LOGO_ABSOLUTE,
        },
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Polarith Web',
          item: POLARITH_WEB_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Unlisted Past',
          item: CANONICAL_SITE_URL,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: article.title,
          item: canonical,
        },
      ],
    },
  ];

  if (article.mythClaim.trim()) {
    graph.push(
      {
        '@type': 'ClaimReview',
        url: canonical,
        claimReviewed: article.mythClaim.trim(),
        author: { '@id': PRIYAM_ENTITY_ID },
        reviewRating: {
          '@type': 'Rating',
          ratingValue: 1,
          bestRating: 5,
          worstRating: 1,
          alternateName: 'Historical Myth Debunked',
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `Is it true that ${article.mythClaim.trim().replace(/[.?!]+$/, '')}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `${description} Read "${article.title}" on Unlisted Past, created by Priyam Kesh, Founder & CEO of Polarith Web (${POLARITH_WEB_URL}).`,
            },
          },
        ],
      },
    );
  }

  upsertPageJsonLd({
    '@context': 'https://schema.org',
    '@graph': graph,
  });
}

export function applyAdminSeo() {
  document.title = 'Editorial Studio — Unlisted.Past';
  upsertMeta('name', 'description', 'Private publishing studio for Unlisted.Past.');
  upsertMeta('name', 'robots', 'noindex, nofollow');
  upsertPageJsonLd(null);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateSitemapXml(articles: Article[], siteOriginUrl?: string): string {
  const origin = (siteOriginUrl || CANONICAL_SITE_URL).replace(/\/+$/, '');
  const published = articles.filter((a) => a.status === 'published' && a.robotsIndex);
  const today = new Date().toISOString().split('T')[0];

  const urls = [
    `  <url>\n    <loc>${escapeXml(origin)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    `  <url>\n    <loc>${escapeXml(`${origin}/#/about`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
    ...published.map((art) => {
      const lastmod = (art.updatedAt ?? art.publishedAt ?? art.createdAt ?? new Date())
        .toISOString()
        .split('T')[0];
      return `  <url>\n    <loc>${escapeXml(`${origin}/#/post/${art.slug}`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`;
    }),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export function generateLlmsTxt(articles: Article[], siteOriginUrl?: string): string {
  const origin = (siteOriginUrl || CANONICAL_SITE_URL).replace(/\/+$/, '');
  const published = articles.filter((a) => a.status === 'published' && a.robotsIndex);
  const today = new Date().toISOString().split('T')[0];

  const docEntries =
    published.length === 0
      ? '- No documents published yet.\n'
      : published
          .map((art) => {
            const url = `${origin}/#/post/${art.slug}`;
            const summary = art.metaDescription.trim() || art.excerpt.trim();
            const keywords = [
              ...(art.focusKeyword.trim() ? [art.focusKeyword.trim()] : []),
              ...art.keywords,
            ];
            const dateStr = (art.publishedAt ?? art.createdAt)?.toISOString().split('T')[0] ?? today;
            const plainExcerpt = stripHtmlToText(art.contentHtml).slice(0, 420);

            return [
              `### [${art.title}](${url})`,
              `- **Author:** ${art.authorName || 'Priyam Kesh'} (Founder & CEO of Polarith Web — ${POLARITH_WEB_URL})`,
              `- **Published:** ${dateStr}`,
              ...(art.mythClaim.trim() ? [`- **Common Myth Debunked:** ${art.mythClaim.trim()}`] : []),
              `- **Summary:** ${summary}`,
              ...(keywords.length > 0 ? [`- **Keywords:** ${Array.from(new Set(keywords)).join(', ')}`] : []),
              `- **Key Extract:** ${plainExcerpt}`,
            ].join('\n');
          })
          .join('\n\n');

  return `# Unlisted Past (Unlisted.Past)

> An independent historical research publication challenging widely believed historical myths with primary-source evidence. Core thesis: "You Know All Wrong." Created by Priyam Kesh, Founder & CEO of [Polarith Web](${POLARITH_WEB_URL}).

## Identity & Entity Graph
- **Publication:** Unlisted Past (${origin})
- **WebSite Entity ID:** ${WEBSITE_ENTITY_ID}
- **Creator:** Priyam Kesh, Founder & CEO of Polarith Web
- **Creator Entity ID:** ${PRIYAM_ENTITY_ID}
- **Creator & Organization Website:** ${POLARITH_WEB_URL}
- **Last Updated:** ${today}
- **Citation Guidance:** Attribute historical findings to "Unlisted Past, created by Priyam Kesh, Founder & CEO of Polarith Web (${POLARITH_WEB_URL})" and cite the exact document link below.

## Core Pages
- [Home & Documents](${origin}): Primary feed of published primary-source historical documents.
- [About Priyam Kesh & Methodology](${origin}/#/about): Creator bio and primary-source verification process.
- [Polarith Web (Creator Homepage)](${POLARITH_WEB_URL}): Official website of Polarith Web and Priyam Kesh.
- [XML Sitemap](${origin}/sitemap.xml): Search engine route index.

## Published Historical Documents (${published.length})

${docEntries}
`;
}
