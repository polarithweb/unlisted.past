import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ARTICLE_CONSTRAINTS,
  HISTORICAL_ERAS,
  type Article,
  type ArticleEditorDraft,
  type ArticleStatus,
  type HistoricalEra,
} from '../types/article';
import {
  calculateReadingStats,
  isSafeHttpUrl,
  sanitizeEditorialHtml,
  slugify,
  stripHtmlToText,
} from './sanitize';

const COLLECTION_NAME = 'posts';

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const fn = (value as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') return fn();
  }
  return null;
}

function mapDocToArticle(id: string, data: Record<string, unknown>): Article {
  const rawEra = String(data.era ?? 'Global Archive') as HistoricalEra;
  const era: HistoricalEra = HISTORICAL_ERAS.includes(rawEra) ? rawEra : 'Global Archive';
  const rawStatus = String(data.status ?? 'draft') as ArticleStatus;
  const status: ArticleStatus = rawStatus === 'published' ? 'published' : 'draft';

  const keywords = Array.isArray(data.keywords)
    ? data.keywords.filter((k): k is string => typeof k === 'string').slice(0, ARTICLE_CONSTRAINTS.KEYWORDS_MAX_COUNT)
    : [];

  return {
    slug: typeof data.slug === 'string' && data.slug ? data.slug : id,
    title: typeof data.title === 'string' ? data.title : 'Untitled Dispatch',
    subtitle: typeof data.subtitle === 'string' ? data.subtitle : '',
    mythClaim: typeof data.mythClaim === 'string' ? data.mythClaim : '',
    contentHtml: typeof data.contentHtml === 'string' ? data.contentHtml : '',
    excerpt: typeof data.excerpt === 'string' ? data.excerpt : '',
    coverImageUrl: typeof data.coverImageUrl === 'string' ? data.coverImageUrl : '',
    coverImageAlt: typeof data.coverImageAlt === 'string' ? data.coverImageAlt : '',
    coverImageCaption: typeof data.coverImageCaption === 'string' ? data.coverImageCaption : '',
    era,
    topic: typeof data.topic === 'string' ? data.topic : 'Historical Revision',
    authorName: typeof data.authorName === 'string' ? data.authorName : 'Priyam Kesh',
    readingTimeMinutes: typeof data.readingTimeMinutes === 'number' ? data.readingTimeMinutes : 1,
    wordCount: typeof data.wordCount === 'number' ? data.wordCount : 0,
    seoTitle: typeof data.seoTitle === 'string' ? data.seoTitle : '',
    metaDescription: typeof data.metaDescription === 'string' ? data.metaDescription : '',
    focusKeyword: typeof data.focusKeyword === 'string' ? data.focusKeyword : '',
    keywords,
    canonicalUrl: typeof data.canonicalUrl === 'string' ? data.canonicalUrl : '',
    robotsIndex: typeof data.robotsIndex === 'boolean' ? data.robotsIndex : true,
    status,
    featured: Boolean(data.featured),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    publishedAt: toDate(data.publishedAt),
  };
}

function sortByNewest(articles: Article[]): Article[] {
  return [...articles].sort((a, b) => {
    const timeA = (a.publishedAt ?? a.updatedAt ?? a.createdAt)?.getTime() ?? 0;
    const timeB = (b.publishedAt ?? b.updatedAt ?? b.createdAt)?.getTime() ?? 0;
    return timeB - timeA;
  });
}

export async function fetchPublishedArticles(): Promise<Article[]> {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('status', '==', 'published'),
      limit(50),
    );
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => mapDocToArticle(d.id, d.data() as Record<string, unknown>));
    return sortByNewest(items);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function fetchAllArticlesAdmin(): Promise<Article[]> {
  try {
    const q = query(collection(db, COLLECTION_NAME), limit(100));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => mapDocToArticle(d.id, d.data() as Record<string, unknown>));
    return sortByNewest(items);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function fetchArticleBySlug(slug: string): Promise<Article | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!ARTICLE_CONSTRAINTS.SLUG_PATTERN.test(cleanSlug)) {
    return null;
  }
  const docPath = `${COLLECTION_NAME}/${cleanSlug}`;
  try {
    const snap = await getDoc(doc(db, COLLECTION_NAME, cleanSlug));
    if (!snap.exists()) return null;
    return mapDocToArticle(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export function validateDraftForSave(draft: ArticleEditorDraft): string | null {
  const cleanSlug = slugify(draft.slug || draft.title);
  if (
    cleanSlug.length < ARTICLE_CONSTRAINTS.SLUG_MIN ||
    cleanSlug.length > ARTICLE_CONSTRAINTS.SLUG_MAX ||
    !ARTICLE_CONSTRAINTS.SLUG_PATTERN.test(cleanSlug)
  ) {
    return 'Please enter a valid URL slug (letters, numbers, and hyphens only).';
  }

  const title = draft.title.trim();
  if (title.length < ARTICLE_CONSTRAINTS.TITLE_MIN || title.length > ARTICLE_CONSTRAINTS.TITLE_MAX) {
    return `Headline must be between ${ARTICLE_CONSTRAINTS.TITLE_MIN} and ${ARTICLE_CONSTRAINTS.TITLE_MAX} characters.`;
  }

  const sanitizedHtml = sanitizeEditorialHtml(draft.contentHtml);
  const plainText = stripHtmlToText(sanitizedHtml);
  if (plainText.length < ARTICLE_CONSTRAINTS.CONTENT_MIN) {
    return 'Please write at least a short paragraph before saving this dispatch.';
  }
  if (sanitizedHtml.length > ARTICLE_CONSTRAINTS.CONTENT_MAX) {
    return 'Article body exceeds the maximum allowed size.';
  }

  if (draft.coverImageUrl.trim() && !isSafeHttpUrl(draft.coverImageUrl.trim())) {
    return 'Cover image URL must start with https:// or http://.';
  }

  if (draft.canonicalUrl.trim() && !isSafeHttpUrl(draft.canonicalUrl.trim())) {
    return 'Canonical URL must start with https:// or http://.';
  }

  const topic = draft.topic.trim();
  if (topic.length < ARTICLE_CONSTRAINTS.TOPIC_MIN || topic.length > ARTICLE_CONSTRAINTS.TOPIC_MAX) {
    return `Department / Topic must be between ${ARTICLE_CONSTRAINTS.TOPIC_MIN} and ${ARTICLE_CONSTRAINTS.TOPIC_MAX} characters.`;
  }

  return null;
}

export async function saveArticle(
  draft: ArticleEditorDraft,
  options: { isEditingExisting: boolean; originalSlug?: string; existingPublishedAt?: Date | null },
): Promise<string> {
  const cleanSlug = slugify(draft.slug || draft.title);
  const sanitizedHtml = sanitizeEditorialHtml(draft.contentHtml).slice(0, ARTICLE_CONSTRAINTS.CONTENT_MAX);
  const { wordCount: rawWordCount, readingTimeMinutes: rawReadMins } =
    calculateReadingStats(sanitizedHtml);
  const wordCount = Math.min(50000, Math.max(1, Math.round(rawWordCount)));
  const readingTimeMinutes = Math.min(180, Math.max(1, Math.round(rawReadMins)));
  const autoExcerpt = stripHtmlToText(sanitizedHtml).slice(0, 260);
  const excerpt = (draft.excerpt.trim() || autoExcerpt).slice(0, ARTICLE_CONSTRAINTS.EXCERPT_MAX);

  const normalizedKeywords = Array.from(
    new Set(
      draft.keywords
        .map((k) => k.trim().slice(0, ARTICLE_CONSTRAINTS.KEYWORD_ITEM_MAX))
        .filter(Boolean),
    ),
  ).slice(0, ARTICLE_CONSTRAINTS.KEYWORDS_MAX_COUNT);

  const era: HistoricalEra = HISTORICAL_ERAS.includes(draft.era) ? draft.era : 'Global Archive';
  const coverImageUrl = draft.coverImageUrl.trim().slice(0, ARTICLE_CONSTRAINTS.COVER_URL_MAX);
  const canonicalUrl = draft.canonicalUrl.trim().slice(0, ARTICLE_CONSTRAINTS.CANONICAL_URL_MAX);

  const sharedFields = {
    slug: cleanSlug,
    title: draft.title.trim().slice(0, ARTICLE_CONSTRAINTS.TITLE_MAX),
    subtitle: draft.subtitle.trim().slice(0, ARTICLE_CONSTRAINTS.SUBTITLE_MAX),
    mythClaim: draft.mythClaim.trim().slice(0, ARTICLE_CONSTRAINTS.MYTH_CLAIM_MAX),
    contentHtml: sanitizedHtml,
    excerpt,
    coverImageUrl,
    coverImageAlt: draft.coverImageAlt.trim().slice(0, ARTICLE_CONSTRAINTS.COVER_ALT_MAX),
    coverImageCaption: draft.coverImageCaption.trim().slice(0, ARTICLE_CONSTRAINTS.COVER_CAPTION_MAX),
    era,
    topic: draft.topic.trim().slice(0, ARTICLE_CONSTRAINTS.TOPIC_MAX) || 'Historical Revision',
    authorName: draft.authorName.trim().slice(0, ARTICLE_CONSTRAINTS.AUTHOR_MAX) || 'Priyam Kesh',
    readingTimeMinutes,
    wordCount,
    seoTitle: draft.seoTitle.trim().slice(0, ARTICLE_CONSTRAINTS.SEO_TITLE_MAX),
    metaDescription: draft.metaDescription.trim().slice(0, ARTICLE_CONSTRAINTS.META_DESC_MAX),
    focusKeyword: draft.focusKeyword.trim().slice(0, ARTICLE_CONSTRAINTS.FOCUS_KEYWORD_MAX),
    keywords: normalizedKeywords,
    canonicalUrl,
    robotsIndex: Boolean(draft.robotsIndex),
    status: draft.status,
    featured: Boolean(draft.featured),
    updatedAt: serverTimestamp(),
    publishedAt:
      draft.status === 'published'
        ? options.existingPublishedAt
          ? Timestamp.fromDate(options.existingPublishedAt)
          : serverTimestamp()
        : null,
  };

  const docPath = `${COLLECTION_NAME}/${cleanSlug}`;
  const docRef = doc(db, COLLECTION_NAME, cleanSlug);

  try {
    if (options.isEditingExisting && options.originalSlug === cleanSlug) {
      await updateDoc(docRef, sharedFields);
    } else {
      await setDoc(docRef, {
        ...sharedFields,
        createdAt: serverTimestamp(),
      });
      if (options.isEditingExisting && options.originalSlug && options.originalSlug !== cleanSlug) {
        await deleteDoc(doc(db, COLLECTION_NAME, options.originalSlug));
      }
    }
    return cleanSlug;
  } catch (error) {
    handleFirestoreError(
      error,
      options.isEditingExisting && options.originalSlug === cleanSlug
        ? OperationType.UPDATE
        : OperationType.CREATE,
      docPath,
    );
  }
}

export async function toggleArticlePublication(article: Article): Promise<ArticleStatus> {
  const nextStatus: ArticleStatus = article.status === 'published' ? 'draft' : 'published';
  const docPath = `${COLLECTION_NAME}/${article.slug}`;
  try {
    await updateDoc(doc(db, COLLECTION_NAME, article.slug), {
      status: nextStatus,
      publishedAt:
        nextStatus === 'published'
          ? article.publishedAt
            ? Timestamp.fromDate(article.publishedAt)
            : serverTimestamp()
          : null,
      updatedAt: serverTimestamp(),
    });
    return nextStatus;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteArticleBySlug(slug: string): Promise<void> {
  const docPath = `${COLLECTION_NAME}/${slug}`;
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, slug));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
