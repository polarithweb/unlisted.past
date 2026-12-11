import { useCallback, useEffect, useState } from 'react';

export type AppRoute =
  | { page: 'home' }
  | { page: 'post'; slug: string }
  | { page: 'about' }
  | { page: 'admin' };

export function parseHashRoute(rawHash: string): AppRoute {
  // Normalize "#/post/my-slug", "#post/my-slug", "#/admin/", ""
  const cleaned = rawHash.replace(/^#/, '').replace(/\/+$/, '') || '/';

  if (cleaned === '/admin' || cleaned === 'admin') {
    return { page: 'admin' };
  }

  if (cleaned === '/about' || cleaned === 'about') {
    return { page: 'about' };
  }

  const postMatch = cleaned.match(/^\/?post\/([^/?#]+)$/);
  if (postMatch && postMatch[1]) {
    try {
      return { page: 'post', slug: decodeURIComponent(postMatch[1]) };
    } catch {
      return { page: 'post', slug: postMatch[1] };
    }
  }

  return { page: 'home' };
}

export function buildHashHref(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `#${normalized}`;
}

export function useHashRoute() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { page: 'home' },
  );

  useEffect(() => {
    // Ensure root URL has clean hash navigation without breaking existing deep links
    const handleHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((path: string) => {
    const targetHash = buildHashHref(path);
    if (window.location.hash === targetHash) {
      setRoute(parseHashRoute(targetHash));
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.location.hash = targetHash;
  }, []);

  return { route, navigate };
}
