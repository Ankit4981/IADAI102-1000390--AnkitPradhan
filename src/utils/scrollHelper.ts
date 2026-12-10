export interface ScrollMetrics {
  scrollTop: number;
  maxScroll: number;
  viewportHeight: number;
  progressPct: number;
  isParentHost: boolean;
}

function getParentScrollContext(): {
  parentWin: Window;
  frameOffsetTop: number;
} | null {
  if (typeof window === 'undefined' || window.parent === window) return null;
  try {
    // Verify same-origin access to parent Streamlit viewport
    const doc = window.parent.document;
    const frameEl = window.frameElement as HTMLElement | null;
    if (!doc || !frameEl) return null;
    const frameRect = frameEl.getBoundingClientRect();
    const frameOffsetTop = frameRect.top + window.parent.scrollY;
    return { parentWin: window.parent, frameOffsetTop };
  } catch {
    return null;
  }
}

export function getScrollMetrics(): ScrollMetrics {
  if (typeof window === 'undefined') {
    return {
      scrollTop: 0,
      maxScroll: 0,
      viewportHeight: 800,
      progressPct: 0,
      isParentHost: false,
    };
  }

  const localMax = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );
  const parentCtx = localMax <= 8 ? getParentScrollContext() : null;

  if (parentCtx) {
    const { parentWin } = parentCtx;
    const parentDoc = parentWin.document.documentElement;
    const maxScroll = Math.max(0, parentDoc.scrollHeight - parentWin.innerHeight);
    const scrollTop = Math.max(0, parentWin.scrollY);
    return {
      scrollTop,
      maxScroll,
      viewportHeight: parentWin.innerHeight,
      progressPct: maxScroll > 0 ? Math.min(100, (scrollTop / maxScroll) * 100) : 0,
      isParentHost: true,
    };
  }

  const scrollTop = Math.max(0, window.scrollY);
  return {
    scrollTop,
    maxScroll: localMax,
    viewportHeight: window.innerHeight,
    progressPct: localMax > 0 ? Math.min(100, (scrollTop / localMax) * 100) : 0,
    isParentHost: false,
  };
}

export function getElementViewportRect(el: HTMLElement): {
  top: number;
  bottom: number;
  viewportHeight: number;
} {
  const rect = el.getBoundingClientRect();
  const localMax = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );
  const parentCtx = localMax <= 8 ? getParentScrollContext() : null;

  if (parentCtx) {
    const { parentWin, frameOffsetTop } = parentCtx;
    const elDocTop = frameOffsetTop + rect.top;
    const viewportTop = elDocTop - parentWin.scrollY;
    return {
      top: viewportTop,
      bottom: viewportTop + rect.height,
      viewportHeight: parentWin.innerHeight,
    };
  }

  return {
    top: rect.top,
    bottom: rect.bottom,
    viewportHeight: window.innerHeight,
  };
}

export function smoothScrollToTop() {
  const parentCtx = getParentScrollContext();
  if (
    parentCtx &&
    document.documentElement.scrollHeight - window.innerHeight <= 8
  ) {
    parentCtx.parentWin.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function smoothScrollToProgress(ratio: number) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const metrics = getScrollMetrics();
  const targetY = Math.round(metrics.maxScroll * clamped);
  if (metrics.isParentHost) {
    const parentCtx = getParentScrollContext();
    parentCtx?.parentWin.scrollTo({ top: targetY, behavior: 'smooth' });
    return;
  }
  window.scrollTo({ top: targetY, behavior: 'smooth' });
}

export function smoothScrollToElement(el: HTMLElement, headerOffset = 92) {
  const localMax = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );
  const parentCtx = localMax <= 8 ? getParentScrollContext() : null;
  const rect = el.getBoundingClientRect();

  if (parentCtx) {
    const targetTop = Math.max(
      0,
      parentCtx.frameOffsetTop + rect.top - headerOffset
    );
    parentCtx.parentWin.scrollTo({ top: targetTop, behavior: 'smooth' });
    return;
  }

  const targetTop = Math.max(0, window.scrollY + rect.top - headerOffset);
  window.scrollTo({ top: targetTop, behavior: 'smooth' });
}

export function subscribeScroll(handler: () => void): () => void {
  window.addEventListener('scroll', handler, { passive: true });
  window.addEventListener('resize', handler, { passive: true });

  const parentCtx = getParentScrollContext();
  if (parentCtx) {
    parentCtx.parentWin.addEventListener('scroll', handler, { passive: true });
    parentCtx.parentWin.addEventListener('resize', handler, { passive: true });
  }

  return () => {
    window.removeEventListener('scroll', handler);
    window.removeEventListener('resize', handler);
    if (parentCtx) {
      parentCtx.parentWin.removeEventListener('scroll', handler);
      parentCtx.parentWin.removeEventListener('resize', handler);
    }
  };
}
