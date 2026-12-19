import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BRAND,
  CHAPTERS,
  SCENE_COPY,
  SCENE_MEDIA,
  type ChapterMarker,
} from '../data/campaign';
import { ROBOT_ARM_PATH, ROBOT_ARM_VIEWBOX } from '../data/robotArmVector';

gsap.registerPlugin(ScrollTrigger);

/** Final zoom factor of the Scene 05 -> 06 'I' portal (DRIVE wordmark + clip-path). */
const I_PORTAL_MAX_ZOOM = 45;

interface CinematicStageProps {
  onChapterChange: (code: ChapterMarker['code']) => void;
  onProgress: (progress: number) => void;
  onScrollTriggerReady: (st: ScrollTrigger | null) => void;
  onSelectChapter: (chapter: ChapterMarker) => void;
}

export function CinematicStage({
  onChapterChange,
  onProgress,
  onScrollTriggerReady,
  onSelectChapter,
}: CinematicStageProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  // Viewport size for exact 1:1 SVG <mask> & endplate quad mapping
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  // Scene 01 — Hero (opacity: 1 throughout knockout transition, 100% grain-free)
  const heroSceneRef = useRef<HTMLElement | null>(null);
  const heroMediaRef = useRef<HTMLImageElement | null>(null);
  const heroCueRef = useRef<HTMLDivElement | null>(null);

  // Hard-Edge SVG SOLEN Knockout Mask Layer + Synced Solid White Initial Text
  const maskLayerRef = useRef<SVGSVGElement | null>(null);
  const maskGroupRef = useRef<SVGGElement | null>(null);
  const solidTextGroupRef = useRef<SVGGElement | null>(null);
  const maskProbeTextRef = useRef<SVGTextElement | null>(null);

  // Scene 02 — Procedural CSS Amber Studio Backdrop + Shadowless Inline Vector <svg>
  const robotSceneRef = useRef<HTMLElement | null>(null);
  const robotBackdropRef = useRef<HTMLDivElement | null>(null);
  const robotSvgRef = useRef<SVGSVGElement | null>(null);
  const robotTitleRef = useRef<HTMLDivElement | null>(null);
  const robotCardRef = useRef<HTMLElement | null>(null);

  // Pure Black Plunge Bridge (Scene 02 -> Scene 03)
  const blackout02Ref = useRef<HTMLDivElement | null>(null);

  // Scene 03 — Pure Velocity, Floating Editorial Title & Glass Card
  const velocitySceneRef = useRef<HTMLElement | null>(null);
  const velocityMediaRef = useRef<HTMLImageElement | null>(null);
  const velocityTitleRef = useRef<HTMLDivElement | null>(null);
  const velocityCardRef = useRef<HTMLElement | null>(null);

  // Scene 04 — Hand & Watch (74-Frame HiDPI Canvas Sequence Scrubber)
  const handSceneRef = useRef<HTMLElement | null>(null);
  const handExitStageRef = useRef<HTMLDivElement | null>(null);
  const handCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const handFramesRef = useRef<HTMLImageElement[]>([]);
  const handLastDrawnRef = useRef<number>(-1);
  const handTitleRef = useRef<HTMLDivElement | null>(null);
  const handCardRef = useRef<HTMLElement | null>(null);

  // Unified Scene 05 — Single Rigid .finale-unit (Driver + DRIVE) + 4 Corner Cards
  const finalSceneRef = useRef<HTMLElement | null>(null);
  const finaleUnitRef = useRef<HTMLDivElement | null>(null);
  const driverImageRef = useRef<HTMLImageElement | null>(null);
  const driveWordmarkRef = useRef<HTMLDivElement | null>(null);
  const driveLeftRef = useRef<HTMLSpanElement | null>(null);
  const driveIRef = useRef<HTMLSpanElement | null>(null);
  const driveRightRef = useRef<HTMLSpanElement | null>(null);
  const driverCardsRef = useRef<(HTMLElement | null)[]>([]);

  // Scene 06 — Pinned Final Side-Car Footer (z-index: 60, I-Portal Zoom-Through)
  const footerShowcaseRef = useRef<HTMLElement | null>(null);
  const footerWordmarkRef = useRef<HTMLDivElement | null>(null);
  const footerBarRef = useRef<HTMLDivElement | null>(null);

  // Whisper-Subtle Shadow Veil (non-mask handoffs only)
  const shadowVeilRef = useRef<HTMLDivElement | null>(null);

  const activeChapterRef = useRef<ChapterMarker['code']>('01');

  useEffect(() => {
    let timerId = 0;
    let lastW = window.innerWidth;
    let lastH = window.innerHeight;

    const updateViewport = (force = false) => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      // Ignore small height-only mobile address-bar changes so ScrollTrigger never jumps
      if (!force && nextW === lastW && nextW < 1024 && Math.abs(nextH - lastH) < 160) {
        return;
      }
      lastW = nextW;
      lastH = nextH;
      setViewport({ w: nextW, h: nextH });
    };

    const handleResize = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => updateViewport(false), 160);
    };

    const handleOrientation = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => updateViewport(true), 200);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientation);

    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientation);
    };
  }, []);

  // Preload all 74 full-HD WebP frames for Scene 04 (Hand & Watch) once on mount
  useEffect(() => {
    const count = SCENE_MEDIA.hand.frameCount;
    const prefix = SCENE_MEDIA.hand.sequencePrefix;
    const imgs: HTMLImageElement[] = new Array(count);

    const drawFrameImmediate = (img: HTMLImageElement) => {
      const canvas = handCanvasRef.current;
      if (!canvas || !img.complete || img.naturalWidth === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(window.innerWidth * dpr));
      const ch = Math.max(1, Math.round(window.innerHeight * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const canvasRatio = cw / ch;
      let drawW = cw;
      let drawH = ch;
      let dx = 0;
      let dy = 0;
      if (canvasRatio > imgRatio) {
        drawH = cw / imgRatio;
        dy = (ch - drawH) * 0.5;
      } else {
        drawW = ch * imgRatio;
        dx = (cw - drawW) * 0.5;
      }
      ctx.drawImage(img, dx, dy, drawW, drawH);
    };

    for (let i = 0; i < count; i++) {
      const img = new Image();
      img.decoding = 'async';
      img.src = `${prefix}${String(i + 1).padStart(4, '0')}.webp`;
      if (i === 0) {
        img.onload = () => {
          if (handLastDrawnRef.current <= 0) {
            drawFrameImmediate(img);
            handLastDrawnRef.current = 0;
          }
        };
      }
      imgs[i] = img;
    }
    handFramesRef.current = imgs;
  }, []);

  const vw = Math.max(viewport.w, 320);
  const vh = Math.max(viewport.h, 320);
  const isMobileVp = vw < 768;
  // Syne 800 "SOLEN" is ~5.2em wide -> 0.165vw spans ~86vw cleanly on portrait mobile
  const maskFontSize = isMobileVp
    ? Math.min(Math.max(vw * 0.165, 48), 116)
    : Math.min(Math.max(vw * 0.145, 58), 264);
  const maskTextY = isMobileVp ? vh * 0.34 : vh * 0.36;
  const portalWidthRatio = isMobileVp ? 0.68 : 0.38;
  const portalLeftRatio = (1 - portalWidthRatio) * 0.5;

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    // Anchor svgOrigin inside the solid vertical stem of 'L' (char index 2 in "SOLEN")
    // so scaling Syne 800 1 -> 35+ expands solid white cleanly past all 4 edges.
    let originX = vw * 0.48;
    let originY = maskTextY;
    let targetMaskScale = 35;
    let svgOriginStr = `${originX.toFixed(2)} ${originY.toFixed(2)}`;

    const measureSolenOrigin = () => {
      const probeEl = maskProbeTextRef.current;
      if (!probeEl) return;
      try {
        const lBox = probeEl.getExtentOfChar(2);
        if (lBox && lBox.width > 0 && lBox.height > 0) {
          originX = lBox.x + lBox.width * 0.15;
          originY = lBox.y + lBox.height * 0.5;
          const stemHalfW = Math.max(lBox.width * 0.115, 4);
          const stemHalfH = Math.max(lBox.height * 0.34, 8);
          const maxDistX = Math.max(originX, vw - originX);
          const maxDistY = Math.max(originY, vh - originY);
          const neededX = (maxDistX * 1.2) / stemHalfW;
          const neededY = (maxDistY * 1.2) / stemHalfH;
          targetMaskScale = Math.max(35, Math.ceil(Math.max(neededX, neededY)));
          svgOriginStr = `${originX.toFixed(2)} ${originY.toFixed(2)}`;
        }
      } catch {
        // Keep safe fallback origin
      }
    };
    measureSolenOrigin();

    // Exact viewport-percentage projection of the rear wing endplate in kinetic-speed.png (1920x1080)
    // Matches CSS object-position: 50% 50% on mobile (<768px) and 58% 29% on desktop/tablet
    const imgAspect = 1920 / 1080;
    const vpAspect = vw / vh;
    const drawW = vpAspect > imgAspect ? vw : vh * imgAspect;
    const drawH = vpAspect > imgAspect ? vw / imgAspect : vh;
    const posXFrac = vw < 768 ? 0.5 : 0.58;
    const posYFrac = vw < 768 ? 0.5 : 0.29;
    const offsetX = (vw - drawW) * posXFrac;
    const offsetY = (vh - drawH) * posYFrac;

    const mapToViewportPct = (nx: number, ny: number): [number, number] => [
      ((offsetX + nx * drawW) / vw) * 100,
      ((offsetY + ny * drawH) / vh) * 100,
    ];

    const endplateBaseCorners: [number, number][] = [
      mapToViewportPct(0.5065, 0.2345),
      mapToViewportPct(0.6435, 0.1965),
      mapToViewportPct(0.6485, 0.3585),
      mapToViewportPct(0.5105, 0.3805),
    ];
    const [endplateCenterX, endplateCenterY] = mapToViewportPct(0.578, 0.292);
    const fullScreenCorners: [number, number][] = [
      [0, 0],
      [100, 0],
      [100, 100],
      [0, 100],
    ];

    const buildPortalPolygon = (zoom: number, expand: number): string => {
      const pts = endplateBaseCorners.map(([bx, by], i) => {
        const zx = endplateCenterX + (bx - endplateCenterX) * zoom;
        const zy = endplateCenterY + (by - endplateCenterY) * zoom;
        const [fx, fy] = fullScreenCorners[i];
        const px = zx + (fx - zx) * expand;
        const py = zy + (fy - zy) * expand;
        return `${px.toFixed(2)}% ${py.toFixed(2)}%`;
      });
      return `polygon(${pts.join(', ')})`;
    };

    const portalProxy = { zoom: 1, expand: 0 };
    const syncWingPortal = () => {
      if (handSceneRef.current) {
        handSceneRef.current.style.clipPath = buildPortalPolygon(
          portalProxy.zoom,
          portalProxy.expand
        );
      }
    };

    // HiDPI cover renderer for Scene 04's 74-frame WebP watch/hand sequence
    const handFrameProxy = { frame: 0 };
    const drawHandFrame = (force = false) => {
      const canvas = handCanvasRef.current;
      const frames = handFramesRef.current;
      if (!canvas || frames.length === 0) return;

      const idx = Math.min(
        frames.length - 1,
        Math.max(0, Math.round(handFrameProxy.frame))
      );

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(vw * dpr));
      const targetH = Math.max(1, Math.round(vh * dpr));
      const resized = canvas.width !== targetW || canvas.height !== targetH;
      if (resized) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      if (!force && !resized && idx === handLastDrawnRef.current) return;

      let img = frames[idx];
      if (!img || !img.complete || img.naturalWidth === 0) {
        for (let offset = 1; offset < frames.length; offset++) {
          const prev = frames[idx - offset];
          if (prev && prev.complete && prev.naturalWidth > 0) {
            img = prev;
            break;
          }
          const next = frames[idx + offset];
          if (next && next.complete && next.naturalWidth > 0) {
            img = next;
            break;
          }
        }
      }
      if (!img || !img.complete || img.naturalWidth === 0) return;

      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) return;
      ctx2d.imageSmoothingEnabled = true;
      ctx2d.imageSmoothingQuality = 'high';

      const imgRatio = img.naturalWidth / img.naturalHeight;
      const canvasRatio = targetW / targetH;
      let dW = targetW;
      let dH = targetH;
      let dx = 0;
      let dy = 0;
      if (canvasRatio > imgRatio) {
        dH = targetW / imgRatio;
        dy = (targetH - dH) * 0.5;
      } else {
        dW = targetH * imgRatio;
        dx = (targetW - dW) * 0.5;
      }
      ctx2d.drawImage(img, dx, dy, dW, dH);
      handLastDrawnRef.current = idx;
    };

    drawHandFrame(true);

    // Direct SVG viewBox camera zoom toward the mechanical gripper jaws.
    // Breakpoint-tuned via gsap.matchMedia() (7.5x on portrait mobile, 10.5x on desktop).
    let robotMaxZoom = vw < 768 ? 7.5 : 10.5;
    let portalMaxScale = vw < 768 ? 1.38 : 1.6;
    const robotZoomProxy = { zoom: 1 };
    const syncRobotViewBox = () => {
      const svgEl = robotSvgRef.current;
      if (!svgEl) return;
      const z = Math.max(1, robotZoomProxy.zoom);
      const fullW = ROBOT_ARM_VIEWBOX.width;
      const fullH = ROBOT_ARM_VIEWBOX.height;
      const halfW = fullW * 0.5;
      const halfH = fullH * 0.5;

      const panT = (1 - 1 / z) / (1 - 1 / robotMaxZoom);
      const cx = halfW + (ROBOT_ARM_VIEWBOX.gripperX - halfW) * panT;
      const cy = halfH + (ROBOT_ARM_VIEWBOX.gripperY - halfH) * panT;

      const vbW = fullW / z;
      const vbH = fullH / z;
      const vbX = cx - vbW * 0.5;
      const vbY = cy - vbH * 0.5;

      svgEl.setAttribute(
        'viewBox',
        `${vbX.toFixed(2)} ${vbY.toFixed(2)} ${vbW.toFixed(2)} ${vbH.toFixed(2)}`
      );
    };
    syncRobotViewBox();

    // Measure exact pixel box & geometric center of the solid CSS block `.letter-i`
    let iCenterX = vw * 0.5;
    let iCenterY = vh * 0.55;
    let iInkW = Math.max(vw * 0.032, 24);
    let iInkH = Math.max(vw * 0.105, 64);
    let driveOriginStr = '50% 50%';

    const measureDriveLetterI = () => {
      if (
        !finaleUnitRef.current ||
        !driveWordmarkRef.current ||
        !driveIRef.current
      ) {
        return;
      }

      // Match `.letter-i` height precisely to Syne 800's actual rendered cap-height
      // (baseline to cap-top of 'R') so the I portal NEVER extends above or below DRIVE.
      const computedStyle = window.getComputedStyle(driveWordmarkRef.current);
      const fontSizePx = parseFloat(computedStyle.fontSize) || 160;
      const probeCanvas = document.createElement('canvas');
      const probeCtx = probeCanvas.getContext('2d');
      if (probeCtx) {
        probeCtx.font = `800 ${fontSizePx}px "Syne", sans-serif`;
        const metrics = probeCtx.measureText('R');
        if (metrics.actualBoundingBoxAscent > 10) {
          const capH = metrics.actualBoundingBoxAscent;
          const stemW = Math.max(capH * 0.3, 12);
          driveIRef.current.style.height = `${capH.toFixed(2)}px`;
          driveIRef.current.style.width = `${stemW.toFixed(2)}px`;
        }
      }

      const prevUnitScale =
        Number(gsap.getProperty(finaleUnitRef.current, 'scale')) || 1;
      const prevWordScale =
        Number(gsap.getProperty(driveWordmarkRef.current, 'scale')) || 1;

      gsap.set([finaleUnitRef.current, driveWordmarkRef.current], {
        scale: 1,
        x: 0,
        y: 0,
      });

      const wrapRect = wrapper.getBoundingClientRect();
      const wordRect = driveWordmarkRef.current.getBoundingClientRect();
      const iRect = driveIRef.current.getBoundingClientRect();

      if (iRect.width > 0 && iRect.height > 0) {
        // Lock strictly to the exact rendered bounding box of the letter 'I'
        iInkW = iRect.width;
        iInkH = iRect.height;
        iCenterX = iRect.left - wrapRect.left + iRect.width * 0.5;
        iCenterY = iRect.top - wrapRect.top + iRect.height * 0.5;

        const originLocalX = iCenterX - (wordRect.left - wrapRect.left);
        const originLocalY = iCenterY - (wordRect.top - wrapRect.top);
        driveOriginStr = `${originLocalX.toFixed(2)}px ${originLocalY.toFixed(2)}px`;
        gsap.set(driveWordmarkRef.current, { transformOrigin: driveOriginStr });
      }

      gsap.set(finaleUnitRef.current, { scale: prevUnitScale });
      gsap.set(driveWordmarkRef.current, { scale: prevWordScale });
    };

    measureDriveLetterI();

    const iPortalProxy = { zoom: 1 };
    const syncDriveIPortal = () => {
      const z = Math.max(1, iPortalProxy.zoom);
      const footerEl = footerShowcaseRef.current;
      if (!footerEl) return;

      // Fully open (full-bleed 100vw x 100dvh) once the zoom completes — the
      // narrow 'I' alone never reaches the viewport edges horizontally, which
      // previously left black vertical side bars.
      const t = Math.min(1, (z - 1) / (I_PORTAL_MAX_ZOOM - 1));
      if (t >= 0.999) {
        footerEl.style.clipPath = 'none';
        return;
      }
      // Ease the insets to 0 (negligible near t=0, so the 'I' box stays exact).
      const open = 1 - t * t * t;
      const halfW = iInkW * 0.5 * z;
      const halfH = iInkH * 0.5 * z;
      const topPx = Math.max(0, iCenterY - halfH) * open;
      const bottomPx = Math.max(0, vh - (iCenterY + halfH)) * open;
      const leftPx = Math.max(0, iCenterX - halfW) * open;
      const rightPx = Math.max(0, vw - (iCenterX + halfW)) * open;

      // Keep clipPath strictly on the Final Side-Car Footer layer (z-index: 60),
      // locked to the exact 'I' bounding box at z = 1 and expanding symmetrically with DRIVE.
      footerEl.style.clipPath = `inset(${topPx.toFixed(2)}px ${rightPx.toFixed(
        2
      )}px ${bottomPx.toFixed(2)}px ${leftPx.toFixed(2)}px)`;
    };

    const mm = gsap.matchMedia(wrapper);
    mm.add(
      {
        isMobile: '(max-width: 767px)',
        isTablet: '(min-width: 768px) and (max-width: 1023px)',
        isDesktop: '(min-width: 1024px)',
      },
      (matchCtx) => {
        const { isMobile } = matchCtx.conditions ?? { isMobile: false };
        robotMaxZoom = isMobile ? 7.5 : 10.5;
        portalMaxScale = isMobile ? 1.38 : 1.6;
        syncRobotViewBox();

      // Scene 01 & Hard-Edge SVG Mask: BOTH stay at opacity: 1 (100% grain-free Hero)
      gsap.set(heroSceneRef.current, { visibility: 'visible', opacity: 1 });
      gsap.set(heroMediaRef.current, {
        scale: 1.02,
        opacity: 1,
        transformOrigin: '50% 62%',
        force3D: true,
      });
      gsap.set(heroCueRef.current, { autoAlpha: 1, y: 0, force3D: true });

      gsap.set(maskLayerRef.current, { visibility: 'visible', opacity: 1 });
      gsap.set([maskGroupRef.current, solidTextGroupRef.current], {
        scale: 1,
        svgOrigin: svgOriginStr,
        force3D: true,
      });
      gsap.set(solidTextGroupRef.current, { opacity: 1 });

      // Scene 02 — Procedural CSS Amber Studio Backdrop + Shadowless Inline Vector <svg>
      // Strictly autoAlpha: 0 (opacity: 0, visibility: hidden) at scrollY === 0 so .chassis-grain never leaks onto Hero
      gsap.set(robotSceneRef.current, { autoAlpha: 0 });
      gsap.set(robotBackdropRef.current, {
        scale: 1,
        transformOrigin: '42% 50%',
        force3D: true,
      });
      gsap.set(robotTitleRef.current, { autoAlpha: 0, y: 20, force3D: true });
      gsap.set(robotCardRef.current, { autoAlpha: 0, y: 20, force3D: true });

      gsap.set(blackout02Ref.current, { autoAlpha: 0 });

      // Scene 03 — Pure Velocity (Explicitly isolated at scale: 1, x: 0, y: 0, opacity: 1)
      gsap.set(velocitySceneRef.current, {
        autoAlpha: 0,
        scale: 0.96,
        transformOrigin: '50% 50%',
        force3D: true,
      });
      gsap.set(velocityMediaRef.current, {
        scale: 1,
        x: 0,
        y: 0,
        opacity: 1,
        transformOrigin: `${endplateCenterX.toFixed(2)}% ${endplateCenterY.toFixed(2)}%`,
        force3D: true,
      });
      gsap.set(velocityTitleRef.current, { autoAlpha: 0, y: 20, force3D: true });
      gsap.set(velocityCardRef.current, { autoAlpha: 0, y: 20, force3D: true });

      // Scene 04 — Hand & Watch (Pixel-Locked Wing Endplate Portal)
      gsap.set(handSceneRef.current, {
        autoAlpha: 0,
        clipPath: buildPortalPolygon(1, 0),
      });
      gsap.set(handExitStageRef.current, {
        scale: 1,
        transformOrigin: '68% 76%',
        force3D: true,
      });
      gsap.set(handCanvasRef.current, {
        scale: 1.15,
        x: 0,
        y: 0,
        opacity: 1,
        transformOrigin: '50% 50%',
        force3D: true,
      });
      gsap.set(handTitleRef.current, { autoAlpha: 0, y: 20, force3D: true });
      gsap.set(handCardRef.current, { autoAlpha: 0, y: 20, force3D: true });

      // Scene 05 — Unified Driver + Metallic DRIVE (.finale-unit)
      gsap.set(finalSceneRef.current, {
        autoAlpha: 0,
        '--r-solid': '0%',
        '--r-soft': '0%',
      });
      gsap.set(finaleUnitRef.current, {
        scale: 1.08,
        transformOrigin: '54% 40%',
        force3D: true,
      });
      gsap.set(driverImageRef.current, { opacity: 1 });
      gsap.set(driveWordmarkRef.current, {
        scale: 1,
        transformOrigin: driveOriginStr,
      });
      gsap.set([driveLeftRef.current, driveIRef.current, driveRightRef.current], {
        opacity: 1,
      });
      gsap.set(driverCardsRef.current.filter(Boolean), {
        autoAlpha: 0,
        y: isMobile ? 24 : 16,
        force3D: true,
      });

      // Scene 06 — Pinned Final Side-Car Footer (z-index: 60, hidden until I-portal zoom begins)
      gsap.set(footerShowcaseRef.current, { autoAlpha: 0 });
      syncDriveIPortal();
      gsap.set(footerWordmarkRef.current, {
        yPercent: 65,
        opacity: 0,
        force3D: true,
      });
      gsap.set(footerBarRef.current, {
        autoAlpha: 0,
        y: 12,
        force3D: true,
      });

      gsap.set(shadowVeilRef.current, { opacity: 0, force3D: true });

      // Single pinned master timeline — 100 normalized units across 760vh scroll
      // Uses `scrub: true` (zero double-smoothing lag on top of Lenis!)
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        onUpdate: () => {
          const t = tl.progress() * 100;
          // Deterministically clamp custom SVG viewBox, canvas frames, and portal clipPaths
          // on BOTH sides of their active windows so instant jumps or reverse scrolling
          // never flash or leave stale zoomed/clipped state.
          if (t <= 15.1 && robotZoomProxy.zoom !== 1) {
            robotZoomProxy.zoom = 1;
            syncRobotViewBox();
          } else if (t >= 31 && robotZoomProxy.zoom !== robotMaxZoom) {
            robotZoomProxy.zoom = robotMaxZoom;
            syncRobotViewBox();
          }

          if (t <= 41.8 && (portalProxy.zoom !== 1 || portalProxy.expand !== 0)) {
            portalProxy.zoom = 1;
            portalProxy.expand = 0;
            syncWingPortal();
          } else if (t >= 51.8 && (portalProxy.zoom !== 2.8 || portalProxy.expand !== 1)) {
            portalProxy.zoom = 2.8;
            portalProxy.expand = 1;
            syncWingPortal();
          }

          if (t <= 43.5 && handFrameProxy.frame !== 0) {
            handFrameProxy.frame = 0;
            drawHandFrame(false);
          } else if (
            t >= 61.5 &&
            handFrameProxy.frame !== SCENE_MEDIA.hand.frameCount - 1
          ) {
            handFrameProxy.frame = SCENE_MEDIA.hand.frameCount - 1;
            drawHandFrame(false);
          }

          if (t <= 79 && iPortalProxy.zoom !== 1) {
            iPortalProxy.zoom = 1;
            syncDriveIPortal();
          } else if (t >= 89.5 && iPortalProxy.zoom !== 45) {
            iPortalProxy.zoom = 45;
            syncDriveIPortal();
          }
        },
        scrollTrigger: {
          trigger: wrapper,
          start: 'top top',
          end: '+=760%',
          pin: true,
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            onProgress(p);

            let nextChapter: ChapterMarker['code'] = '01';
            for (let i = CHAPTERS.length - 1; i >= 0; i--) {
              if (p >= CHAPTERS[i].activateAt) {
                nextChapter = CHAPTERS[i].code;
                break;
              }
            }
            if (nextChapter !== activeChapterRef.current) {
              activeChapterRef.current = nextChapter;
              onChapterChange(nextChapter);
            }
          },
        },
      });

      onScrollTriggerReady(tl.scrollTrigger ?? null);

      /* ======================================================================
         SCENE 01 -> SCENE 02 — Solid White SOLEN -> Robotic Arm Mask -> Zoom (0 .. 15)
         ====================================================================== */
      tl.fromTo(
        heroCueRef.current,
        { autoAlpha: 1, y: 0 },
        { autoAlpha: 0, y: 10, duration: 2.2, ease: 'power2.out', immediateRender: false },
        0
      )
        .fromTo(
          heroMediaRef.current,
          { scale: 1.02 },
          { scale: 1.16, duration: 15, ease: 'power1.in', immediateRender: false },
          0
        )
        .fromTo(
          solidTextGroupRef.current,
          { opacity: 1 },
          { opacity: 0, duration: 4.4, ease: 'power2.inOut', immediateRender: false },
          0.3
        )
        .fromTo(
          [maskGroupRef.current, solidTextGroupRef.current],
          { scale: 1, svgOrigin: () => svgOriginStr },
          {
            scale: () => targetMaskScale,
            svgOrigin: () => svgOriginStr,
            duration: 12,
            ease: 'power2.in',
            immediateRender: false,
          },
          3
        )
        .set(robotSceneRef.current, { autoAlpha: 1 }, 15)
        .set([heroSceneRef.current, maskLayerRef.current], { visibility: 'hidden' }, 15.05);

      /* ======================================================================
         SCENE 02 — Zero Tolerance: Vector SVG viewBox Zoom Into Gripper +
         Parallax Depth on CSS Amber Portal + Scoped 35mm Grain (15 .. 31)
         ====================================================================== */
      tl.fromTo(
        robotTitleRef.current,
        { autoAlpha: 0, y: 20 },
        { autoAlpha: 1, y: 0, duration: 2.2, ease: 'power2.out', immediateRender: false },
        15.5
      )
        .fromTo(
          robotCardRef.current,
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, duration: 2.2, ease: 'power2.out', immediateRender: false },
          15.8
        )
        .fromTo(
          robotZoomProxy,
          { zoom: 1 },
          {
            zoom: 1.08,
            duration: 5.8,
            ease: 'none',
            immediateRender: false,
            onUpdate: syncRobotViewBox,
          },
          15.1
        )
        .fromTo(
          robotBackdropRef.current,
          { scale: 1 },
          { scale: 1.03, duration: 5.8, ease: 'none', immediateRender: false },
          15.1
        )
        .fromTo(
          [robotTitleRef.current, robotCardRef.current],
          { autoAlpha: 1, y: 0 },
          { autoAlpha: 0, y: -8, duration: 1.8, ease: 'power2.in', immediateRender: false },
          20.6
        )
        .fromTo(
          robotZoomProxy,
          { zoom: 1.08 },
          {
            zoom: () => robotMaxZoom,
            duration: 9.8,
            ease: 'power3.in',
            immediateRender: false,
            onUpdate: syncRobotViewBox,
          },
          21.2
        )
        .fromTo(
          robotBackdropRef.current,
          { scale: 1.03 },
          { scale: () => portalMaxScale, duration: 9.8, ease: 'power2.in', immediateRender: false },
          21.2
        )
        .fromTo(
          blackout02Ref.current,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 2, ease: 'power2.in', immediateRender: false },
          29
        )
        .set(robotSceneRef.current, { autoAlpha: 0 }, 31);

      /* ======================================================================
         SCENE 03 — Pure Velocity -> Pixel-Locked Wing Endplate Portal (31 .. 52)
         ====================================================================== */
      tl.fromTo(
        velocitySceneRef.current,
        { autoAlpha: 0, scale: 0.96 },
        { autoAlpha: 1, scale: 1, duration: 2.6, ease: 'power2.out', immediateRender: false },
        31
      )
        .fromTo(
          blackout02Ref.current,
          { autoAlpha: 1 },
          { autoAlpha: 0, duration: 2.6, ease: 'power2.out', immediateRender: false },
          31.2
        )
        .fromTo(
          velocityTitleRef.current,
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, duration: 2.2, ease: 'power2.out', immediateRender: false },
          32.2
        )
        .fromTo(
          velocityCardRef.current,
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, duration: 2.2, ease: 'power2.out', immediateRender: false },
          32.5
        )
        .fromTo(
          [velocityTitleRef.current, velocityCardRef.current],
          { autoAlpha: 1, y: 0 },
          { autoAlpha: 0, y: -8, duration: 1.8, ease: 'power2.in', immediateRender: false },
          39
        )
        .fromTo(
          handSceneRef.current,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 1.6, ease: 'power2.out', immediateRender: false },
          40.4
        )
        .fromTo(
          velocityMediaRef.current,
          { scale: 1, x: 0, y: 0, opacity: 1 },
          {
            scale: 2.8,
            x: 0,
            y: 0,
            opacity: 1,
            duration: 10,
            ease: 'power2.inOut',
            immediateRender: false,
          },
          41.8
        )
        .fromTo(
          portalProxy,
          { zoom: 1 },
          {
            zoom: 2.8,
            duration: 10,
            ease: 'power2.inOut',
            immediateRender: false,
            onUpdate: syncWingPortal,
          },
          41.8
        )
        .fromTo(
          portalProxy,
          { expand: 0 },
          {
            expand: 1,
            duration: 7.8,
            ease: 'power2.inOut',
            immediateRender: false,
            onUpdate: syncWingPortal,
          },
          44
        )
        .fromTo(
          handCanvasRef.current,
          { scale: 1.15 },
          { scale: 1, duration: 10, ease: 'power2.out', immediateRender: false },
          41.8
        )
        .fromTo(
          handFrameProxy,
          { frame: 0 },
          {
            frame: SCENE_MEDIA.hand.frameCount - 1,
            duration: 18,
            ease: 'none',
            immediateRender: false,
            onUpdate: () => drawHandFrame(false),
          },
          43.5
        )
        .set(velocitySceneRef.current, { autoAlpha: 0 }, 52);

      /* ======================================================================
         SCENE 04 — Tactile Craft -> Driver + DRIVE (Wrist Shadow Pocket 68% 76%)
         ====================================================================== */
      tl.fromTo(
        handTitleRef.current,
        { autoAlpha: 0, y: 20 },
        { autoAlpha: 1, y: 0, duration: 2.4, ease: 'power2.out', immediateRender: false },
        52.4
      )
        .fromTo(
          handCardRef.current,
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, duration: 2.4, ease: 'power2.out', immediateRender: false },
          52.7
        )
        .fromTo(
          [handTitleRef.current, handCardRef.current],
          { autoAlpha: 1, y: 0 },
          { autoAlpha: 0, y: -8, duration: 1.8, ease: 'power2.in', immediateRender: false },
          58.2
        )
        .fromTo(
          handExitStageRef.current,
          { scale: 1 },
          { scale: 1.35, duration: 12.5, ease: 'power2.inOut', immediateRender: false },
          60
        )
        .set(finalSceneRef.current, { autoAlpha: 1 }, 60)
        .fromTo(
          finalSceneRef.current,
          { '--r-solid': '0%', '--r-soft': '0%' },
          {
            '--r-solid': '130%',
            '--r-soft': '160%',
            duration: 11.5,
            ease: 'power2.inOut',
            immediateRender: false,
          },
          60
        )
        .fromTo(
          finaleUnitRef.current,
          { scale: 1.08 },
          { scale: 1, duration: 11.5, ease: 'power2.out', immediateRender: false },
          60
        )
        .set(handSceneRef.current, { visibility: 'hidden' }, 71.6);

      const driverCards = driverCardsRef.current.filter(Boolean);
      if (isMobile) {
        /* MOBILE (< 768px) — One-by-one scroll-scrubbed card deck in the single
           slot under DRIVE. Each card: enter (y 24 -> 0), hold, exit (0 -> -24);
           the next card enters exactly as the previous finishes exiting, so
           forward AND reverse scrubbing step 1 -> 4 / 4 -> 1 with zero overlap.
           Card 4 is fully gone by 78.6, before the I-portal begins at 79. */
        const DECK_START = 69;
        const STEP = 2.35;
        const IN_DUR = 0.8;
        const HOLD = 0.95;
        const OUT_DUR = 0.6;
        driverCards.forEach((card, idx) => {
          const inAt = DECK_START + idx * STEP;
          tl.fromTo(
            card,
            { autoAlpha: 0, y: 24 },
            {
              autoAlpha: 1,
              y: 0,
              duration: IN_DUR,
              ease: 'power2.out',
              immediateRender: false,
            },
            inAt
          ).fromTo(
            card,
            { autoAlpha: 1, y: 0 },
            {
              autoAlpha: 0,
              y: -24,
              duration: OUT_DUR,
              ease: 'power2.in',
              immediateRender: false,
            },
            inAt + IN_DUR + HOLD
          );
        });
      } else {
        // TABLET / DESKTOP (>= 768px) — original 4-corner staggered reveal (unchanged)
        tl.fromTo(
          driverCards,
          { autoAlpha: 0, y: 16 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 2.2,
            stagger: 0.25,
            ease: 'power2.out',
            immediateRender: false,
          },
          70.4
        ).fromTo(
          driverCards,
          { autoAlpha: 1, y: 0 },
          {
            autoAlpha: 0,
            y: -8,
            duration: 2,
            ease: 'power2.in',
            immediateRender: false,
          },
          75.8
        );
      }

      /* ====================================================================
         SCENE 05 -> SCENE 06: 3-Step Reversible Zoom-Through Inside Letter "I"
         Footer stays hidden (autoAlpha: 0) until the I-portal zoom begins at 79.
         'I' bounds are measured live (measureDriveLetterI) for every breakpoint.
         ==================================================================== */
      tl.fromTo(
          footerShowcaseRef.current,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.9, ease: 'power2.out', immediateRender: false },
          79
        )
        .fromTo(
          driveIRef.current,
          { opacity: 1 },
          { opacity: 0, duration: 0.55, ease: 'power2.out', immediateRender: false },
          79
        )
        .fromTo(
          driveWordmarkRef.current,
          { scale: 1 },
          {
            scale: 45,
            duration: 10.5,
            ease: 'power2.inOut',
            immediateRender: false,
          },
          79
        )
        .fromTo(
          iPortalProxy,
          { zoom: 1 },
          {
            zoom: I_PORTAL_MAX_ZOOM,
            duration: 10.5,
            ease: 'power2.inOut',
            immediateRender: false,
            onUpdate: syncDriveIPortal,
          },
          79
        )
        .fromTo(
          [driveLeftRef.current, driveRightRef.current, driverImageRef.current],
          { opacity: 1 },
          { opacity: 0, duration: 5.5, ease: 'power2.in', immediateRender: false },
          82
        )
        // Hard guarantee: once the I-portal zoom lands, Scene 06 is fully unclipped (100vw x 100dvh).
        .set(footerShowcaseRef.current, { clipPath: 'none' }, 89.55)
        .set(finalSceneRef.current, { autoAlpha: 0 }, 89.6)
        .fromTo(
          footerWordmarkRef.current,
          { yPercent: 65, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 7,
            ease: 'power3.out',
            immediateRender: false,
          },
          89.6
        )
        .fromTo(
          footerBarRef.current,
          { autoAlpha: 0, y: 12 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 4,
            ease: 'power2.out',
            immediateRender: false,
          },
          92.5
        )
        .to({}, { duration: 3.4 }, 96.6);

      /* ======================================================================
         WHISPER-SUBTLE SHADOW VEIL — Explicit non-overlapping fromTo pulses
         ====================================================================== */
      const shadowPulses = [
        { peak: 31.0, inDur: 1.8, outDur: 2.0, maxOpacity: 0.22 },
        { peak: 62.5, inDur: 1.8, outDur: 2.2, maxOpacity: 0.22 },
      ];

      shadowPulses.forEach(({ peak, inDur, outDur, maxOpacity }) => {
        tl.fromTo(
          shadowVeilRef.current,
          { opacity: 0 },
          {
            opacity: maxOpacity,
            duration: inDur,
            ease: 'power2.inOut',
            immediateRender: false,
          },
          peak - inDur
        ).fromTo(
          shadowVeilRef.current,
          { opacity: maxOpacity },
          {
            opacity: 0,
            duration: outDur,
            ease: 'power2.inOut',
            immediateRender: false,
          },
          peak
        );
      });
      }
    );

    // Re-measure SOLEN 'L' origin + DRIVE 'I' bounds cleanly on fonts load & ScrollTrigger refresh
    const handleRefreshSync = () => {
      measureSolenOrigin();
      measureDriveLetterI();
      syncDriveIPortal();
    };
    ScrollTrigger.addEventListener('refresh', handleRefreshSync);

    let fontsCancelled = false;
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(() => {
        if (fontsCancelled) return;
        measureSolenOrigin();
        measureDriveLetterI();
        syncDriveIPortal();
        ScrollTrigger.refresh(true);
      });
    }

    return () => {
      fontsCancelled = true;
      ScrollTrigger.removeEventListener('refresh', handleRefreshSync);
      onScrollTriggerReady(null);
      mm.revert();
    };
  }, [vw, vh, maskTextY, onChapterChange, onProgress, onScrollTriggerReady]);

  return (
    <div ref={wrapperRef} className="cinematic-wrapper">
      {/* ====================================================================
          SCENE 01 — Hero Hypercar (100% Grain-Free)
          ==================================================================== */}
      <section
        ref={heroSceneRef}
        id="scene-01"
        className="scene scene--hero"
        aria-label="Scene 01 — SOLEN"
      >
        <img
          ref={heroMediaRef}
          src={SCENE_MEDIA.hero.src}
          alt={SCENE_MEDIA.hero.alt}
          className="scene__media scene__media--hero"
          loading="eager"
          decoding="async"
        />
        <div ref={heroCueRef} className="hero-scroll-btn-wrap">
          <button
            type="button"
            className="hero-scroll-btn"
            aria-label="Scroll down"
            onClick={() => onSelectChapter(CHAPTERS[1])}
          >
            <svg
              className="hero-scroll-btn__icon"
              width="36"
              height="14"
              viewBox="0 0 36 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M2 2L18 12L34 2"
                stroke="rgba(255, 255, 255, 0.85)"
                strokeWidth="2"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            </svg>
          </button>
        </div>
      </section>

      {/* ====================================================================
          HARD-EDGE SVG SOLEN KNOCKOUT MASK — Syne 800, Zero Strokes, Grain-Free
          ==================================================================== */}
      <svg
        ref={maskLayerRef}
        className="solen-mask-stage"
        width={vw}
        height={vh}
        viewBox={`0 0 ${vw} ${vh}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <defs>
          <mask
            id="solen-knockout-mask"
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={vw}
            height={vh}
          >
            <rect x="0" y="0" width={vw} height={vh} fill="#000000" />
            <g ref={maskGroupRef} className="solen-mask-group">
              <text
                x={vw / 2}
                y={maskTextY}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#ffffff"
                stroke="none"
                fontSize={maskFontSize}
                className="solen-mask-text"
              >
                {BRAND.name}
              </text>
            </g>
          </mask>
          <radialGradient id="solen-portal-wall" cx="50%" cy="45%" r="68%">
            <stop offset="0%" stopColor="#5a1f00" />
            <stop offset="48%" stopColor="#220900" />
            <stop offset="80%" stopColor="#0e0300" />
            <stop offset="100%" stopColor="#050100" />
          </radialGradient>
          <linearGradient id="solen-portal-light" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ff9900" />
            <stop offset="55%" stopColor="#ffbb22" />
            <stop offset="100%" stopColor="#ff8800" />
          </linearGradient>
          <linearGradient id="solen-portal-feather" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#000000" />
            <stop offset="18%" stopColor="#ffffff" />
            <stop offset="82%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#000000" />
          </linearGradient>
          <mask id="solen-portal-soft-edges" maskUnits="objectBoundingBox" maskContentUnits="objectBoundingBox">
            <rect x="0" y="0" width="1" height="1" fill="url(#solen-portal-feather)" />
          </mask>
          <radialGradient id="solen-portal-floor" cx="50%" cy="0%" r="82%">
            <stop offset="0%" stopColor="#ff9100" stopOpacity="0.55" />
            <stop offset="60%" stopColor="#280a00" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#060200" stopOpacity="1" />
          </radialGradient>
          <filter id="solen-portal-glow" x="-60%" y="-20%" width="220%" height="140%">
            <feGaussianBlur stdDeviation="52" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Procedural Amber Portal + Shadowless Vector Arm inside SOLEN knockout
            Wide feathered portal edges eliminate any vertical dark seam inside 'L' */}
        <g mask="url(#solen-knockout-mask)">
          <rect x="0" y="0" width={vw} height={vh} fill="url(#solen-portal-wall)" />
          <rect
            x={vw * portalLeftRatio}
            y="0"
            width={vw * portalWidthRatio}
            height={vh * 0.78}
            fill="url(#solen-portal-light)"
            filter="url(#solen-portal-glow)"
            mask="url(#solen-portal-soft-edges)"
          />
          <rect
            x="0"
            y={vh * 0.78}
            width={vw}
            height={vh * 0.22}
            fill="url(#solen-portal-floor)"
          />
          <svg
            x="0"
            y="0"
            width={vw}
            height={vh}
            viewBox={`0 0 ${ROBOT_ARM_VIEWBOX.width} ${ROBOT_ARM_VIEWBOX.height}`}
            preserveAspectRatio="xMidYMid slice"
          >
            <path
              d={ROBOT_ARM_PATH}
              fill="#060201"
              stroke="none"
              shapeRendering="geometricPrecision"
            />
          </svg>
        </g>

        {/* Solid white SOLEN text at scroll=0, pixel-aligned directly over mask */}
        <g ref={solidTextGroupRef} className="solen-solid-group">
          <text
            ref={maskProbeTextRef}
            x={vw / 2}
            y={maskTextY}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#ffffff"
            stroke="none"
            fontSize={maskFontSize}
            className="solen-mask-text"
          >
            {BRAND.name}
          </text>
        </g>
      </svg>

      {/* ====================================================================
          SCENE 02 — Zero Tolerance (CSS Amber Portal + Shadowless SVG + Scoped Grain)
          ==================================================================== */}
      <section
        ref={robotSceneRef}
        id="scene-02"
        className="scene scene--robot"
        aria-label="Scene 02 — Zero Tolerance"
      >
        <div ref={robotBackdropRef} className="robot-studio-bg" aria-hidden="true">
          <div className="robot-studio__wall" />
          <div className="robot-studio__portal" />
          <div className="robot-studio__floor" />
        </div>

        <svg
          ref={robotSvgRef}
          className="robot-arm-svg"
          viewBox={`0 0 ${ROBOT_ARM_VIEWBOX.width} ${ROBOT_ARM_VIEWBOX.height}`}
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label={SCENE_MEDIA.robot.alt}
        >
          <path
            d={ROBOT_ARM_PATH}
            fill="#060201"
            stroke="none"
            shapeRendering="geometricPrecision"
          />
        </svg>

        {/* High-ISO 35mm grain starts strictly inside the Robotic Arm section */}
        <div className="chassis-grain" aria-hidden="true" />

        <div className="scene-bottom-ui">
          <div ref={robotTitleRef} className="editorial-block">
            <h2 className="editorial-title">{SCENE_COPY.robot.title}</h2>
            <p className="editorial-subtitle">{SCENE_COPY.robot.subtitle}</p>
          </div>
          <aside ref={robotCardRef} className="glass-card">
            <span className="glass-card__tag">{SCENE_COPY.robot.cardTag}</span>
            <p className="glass-card__text">{SCENE_COPY.robot.cardText}</p>
          </aside>
        </div>
      </section>

      {/* ====================================================================
          PURE BLACK PLUNGE BRIDGE (Scene 02 -> Scene 03)
          ==================================================================== */}
      <div
        ref={blackout02Ref}
        className="blackout-bridge blackout-bridge--02"
        aria-hidden="true"
      />

      {/* ====================================================================
          SCENE 03 — Pure Velocity (Wing Endplate Portal)
          ==================================================================== */}
      <section
        ref={velocitySceneRef}
        id="scene-03"
        className="scene scene--velocity"
        aria-label="Scene 03 — Pure Velocity"
      >
        <img
          ref={velocityMediaRef}
          src={SCENE_MEDIA.velocity.src}
          alt={SCENE_MEDIA.velocity.alt}
          className="scene__media scene__media--velocity"
          loading="eager"
          decoding="async"
        />
        <div className="scene-film-grain" aria-hidden="true" />
        <div className="scene-bottom-ui">
          <div ref={velocityTitleRef} className="editorial-block">
            <h2 className="editorial-title">{SCENE_COPY.velocity.title}</h2>
            <p className="editorial-subtitle">{SCENE_COPY.velocity.subtitle}</p>
          </div>
          <aside ref={velocityCardRef} className="glass-card">
            <span className="glass-card__tag">{SCENE_COPY.velocity.cardTag}</span>
            <p className="glass-card__text">{SCENE_COPY.velocity.cardText}</p>
          </aside>
        </div>
      </section>

      {/* ====================================================================
          SCENE 04 — Tactile Craft (Hand & Watch 74-Frame Canvas)
          ==================================================================== */}
      <section
        ref={handSceneRef}
        id="scene-hand"
        className="scene scene--hand"
        aria-label="Scene 04 — Tactile Craft"
      >
        <div ref={handExitStageRef} className="hand-exit-stage">
          <canvas
            ref={handCanvasRef}
            className="scene__media scene__media--hand"
            aria-label={SCENE_MEDIA.hand.alt}
          />
        </div>
        <div className="scene-film-grain" aria-hidden="true" />
        <div className="scene-bottom-ui">
          <div ref={handTitleRef} className="editorial-block">
            <h2 className="editorial-title">{SCENE_COPY.hand.title}</h2>
            <p className="editorial-subtitle">{SCENE_COPY.hand.subtitle}</p>
          </div>
          <aside ref={handCardRef} className="glass-card">
            <span className="glass-card__tag">{SCENE_COPY.hand.cardTag}</span>
            <p className="glass-card__text">{SCENE_COPY.hand.cardText}</p>
          </aside>
        </div>
      </section>

      {/* ====================================================================
          SCENE 05 — Unified Driver + Unclipped DRIVE + 4 Corner Profile Cards
          ==================================================================== */}
      <section
        ref={finalSceneRef}
        id="scene-05"
        className="scene scene--final"
        aria-label="Scene 05 — Drive"
      >
        <div ref={finaleUnitRef} className="finale-unit">
          <img
            ref={driverImageRef}
            src={SCENE_MEDIA.driver.src}
            alt={SCENE_MEDIA.driver.alt}
            className="scene__media scene__media--final"
            loading="eager"
            decoding="async"
          />
          <div className="finale-unit__wordmark-wrap">
            <div ref={driveWordmarkRef} className="finale-unit__wordmark" aria-label="DRIVE">
              <span ref={driveLeftRef} className="drive-seg">
                DR
              </span>
              <span
                ref={driveIRef}
                className="letter-i"
                aria-hidden="true"
              />
              <span ref={driveRightRef} className="drive-seg">
                VE
              </span>
            </div>
          </div>
        </div>

        <div className="scene-film-grain finale-grain" aria-hidden="true" />

        {SCENE_COPY.driver.cards.map((card, idx) => (
          <aside
            key={card.id}
            ref={(el) => {
              driverCardsRef.current[idx] = el;
            }}
            className={`driver-corner-card driver-corner-card--${card.corner}`}
          >
            <div className="driver-corner-card__header">
              <img
                src={card.avatar}
                alt={`${card.name} helmet portrait`}
                className="driver-corner-card__avatar"
                loading="eager"
                decoding="async"
              />
              <div className="driver-corner-card__meta">
                <span className="driver-corner-card__name">{card.name}</span>
                <span className="driver-corner-card__role">{card.role}</span>
              </div>
            </div>
            <p className="driver-corner-card__quote">{card.quote}</p>
          </aside>
        ))}
      </section>

      {/* ====================================================================
          SCENE 06 — Pinned Final Side-Car Footer (I-Portal Zoom-Through, z-index: 60)
          ==================================================================== */}
      <footer
        ref={footerShowcaseRef}
        id="footer-showcase"
        className="scene footer-showcase"
        aria-label="SOLEN Footer"
      >
        {/* Layer 1 (z-index: 1) — Solar Amber Studio Backdrop */}
        <img
          src={SCENE_MEDIA.sideBackdrop.src}
          alt={SCENE_MEDIA.sideBackdrop.alt}
          className="footer-showcase__layer footer-showcase__backdrop"
          loading="eager"
          decoding="async"
        />

        {/* Layer 2 (z-index: 2) — Giant SOLEN Rising Behind Car Roofline */}
        <div className="footer-showcase__wordmark-stage" aria-hidden="true">
          <div ref={footerWordmarkRef} className="footer-showcase__wordmark">
            {BRAND.name}
          </div>
        </div>

        {/* Layer 3 (z-index: 3) — Transparent Hypercar Foreground Cutout */}
        <img
          src={SCENE_MEDIA.sideCutout.src}
          alt=""
          aria-hidden="true"
          className="footer-showcase__layer footer-showcase__cutout"
          loading="eager"
          decoding="async"
        />

        {/* Layer 4 (z-index: 4) — Transparent Borderless Bottom Footer Bar */}
        <div ref={footerBarRef} className="footer-bar">
          <button
            type="button"
            className="footer-bar__brand"
            onClick={() => onSelectChapter(CHAPTERS[0])}
            aria-label="Return to top"
          >
            {BRAND.name}
          </button>

          <span className="footer-bar__copy">© 2026 SOLEN</span>
        </div>
      </footer>

      {/* ====================================================================
          WHISPER-SUBTLE TRANSITION SHADOW VEIL (z-index: 40)
          ==================================================================== */}
      <div
        ref={shadowVeilRef}
        className="transition-shadow-veil"
        aria-hidden="true"
      />
    </div>
  );
}
