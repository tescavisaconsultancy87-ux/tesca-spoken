'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

const CLICKABLE_SELECTOR =
  'a, button, [role="button"], input[type="submit"], input[type="button"], summary, [data-clickable], [onclick]';

const IGNORED_BACKGROUND_URL =
  /(stats|presence|heartbeat|notifications|announcements|google-rating|leads-count|health|report-client-error|analytics|posthog|googletagmanager|google-analytics|gtag\/js|clarity\.ms|ingest)/i;

function isNavigableAnchor(anchor: HTMLAnchorElement, event: MouseEvent): boolean {
  const href = anchor.getAttribute('href');
  if (!href) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if (anchor.target && anchor.target !== '_self') return false;
  if (anchor.hasAttribute('download')) return false;
  if (
    href.startsWith('#') ||
    href.startsWith('javascript:') ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:')
  ) {
    return false;
  }

  try {
    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin) return false;
    if (
      url.pathname === window.location.pathname &&
      url.search === window.location.search
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export default function NavigationProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);

  const modeRef = useRef<'idle' | 'nav' | 'fetch'>('idle');
  const lastClickAtRef = useRef(0);
  const activeFetchCountRef = useRef(0);
  const safetyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialRouteRef = useRef(true);

  const clearTimers = useCallback(() => {
    if (safetyTimeoutRef.current) {
      clearTimeout(safetyTimeoutRef.current);
      safetyTimeoutRef.current = null;
    }
  }, []);

  const stopLoading = useCallback(() => {
    clearTimers();
    modeRef.current = 'idle';
    setVisible(false);
    if (typeof document !== 'undefined') {
      document.body?.removeAttribute('aria-busy');
    }
  }, [clearTimers]);

  const startLoading = useCallback(
    (mode: 'nav' | 'fetch' = 'nav') => {
      clearTimers();
      modeRef.current = mode;
      setVisible(true);
      if (typeof document !== 'undefined') {
        document.body?.setAttribute('aria-busy', 'true');
      }

      safetyTimeoutRef.current = setTimeout(() => {
        activeFetchCountRef.current = 0;
        stopLoading();
      }, 8000);
    },
    [clearTimers, stopLoading]
  );

  // Complete route loader when pathname or searchParams update
  useEffect(() => {
    if (initialRouteRef.current) {
      initialRouteRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      if (modeRef.current === 'nav' || activeFetchCountRef.current === 0) {
        stopLoading();
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [pathname, searchParams, stopLoading]);

  useEffect(() => {
    const applyTapFeedback = (el: HTMLElement) => {
      el.setAttribute('data-tap-active', 'true');
      window.setTimeout(() => {
        if (el.isConnected) {
          el.removeAttribute('data-tap-active');
        }
      }, 280);
    };

    const handleClick = (e: MouseEvent) => {
      // Block extra clicks while a navigation or API action is actively processing
      if (modeRef.current === 'nav' || modeRef.current === 'fetch') {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      const rawTarget = e.target;
      if (!(rawTarget instanceof Element)) return;

      const clickable = rawTarget.closest(CLICKABLE_SELECTOR) as HTMLElement | null;
      if (!clickable) return;
      if (
        (clickable as HTMLButtonElement).disabled ||
        clickable.getAttribute('aria-disabled') === 'true'
      ) {
        return;
      }

      lastClickAtRef.current = Date.now();
      applyTapFeedback(clickable);

      const anchor =
        clickable.tagName === 'A'
          ? (clickable as HTMLAnchorElement)
          : (rawTarget.closest('a') as HTMLAnchorElement | null);

      if (anchor && isNavigableAnchor(anchor, e)) {
        startLoading('nav');
      }
    };

    const handleSubmit = (e: SubmitEvent) => {
      if (modeRef.current === 'nav' || modeRef.current === 'fetch') {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      lastClickAtRef.current = Date.now();
      startLoading('fetch');
    };

    // Detect programmatic router.push(...) navigations from buttons
    const originalPushState = window.history.pushState.bind(window.history);
    window.history.pushState = function patchedPushState(
      data: unknown,
      unused: string,
      url?: string | URL | null
    ) {
      if (url && Date.now() - lastClickAtRef.current < 2500) {
        try {
          const targetUrl = new URL(String(url), window.location.href);
          if (
            targetUrl.origin === window.location.origin &&
            (targetUrl.pathname !== window.location.pathname ||
              targetUrl.search !== window.location.search)
          ) {
            startLoading('nav');
          }
        } catch {
          // ignore malformed URL
        }
      }
      return originalPushState(data, unused, url);
    };

    // Detect user-triggered API calls (button submits, modal forms, etc.)
    const originalFetch = window.fetch.bind(window);
    window.fetch = async function patchedFetch(
      input: RequestInfo | URL,
      init?: RequestInit
    ): Promise<Response> {
      const urlStr =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : input.url;

      const isUserInitiated =
        Date.now() - lastClickAtRef.current < 1500 &&
        !IGNORED_BACKGROUND_URL.test(urlStr);

      if (!isUserInitiated) {
        return originalFetch(input, init);
      }

      activeFetchCountRef.current += 1;
      if (modeRef.current !== 'nav') {
        startLoading('fetch');
      }

      try {
        return await originalFetch(input, init);
      } finally {
        activeFetchCountRef.current = Math.max(0, activeFetchCountRef.current - 1);
        if (activeFetchCountRef.current === 0 && modeRef.current === 'fetch') {
          stopLoading();
        }
      }
    };

    const handleManualStart = () => startLoading('nav');
    const handleManualStop = () => stopLoading();
    const handlePageShow = () => stopLoading();

    window.addEventListener('tesca:nav-start', handleManualStart);
    window.addEventListener('tesca:nav-stop', handleManualStop);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('popstate', handlePageShow);
    document.addEventListener('click', handleClick, { capture: true });
    document.addEventListener('submit', handleSubmit, { capture: true });

    return () => {
      document.removeEventListener('click', handleClick, { capture: true });
      document.removeEventListener('submit', handleSubmit, { capture: true });
      window.removeEventListener('tesca:nav-start', handleManualStart);
      window.removeEventListener('tesca:nav-stop', handleManualStop);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('popstate', handlePageShow);
      window.history.pushState = originalPushState;
      window.fetch = originalFetch;
      document.body?.removeAttribute('aria-busy');
      clearTimers();
    };
  }, [clearTimers, startLoading, stopLoading]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="assertive"
      aria-busy="true"
      aria-label="Loading..."
      className="fixed inset-0 z-[999998] flex items-center justify-center bg-slate-950/30 backdrop-blur-[2px] pointer-events-auto cursor-wait select-none touch-none"
    >
      <div className="w-14 h-14 rounded-full bg-white/95 border border-[#067779]/15 shadow-[0_12px_32px_rgba(15,23,42,0.22)] flex items-center justify-center">
        <span
          aria-hidden="true"
          className="w-7 h-7 rounded-full border-[3px] border-[#067779]/20 border-t-[#067779] animate-spin"
        />
      </div>
      <span className="sr-only">Processing, please wait...</span>
    </div>
  );
}
