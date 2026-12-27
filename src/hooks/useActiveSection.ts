import { useEffect, useState } from 'react';

/**
 * Throttled scroll-spy hook with cached section offsets and requestAnimationFrame
 * so scrolling performs zero forced synchronous layout reflows.
 */
export function useActiveSection(sectionIds: string[], defaultId = 'home') {
  const [activeId, setActiveId] = useState(defaultId);

  useEffect(() => {
    let offsets: { id: string; top: number }[] = [];
    let maxScroll = 0;
    let rafId = 0;

    const measure = () => {
      offsets = sectionIds
        .map((id) => {
          const el = document.getElementById(id);
          return el ? { id, top: el.offsetTop } : null;
        })
        .filter((x): x is { id: string; top: number } => x !== null);
      maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    };

    const update = () => {
      rafId = 0;
      const scrollMarker = window.scrollY + 180;
      let current = defaultId;

      for (const item of offsets) {
        if (scrollMarker >= item.top) current = item.id;
      }
      if (maxScroll > 0 && window.scrollY >= maxScroll - 48) {
        current = sectionIds[sectionIds.length - 1] ?? current;
      }

      setActiveId((prev) => (prev === current ? prev : current));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    measure();
    update();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    const settleTimer = window.setTimeout(measure, 600);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      window.clearTimeout(settleTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [sectionIds, defaultId]);

  return activeId;
}
