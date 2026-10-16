import { useState, useEffect, useCallback } from 'react';
import type { RoutePath } from '../types';

export function normalizeRoute(path: string): RoutePath {
  // Check hash first (useful in Vite SPA environments without server-side catchall)
  const hash = window.location.hash.replace(/^#/, '');
  
  if (hash === 'dashboard/tenant' || hash === 'dashboard-tenant' || path === '/dashboard/tenant') {
    return '/dashboard/tenant';
  }
  if (hash === 'dashboard/landlord' || hash === 'dashboard-landlord' || path === '/dashboard/landlord') {
    return '/dashboard/landlord';
  }
  if (hash === 'reset-password' || path === '/reset-password' || hash.includes('type=recovery')) {
    return '/reset-password';
  }
  
  if (path.startsWith('/dashboard/tenant')) return '/dashboard/tenant';
  if (path.startsWith('/dashboard/landlord')) return '/dashboard/landlord';
  if (path.startsWith('/reset-password')) return '/reset-password';

  return '/';
}

export function useNavigation() {
  const [currentRoute, setCurrentRoute] = useState<RoutePath>(() => 
    normalizeRoute(window.location.pathname)
  );

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentRoute(normalizeRoute(window.location.pathname));
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const navigate = useCallback((targetPath: RoutePath) => {
    setCurrentRoute(targetPath);
    if (targetPath === '/') {
      window.history.pushState({}, '', window.location.origin + window.location.pathname);
      window.location.hash = '';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const hashEquivalent = targetPath.replace(/^\//, '');
      window.location.hash = hashEquivalent;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return {
    currentRoute,
    navigate,
  };
}
