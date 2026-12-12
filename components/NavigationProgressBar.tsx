'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';

const CLICKABLE_SELECTOR =
  'a, button, [role="button"], input[type="submit"], input[type="button"], summary, [data-clickable], [onclick]';

const IGNORED_BACKGROUND_URL =
  /(stats|presence|heartbeat|notifications|analytics|posthog|googletagmanager|google-analytics|gtag\/js|clarity\.ms|ingest)/i;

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
  const [showBadge, setShowBadge] = useState(false);
  const [badgeLabel, setBadgeLabel] = useState('Loading...');
  const [progress, setProgress] = useState(0);

  const modeRef = useRef<'idle' | 'pulse' | 'nav' | 'fetch'>('idle');
  const lastClickAtRef = useRef(0);
  const activeFetchCountRef = useRef(0);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialRouteRef = useRef(true);

  const clearTimers = useCallback(() => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (safetyTimeoutRef.current) {
      clearTimeout(safetyTimeoutRef.current);
      safetyTimeoutRef.current = null;
    }
  }, []);

  const stopLoading = useCallback(() => {
    clearTimers();
    if (modeRef.current === 'idle') return;
    modeRef.current = 'idle';
    setProgress(100);
    hideTimerRef.current = setTimeout(() => {
      setVisible(false);
      setShowBadge(false);
      setProgress(0);
    }, 240);
  }, [clearTimers]);

  const startLoading = useCallback(
    (mode: 'nav' | 'fetch' = 'nav', label = 'Loading...') => {
      clearTimers();
      modeRef.current = mode;
      setVisible(true);
      setShowBadge(true);
      setBadgeLabel(label);
      setProgress((prev) => (prev > 22 && prev < 90 ? prev : 28));

      progressTimerRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev < 65) return prev + 10;
          if (prev < 86) return prev + 3.5;
          if (prev < 94) return prev + 0.6;
          return prev;
        });
      }, 140);

      safetyTimeoutRef.current = setTimeout(() => {
        activeFetchCountRef.current = 0;
        stopLoading();
      }, 8000);
    },
    [clearTimers, stopLoading]
  );

  const pulseFeedback = useCallback(() => {
    if (modeRef.current === 'nav' || modeRef.current === 'fetch') return;
    clearTimers();
    modeRef.current = 'pulse';
    setVisible(true);
    setShowBadge(false);
    setProgress(45);

    hideTimerRef.current = setTimeout(() => {
      if (modeRef.current !== 'pulse') return;
      setProgress(100);
      hideTimerRef.current = setTimeout(() => {
        if (modeRef.current === 'pulse') {
          modeRef.current = 'idle';
          setVisible(false);
          setProgress(0);
        }
      }, 200);
    }, 110);
  }, [clearTimers]);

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
        startLoading('nav', 'Loading...');
      } else {
        pulseFeedback();
      }
    };

    const handleSubmit = () => {
      lastClickAtRef.current = Date.now();
      if (modeRef.current !== 'nav') {
        startLoading('fetch', 'Processing...');
      }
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
            startLoading('nav', 'Loading...');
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
        startLoading('fetch', 'Loading...');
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

    const handleManualStart = () => startLoading('nav', 'Loading...');
    const handleManualStop = () => stopLoading();
    const handlePageShow = () => stopLoading();

    window.addEventListener('tesca:nav-start', handleManualStart);
    window.addEventListener('tesca:nav-stop', handleManualStop);
    window.addEventListener('pageshow', handlePageShow);
    document.addEventListener('click', handleClick, { capture: true });
    document.addEventListener('submit', handleSubmit, { capture: true });

    return () => {
      document.removeEventListener('click', handleClick, { capture: true });
      document.removeEventListener('submit', handleSubmit, { capture: true });
      window.removeEventListener('tesca:nav-start', handleManualStart);
      window.removeEventListener('tesca:nav-stop', handleManualStop);
      window.removeEventListener('pageshow', handlePageShow);
      window.history.pushState = originalPushState;
      window.fetch = originalFetch;
      clearTimers();
    };
  }, [clearTimers, pulseFeedback, startLoading, stopLoading]);

  if (!visible) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[3.5px] z-[999999] pointer-events-none transition-all duration-200 ease-out overflow-hidden"
      >
        <div
          className="h-full bg-gradient-to-r from-[#067779] via-[#0d9488] to-[#F97823] shadow-[0_0_12px_#0d9488,0_0_5px_#067779] transition-all duration-200 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {showBadge && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 right-4 z-[999999] pointer-events-none transition-opacity duration-200"
        >
          <div className="bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-full shadow-[0_4px_20px_rgba(0,0,0,0.12)] border border-primary/20 flex items-center gap-2 text-xs font-bold text-primary">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
            <span>{badgeLabel}</span>
          </div>
        </div>
      )}
    </>
  );
}
