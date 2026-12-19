import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type { ChapterMarker } from './data/campaign';
import { HudNav } from './components/HudNav';
import { CinematicStage } from './components/CinematicStage';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

export function App() {
  const lenisRef = useRef<Lenis | null>(null);
  const masterTriggerRef = useRef<ScrollTrigger | null>(null);
  const [activeChapter, setActiveChapter] = useState<ChapterMarker['code']>('01');

  useEffect(() => {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.35,
    });
    lenisRef.current = lenis;
    lenis.scrollTo(0, { immediate: true });

    lenis.on('scroll', ScrollTrigger.update);

    const raf = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const handleRefresh = () => ScrollTrigger.refresh(true);
    let lastWidth = window.innerWidth;
    let resizeTimer = 0;

    const handleViewportResize = () => {
      const nextWidth = window.innerWidth;
      // Ignore mobile address-bar height-only resizes; refresh cleanly on width change
      if (nextWidth === lastWidth && nextWidth < 1024) return;
      lastWidth = nextWidth;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        ScrollTrigger.refresh(true);
      }, 180);
    };

    const handleOrientation = () => {
      lastWidth = window.innerWidth;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        ScrollTrigger.refresh(true);
      }, 220);
    };

    window.addEventListener('load', handleRefresh);
    window.addEventListener('resize', handleViewportResize);
    window.addEventListener('orientationchange', handleOrientation);
    if (document.fonts) {
      document.fonts.ready.then(handleRefresh);
    }

    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('load', handleRefresh);
      window.removeEventListener('resize', handleViewportResize);
      window.removeEventListener('orientationchange', handleOrientation);
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const handleProgress = useCallback(() => {
    // Reserved for external scroll telemetry if needed
  }, []);

  const handleScrollTriggerReady = useCallback((st: ScrollTrigger | null) => {
    masterTriggerRef.current = st;
  }, []);

  const handleSelectChapter = useCallback((chapter: ChapterMarker) => {
    const st = masterTriggerRef.current;
    if (!st) return;
    const targetY = st.start + (st.end - st.start) * chapter.scrollTarget;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 1.35 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  }, []);

  return (
    <>
      <HudNav
        activeChapter={activeChapter}
        onSelectChapter={handleSelectChapter}
      />
      <main>
        <CinematicStage
          onChapterChange={setActiveChapter}
          onProgress={handleProgress}
          onScrollTriggerReady={handleScrollTriggerReady}
          onSelectChapter={handleSelectChapter}
        />
      </main>
    </>
  );
}

export default App;
