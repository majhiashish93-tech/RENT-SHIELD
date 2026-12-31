import { useState, useEffect, useCallback } from 'react';
import type { RoutePath } from '../types';

export function getInvitationTokenFromUrl(): string | null {
  // 1. Check query parameter ?invite=TOKEN
  const searchParams = new URLSearchParams(window.location.search);
  const queryInvite = searchParams.get('invite');
  if (queryInvite && queryInvite.trim()) return queryInvite.trim();

  // 2. Check hash #invite/TOKEN or #invite?token=TOKEN
  const hash = window.location.hash.replace(/^#/, '');
  const hashMatch = hash.match(/^invite(?:\/|\?token=)([^/?&#]+)/);
  if (hashMatch && hashMatch[1]) return hashMatch[1].trim();

  // 3. Check path /invite/TOKEN
  const pathMatch = window.location.pathname.match(/^\/invite\/([^/?&#]+)/);
  if (pathMatch && pathMatch[1]) return pathMatch[1].trim();

  return null;
}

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
  if (hash.startsWith('invite') || path.startsWith('/invite') || window.location.search.includes('invite=')) {
    return '/invite';
  }
  
  if (path.startsWith('/dashboard/tenant')) return '/dashboard/tenant';
  if (path.startsWith('/dashboard/landlord')) return '/dashboard/landlord';
  if (path.startsWith('/reset-password')) return '/reset-password';
  if (path.startsWith('/invite')) return '/invite';

  return '/';
}

export function useNavigation() {
  const [currentRoute, setCurrentRoute] = useState<RoutePath>(() => 
    normalizeRoute(window.location.pathname)
  );
  const [invitationToken, setInvitationToken] = useState<string | null>(() =>
    getInvitationTokenFromUrl()
  );

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentRoute(normalizeRoute(window.location.pathname));
      setInvitationToken(getInvitationTokenFromUrl());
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
      setInvitationToken(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      // Clear stale ?invite= query parameter when navigating away from /invite
      if (targetPath !== '/invite' && window.location.search.includes('invite=')) {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('invite');
        window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
        setInvitationToken(null);
      }
      const hashEquivalent = targetPath.replace(/^\//, '');
      window.location.hash = hashEquivalent;
      if (targetPath === '/invite') {
        setInvitationToken(getInvitationTokenFromUrl());
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return {
    currentRoute,
    navigate,
    invitationToken,
  };
}
