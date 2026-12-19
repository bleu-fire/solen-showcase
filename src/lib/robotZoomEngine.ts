export interface RobotZoomManifestFrame {
  /** Frame filename inside sequenceDir (e.g. "robot-zoom-01.webp") */
  file: string;
  /** Optional alternate filename (e.g. lossless ".png" before WebP conversion) */
  fallbackFile?: string;
  /** Zoom magnification relative to full source image (>= 1.0) */
  zoom: number;
  /** Normalized crop rect [0..1] in source image space (optional; derived if omitted) */
  crop?: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
}

export interface RobotZoomManifest {
  mode?: 'progressive' | 'sequence' | 'single-master';
  targetX?: number;
  targetY?: number;
  minZoom?: number;
  maxZoom?: number;
  frames?: RobotZoomManifestFrame[];
}

export interface RobotZoomConfig {
  /** High-resolution master fallback image (4K/8K or original asset) */
  masterSrc: string;
  /** Directory containing optional progressive zoom frames (e.g. "/assets/robot-zoom") */
  sequenceDir: string;
  /** Normalized focal X coordinate [0..1] in source image space */
  targetX: number;
  /** Normalized focal Y coordinate [0..1] in source image space */
  targetY: number;
  /** Starting magnification (1.0 = exact cover match with Scene 01 knockout mask) */
  minZoom: number;
  /** Peak magnification at end of Scene 02 zoom */
  maxZoom: number;
  /** Maximum sequential files to probe if no manifest.json is present */
  maxProbeFrames?: number;
}

interface LoadedProgressiveFrame {
  img: HTMLImageElement;
  zoom: number;
  /** Normalized source crop box in [0..1] of the full master image */
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
}

export type RobotZoomRenderMode = 'progressive' | 'sequence' | 'single-master';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function loadAndDecodeImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => resolve(img))
          .catch(() => resolve(img.naturalWidth > 0 ? img : null));
      } else {
        resolve(img.naturalWidth > 0 ? img : null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * DPR-aware high-resolution <canvas> zoom renderer for Scene 02 (Robotic Arm).
 *
 * Supports:
 * - Mode A ("progressive"): Uses an ordered set of AI-upscaled zoom keyframes
 *   (e.g. robot-zoom-01.webp .. robot-zoom-10.webp + manifest.json) and maps
 *   continuous GSAP scroll progress into the sharpest covering frame so there
 *   is zero CSS texture stretching and zero step-jumping.
 * - Mode A ("sequence"): If a dense sequence of frames is dropped into
 *   /assets/robot-zoom/ without a manifest, scrubs directly through frame index
 *   `Math.floor(progress * (frames.length - 1))`.
 * - Mode B ("single-master"): Samples native source pixels via
 *   `ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)`
 *   using exact cover + focal-origin math so the browser never stretches a 1x
 *   rasterized GPU layer.
 */
export class RobotZoomEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private config: RobotZoomConfig;

  private mode: RobotZoomRenderMode = 'single-master';
  private masterImage: HTMLImageElement | null = null;
  private progressiveFrames: LoadedProgressiveFrame[] = [];
  private sequenceFrames: HTMLImageElement[] = [];

  private targetX: number;
  private targetY: number;
  private minZoom: number;
  private maxZoom: number;

  private cssWidth = 1440;
  private cssHeight = 900;
  private lastMasterProgress = 0;
  private lastDrawnKey = '';
  private disposed = false;

  constructor(config: RobotZoomConfig) {
    this.config = config;
    this.targetX = config.targetX;
    this.targetY = config.targetY;
    this.minZoom = config.minZoom;
    this.maxZoom = config.maxZoom;
  }

  attach(canvas: HTMLCanvasElement, cssWidth: number, cssHeight: number): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.resize(cssWidth, cssHeight);
  }

  resize(cssWidth: number, cssHeight: number): void {
    this.cssWidth = Math.max(1, cssWidth);
    this.cssHeight = Math.max(1, cssHeight);

    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const backingW = Math.max(1, Math.round(this.cssWidth * dpr));
    const backingH = Math.max(1, Math.round(this.cssHeight * dpr));

    if (this.canvas.width !== backingW || this.canvas.height !== backingH) {
      this.canvas.width = backingW;
      this.canvas.height = backingH;
      this.lastDrawnKey = '';
    }

    this.render(this.lastMasterProgress, true);
  }

  getMode(): RobotZoomRenderMode {
    return this.mode;
  }

  async preload(): Promise<void> {
    const dir = this.config.sequenceDir.replace(/\/+$/, '');
    const manifestUrl = `${dir}/manifest.json`;

    // 1. Always load & decode the master image immediately so first paint is instant.
    const masterPromise = loadAndDecodeImage(this.config.masterSrc).then((img) => {
      if (this.disposed || !img) return;
      this.masterImage = img;
      this.render(this.lastMasterProgress, true);
    });

    // 2. Check for progressive zoom frames in /assets/robot-zoom/
    let manifest: RobotZoomManifest | null = null;
    try {
      const res = await fetch(manifestUrl, { cache: 'no-cache' });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        manifest = (await res.json()) as RobotZoomManifest;
      }
    } catch {
      manifest = null;
    }

    if (this.disposed) return;

    if (manifest) {
      if (typeof manifest.targetX === 'number') this.targetX = manifest.targetX;
      if (typeof manifest.targetY === 'number') this.targetY = manifest.targetY;
      if (typeof manifest.minZoom === 'number') this.minZoom = manifest.minZoom;
      if (typeof manifest.maxZoom === 'number') this.maxZoom = manifest.maxZoom;

      const entries = Array.isArray(manifest.frames) ? manifest.frames : [];
      if (entries.length >= 2) {
        const loaded = await Promise.all(
          entries.map(async (entry) => {
            let img = await loadAndDecodeImage(`${dir}/${entry.file}`);
            if (!img && entry.fallbackFile) {
              img = await loadAndDecodeImage(`${dir}/${entry.fallbackFile}`);
            }
            if (!img && entry.file.endsWith('.webp')) {
              img = await loadAndDecodeImage(
                `${dir}/${entry.file.replace(/\.webp$/i, '.png')}`
              );
            }
            if (!img) return null;

            const z = Math.max(1, entry.zoom || 1);
            const cropW = entry.crop ? entry.crop.w : 1 / z;
            const cropH = entry.crop ? entry.crop.h : 1 / z;
            const cropX = entry.crop
              ? entry.crop.x
              : this.targetX * (1 - 1 / z);
            const cropY = entry.crop
              ? entry.crop.y
              : this.targetY * (1 - 1 / z);

            return { img, zoom: z, cropX, cropY, cropW, cropH };
          })
        );

        if (this.disposed) return;

        const valid = loaded
          .filter((f): f is LoadedProgressiveFrame => f !== null)
          .sort((a, b) => a.zoom - b.zoom);

        if (valid.length >= 2) {
          if (manifest.mode === 'sequence') {
            this.sequenceFrames = valid.map((f) => f.img);
            this.mode = 'sequence';
          } else {
            this.progressiveFrames = valid;
            this.mode = 'progressive';
          }
          await masterPromise;
          this.render(this.lastMasterProgress, true);
          return;
        }
      }

      // Manifest exists with empty frames => intentionally using single-master fallback
      await masterPromise;
      this.mode = 'single-master';
      this.render(this.lastMasterProgress, true);
      return;
    }

    // 3. No manifest.json present: probe robot-zoom-01.webp .. robot-zoom-N.webp
    const maxProbe = this.config.maxProbeFrames ?? 24;
    const first = await loadAndDecodeImage(`${dir}/robot-zoom-01.webp`);
    if (this.disposed) return;

    if (first) {
      const probed: HTMLImageElement[] = [first];
      for (let i = 2; i <= maxProbe; i++) {
        const padded = String(i).padStart(2, '0');
        const nextImg = await loadAndDecodeImage(`${dir}/robot-zoom-${padded}.webp`);
        if (this.disposed) return;
        if (!nextImg) break;
        probed.push(nextImg);
      }

      if (probed.length >= 2) {
        this.sequenceFrames = probed;
        this.mode = 'sequence';
        await masterPromise;
        this.render(this.lastMasterProgress, true);
        return;
      }
    }

    await masterPromise;
    this.mode = 'single-master';
    this.render(this.lastMasterProgress, true);
  }

  /**
   * Maps the master ScrollTrigger progress [0..1] (100 timeline units)
   * onto Scene 02's exact choreography (units 15 .. 31):
   * - 0 .. 15.1  : hold at zoom 1.0 (pixel-locked to Scene 01 SOLEN mask)
   * - 15.1 .. 20.9 : subtle drift 1.0 -> 1.06 while title & glass card hold
   * - 21.2 .. 31.0 : deep power3.in zoom 1.06 -> maxZoom into dark robot core
   */
  private mapMasterProgressToZoom(masterProgress: number): {
    zoom: number;
    sceneZoomProgress: number;
  } {
    const t = clamp01(masterProgress) * 100;

    if (t <= 15.1) {
      return { zoom: this.minZoom, sceneZoomProgress: 0 };
    }
    if (t <= 20.9) {
      const drift = (t - 15.1) / 5.8;
      const zoom = this.minZoom + 0.06 * drift;
      const logNorm =
        Math.log(zoom / this.minZoom) / Math.log(this.maxZoom / this.minZoom);
      return { zoom, sceneZoomProgress: clamp01(logNorm) };
    }
    if (t < 21.2) {
      const zoom = this.minZoom + 0.06;
      const logNorm =
        Math.log(zoom / this.minZoom) / Math.log(this.maxZoom / this.minZoom);
      return { zoom, sceneZoomProgress: clamp01(logNorm) };
    }
    if (t <= 31.0) {
      const u = (t - 21.2) / 9.8;
      // Match GSAP power3.in easing exactly
      const eased = u * u * u;
      const startZoom = this.minZoom + 0.06;
      const zoom = startZoom + (this.maxZoom - startZoom) * eased;
      const logNorm =
        Math.log(zoom / this.minZoom) / Math.log(this.maxZoom / this.minZoom);
      return { zoom, sceneZoomProgress: clamp01(logNorm) };
    }
    return { zoom: this.maxZoom, sceneZoomProgress: 1 };
  }

  /**
   * Renders the Robotic Arm canvas frame for the given master ScrollTrigger
   * progress [0..1]. Safe to call on every ScrollTrigger onUpdate (both
   * forward and reverse scroll).
   */
  render(masterProgress: number, force = false): void {
    this.lastMasterProgress = clamp01(masterProgress);
    const canvas = this.canvas;
    const ctx = this.ctx;
    if (!canvas || !ctx || canvas.width === 0 || canvas.height === 0) return;

    const { zoom, sceneZoomProgress } = this.mapMasterProgressToZoom(
      this.lastMasterProgress
    );

    const cw = canvas.width;
    const ch = canvas.height;
    const canvasRatio = cw / ch;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Mode A (Direct Frame Sequence): scrub frame index directly across canvas
    if (this.mode === 'sequence' && this.sequenceFrames.length >= 2) {
      const frameIdx = Math.min(
        this.sequenceFrames.length - 1,
        Math.max(0, Math.floor(sceneZoomProgress * (this.sequenceFrames.length - 1)))
      );
      const drawKey = `seq:${frameIdx}:${cw}x${ch}`;
      if (!force && drawKey === this.lastDrawnKey) return;

      const img = this.sequenceFrames[frameIdx];
      if (!img || img.naturalWidth === 0) return;

      this.drawCoverImage(ctx, img, cw, ch);
      this.lastDrawnKey = drawKey;
      return;
    }

    // Mode A (Progressive High-Res Keyframes with Manifest):
    // Compute exact normalized viewport crop [sx, sy, sw, sh] in full-image
    // space, then sample from the highest-zoom upscaled keyframe that fully
    // contains it. Zero jump, zero shape drift, full 2K/4K detail at every zoom.
    if (this.mode === 'progressive' && this.progressiveFrames.length >= 2) {
      const refImg = this.masterImage || this.progressiveFrames[0].img;
      const imgRatio = refImg.naturalWidth / refImg.naturalHeight;
      const { nx, ny, nw, nh } = this.computeNormalizedCrop(
        imgRatio,
        canvasRatio,
        zoom
      );

      // Select deepest progressive frame whose zoom <= current zoom and whose
      // crop bounds strictly enclose [nx, ny, nx + nw, ny + nh].
      let chosen = this.progressiveFrames[0];
      const eps = 1e-4;
      for (let i = this.progressiveFrames.length - 1; i >= 0; i--) {
        const candidate = this.progressiveFrames[i];
        if (
          zoom + eps >= candidate.zoom &&
          nx + eps >= candidate.cropX &&
          ny + eps >= candidate.cropY &&
          nx + nw - eps <= candidate.cropX + candidate.cropW &&
          ny + nh - eps <= candidate.cropY + candidate.cropH
        ) {
          chosen = candidate;
          break;
        }
      }

      const u0 = clamp01((nx - chosen.cropX) / chosen.cropW);
      const v0 = clamp01((ny - chosen.cropY) / chosen.cropH);
      const uw = Math.min(1 - u0, nw / chosen.cropW);
      const vh = Math.min(1 - v0, nh / chosen.cropH);

      const drawKey = `prog:${chosen.zoom.toFixed(3)}:${zoom.toFixed(4)}:${cw}x${ch}`;
      if (!force && drawKey === this.lastDrawnKey) return;

      const fw = chosen.img.naturalWidth;
      const fh = chosen.img.naturalHeight;
      ctx.drawImage(
        chosen.img,
        u0 * fw,
        v0 * fh,
        uw * fw,
        vh * fh,
        0,
        0,
        cw,
        ch
      );
      this.lastDrawnKey = drawKey;
      return;
    }

    // Mode B (Single High-Res Master Fallback):
    // Sample directly from full native pixels via exact source crop rectangle.
    const img = this.masterImage;
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const drawKey = `master:${zoom.toFixed(4)}:${cw}x${ch}`;
    if (!force && drawKey === this.lastDrawnKey) return;

    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const { nx, ny, nw, nh } = this.computeNormalizedCrop(
      iw / ih,
      canvasRatio,
      zoom
    );

    ctx.drawImage(img, nx * iw, ny * ih, nw * iw, nh * ih, 0, 0, cw, ch);
    this.lastDrawnKey = drawKey;
  }

  /**
   * Computes the exact normalized source rectangle [nx, ny, nw, nh] in [0..1]
   * of the master image so that:
   * - At zoom === 1.0: matches CSS `object-fit: cover; object-position: 50% 50%`
   *   and SVG `preserveAspectRatio="xMidYMid slice"` to the sub-pixel.
   * - As zoom grows 1.0 -> maxZoom: keeps `(targetX, targetY)` locked at its
   *   exact viewport position with zero drift or boundary clipping.
   */
  private computeNormalizedCrop(
    imgRatio: number,
    canvasRatio: number,
    zoom: number
  ): { nx: number; ny: number; nw: number; nh: number } {
    let baseW = 1;
    let baseH = 1;
    let baseX = 0;
    let baseY = 0;

    if (canvasRatio > imgRatio) {
      baseH = imgRatio / canvasRatio;
      baseY = (1 - baseH) * 0.5;
    } else {
      baseW = canvasRatio / imgRatio;
      baseX = (1 - baseW) * 0.5;
    }

    const focusFracX = clamp01((this.targetX - baseX) / baseW);
    const focusFracY = clamp01((this.targetY - baseY) / baseH);

    const nw = baseW / zoom;
    const nh = baseH / zoom;
    const nx = Math.max(0, Math.min(1 - nw, this.targetX - focusFracX * nw));
    const ny = Math.max(0, Math.min(1 - nh, this.targetY - focusFracY * nh));

    return { nx, ny, nw, nh };
  }

  private drawCoverImage(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    cw: number,
    ch: number
  ): void {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const imgRatio = iw / ih;
    const canvasRatio = cw / ch;

    let sx = 0;
    let sy = 0;
    let sw = iw;
    let sh = ih;

    if (canvasRatio > imgRatio) {
      sh = iw / canvasRatio;
      sy = (ih - sh) * 0.5;
    } else {
      sw = ih * canvasRatio;
      sx = (iw - sw) * 0.5;
    }

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
  }

  dispose(): void {
    this.disposed = true;
    this.canvas = null;
    this.ctx = null;
    this.progressiveFrames = [];
    this.sequenceFrames = [];
  }
}
