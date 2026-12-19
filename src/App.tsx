import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type { ChapterMarker } from './data/campaign';
import { HudNav } from './components/HudNav';
import { CinematicStage } from './components/CinematicStage';

gsap.registerPlugin(ScrollTrigger);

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
    window.addEventListener('load', handleRefresh);
    if (document.fonts) {
      document.fonts.ready.then(handleRefresh);
    }

    return () => {
      window.removeEventListener('load', handleRefresh);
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
