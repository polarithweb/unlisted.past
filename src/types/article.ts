export const HISTORICAL_ERAS = [
  'Ancient World',
  'Medieval',
  'Early Modern',
  'Modern Era',
  'Unlisted Science',
  'Global Archive',
] as const;

export type HistoricalEra = (typeof HISTORICAL_ERAS)[number];

export type ArticleStatus = 'draft' | 'published';

/**
 * Validation constants synchronized verbatim with firebase-blueprint.json and firestore.rules
 */
export const ARTICLE_CONSTRAINTS = {
  SLUG_MIN: 2,
  SLUG_MAX: 120,
  SLUG_PATTERN: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  TITLE_MIN: 3,
  TITLE_MAX: 180,
  SUBTITLE_MAX: 320,
  MYTH_CLAIM_MAX: 320,
  CONTENT_MIN: 10,
  CONTENT_MAX: 250000,
  EXCERPT_MAX: 500,
  COVER_URL_MAX: 1000,
  COVER_ALT_MAX: 240,
  COVER_CAPTION_MAX: 300,
  TOPIC_MIN: 2,
  TOPIC_MAX: 60,
  AUTHOR_MIN: 2,
  AUTHOR_MAX: 80,
  SEO_TITLE_MAX: 120,
  META_DESC_MAX: 320,
  FOCUS_KEYWORD_MAX: 100,
  KEYWORDS_MAX_COUNT: 15,
  KEYWORD_ITEM_MAX: 60,
  CANONICAL_URL_MAX: 1000,
} as const;

export interface Article {
  slug: string;
  title: string;
  subtitle: string;
  mythClaim: string;
  contentHtml: string;
  excerpt: string;
  coverImageUrl: string;
  coverImageAlt: string;
  coverImageCaption: string;
  era: HistoricalEra;
  topic: string;
  authorName: string;
  readingTimeMinutes: number;
  wordCount: number;
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  keywords: string[];
  canonicalUrl: string;
  robotsIndex: boolean;
  status: ArticleStatus;
  featured: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
  publishedAt: Date | null;
}

export interface ArticleEditorDraft {
  slug: string;
  title: string;
  subtitle: string;
  mythClaim: string;
  contentHtml: string;
  excerpt: string;
  coverImageUrl: string;
  coverImageAlt: string;
  coverImageCaption: string;
  era: HistoricalEra;
  topic: string;
  authorName: string;
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  keywords: string[];
  canonicalUrl: string;
  robotsIndex: boolean;
  status: ArticleStatus;
  featured: boolean;
}

export const EMPTY_ARTICLE_DRAFT: ArticleEditorDraft = {
  slug: '',
  title: '',
  subtitle: '',
  mythClaim: '',
  contentHtml: '',
  excerpt: '',
  coverImageUrl: '',
  coverImageAlt: '',
  coverImageCaption: '',
  era: 'Global Archive',
  topic: 'Historical Revision',
  authorName: 'Priyam Kesh',
  seoTitle: '',
  metaDescription: '',
  focusKeyword: '',
  keywords: [],
  canonicalUrl: '',
  robotsIndex: true,
  status: 'draft',
  featured: false,
};
