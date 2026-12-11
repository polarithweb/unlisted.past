import { useCallback, useEffect, useState } from 'react';
import type { Article } from './types/article';
import { fetchPublishedArticles } from './lib/articles';
import { useHashRoute } from './hooks/useHashRoute';
import { applyAboutSeo, applyAdminSeo, applyHomeSeo } from './lib/seo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SiteHeader } from './components/SiteHeader';
import { SiteFooter } from './components/SiteFooter';
import { HomeView } from './components/HomeView';
import { ArticleView } from './components/ArticleView';
import { AboutView } from './components/AboutView';
import { AdminView } from './components/AdminView';

function UnlistedPastApp() {
  const { route, navigate } = useHashRoute();
  const [publishedArticles, setPublishedArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPublished = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await fetchPublishedArticles();
      setPublishedArticles(items);
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      if (raw.toLowerCase().includes('quota exceeded')) {
        setError('Daily Firestore read quota reached. Access resets at midnight Pacific.');
      } else {
        setError('Unable to reach the archival database right now. Please try again shortly.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPublished();
  }, [loadPublished]);

  // Apply route-level SEO tags whenever hash route changes
  useEffect(() => {
    if (route.page === 'home') {
      applyHomeSeo(publishedArticles);
    } else if (route.page === 'about') {
      applyAboutSeo();
    } else if (route.page === 'admin') {
      applyAdminSeo();
    }
  }, [route.page, publishedArticles]);

  const jumpToArchive = useCallback(() => {
    document.getElementById('archive-catalog')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Hidden Admin Portal renders standalone without public chrome
  if (route.page === 'admin') {
    return (
      <AdminView
        onNavigate={navigate}
        onArchiveMutated={() => {
          void loadPublished();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FCFCFB] text-[#141413]">
      <SiteHeader route={route} onNavigate={navigate} onJumpToArchive={jumpToArchive} />

      <div className="flex-1">
        {route.page === 'home' && (
          <HomeView
            articles={publishedArticles}
            loading={loading}
            error={error}
            onNavigate={navigate}
            onRetry={() => void loadPublished()}
          />
        )}

        {route.page === 'post' && (
          <ArticleView
            slug={route.slug}
            allPublished={publishedArticles}
            onNavigate={navigate}
          />
        )}

        {route.page === 'about' && <AboutView onNavigate={navigate} />}
      </div>

      <SiteFooter onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <UnlistedPastApp />
    </ErrorBoundary>
  );
}
