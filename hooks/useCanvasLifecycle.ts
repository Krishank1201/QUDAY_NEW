import { useEffect, useRef } from 'react';

export interface CanvasSize {
  width: number;
  height: number;
  dpr: number;
}

export interface CanvasDrawContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  isReducedMotion: boolean;
  isMobile: boolean;
}

/**
 * Manages a single DPR-aware 2D canvas animation loop with:
 * - ResizeObserver (no per-frame offsetWidth/offsetHeight layout reads)
 * - IntersectionObserver (pauses rAF when offscreen)
 * - visibilitychange (pauses rAF when tab is hidden, never spawns duplicate loops)
 * - prefers-reduced-motion (renders static frame when reduced motion is requested)
 */
export function useCanvasLoop(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  drawFrame: (info: CanvasDrawContext, frameTime: number) => void,
  options: {
    defaultWidth?: number;
    defaultHeight?: number;
    onResize?: (size: CanvasSize, ctx: CanvasRenderingContext2D) => void;
    deps?: React.DependencyList;
  } = {}
) {
  const { defaultWidth = 300, defaultHeight = 160, onResize, deps = [] } = options;
  const drawRef = useRef(drawFrame);
  drawRef.current = drawFrame;
  const onResizeRef = useRef(onResize);
  onResizeRef.current = onResize;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let isDisposed = false;
    let isVisible = true;
    let isHidden = typeof document !== 'undefined' ? document.hidden : false;

    const motionQuery = typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    let isReducedMotion = motionQuery?.matches ?? false;
    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 768 : false;

    const maxDpr = isMobile ? 1.5 : 2;
    const size: CanvasSize = {
      width: canvas.clientWidth || defaultWidth,
      height: canvas.clientHeight || defaultHeight,
      dpr: Math.min(window.devicePixelRatio || 1, maxDpr),
    };

    const applySize = (w: number, h: number) => {
      const nextW = Math.max(1, Math.round(w || defaultWidth));
      const nextH = Math.max(1, Math.round(h || defaultHeight));
      const nextDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const pixelW = Math.round(nextW * nextDpr);
      const pixelH = Math.round(nextH * nextDpr);

      if (canvas.width !== pixelW || canvas.height !== pixelH || size.width !== nextW || size.height !== nextH) {
        size.width = nextW;
        size.height = nextH;
        size.dpr = nextDpr;
        canvas.width = pixelW;
        canvas.height = pixelH;
        ctx.setTransform(nextDpr, 0, 0, nextDpr, 0, 0);
        onResizeRef.current?.(size, ctx);
      }
    };

    applySize(canvas.clientWidth || defaultWidth, canvas.clientHeight || defaultHeight);

    const stopLoop = () => {
      if (animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      }
    };

    const tick = (now: number) => {
      if (isDisposed || !isVisible || isHidden) {
        animId = 0;
        return;
      }
      drawRef.current(
        {
          ctx,
          width: size.width,
          height: size.height,
          dpr: size.dpr,
          isReducedMotion,
          isMobile,
        },
        now
      );
      if (!isReducedMotion && isVisible && !isHidden && !isDisposed) {
        animId = requestAnimationFrame(tick);
      } else {
        animId = 0;
      }
    };

    const startLoop = () => {
      if (isDisposed || !isVisible || isHidden) return;
      if (isReducedMotion) {
        // Render a single up-to-date frame without spinning
        stopLoop();
        drawRef.current(
          {
            ctx,
            width: size.width,
            height: size.height,
            dpr: size.dpr,
            isReducedMotion,
            isMobile,
          },
          performance.now()
        );
        return;
      }
      if (!animId) {
        animId = requestAnimationFrame(tick);
      }
    };

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          applySize(width, height);
          if (isReducedMotion) startLoop();
        }
      }
    });
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        if (isVisible && !isHidden) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(canvas);

    const handleVisibility = () => {
      isHidden = document.hidden;
      if (!isHidden && isVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const handleMotionChange = (e: MediaQueryListEvent) => {
      isReducedMotion = e.matches;
      stopLoop();
      startLoop();
    };
    motionQuery?.addEventListener?.('change', handleMotionChange);

    startLoop();

    return () => {
      isDisposed = true;
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      motionQuery?.removeEventListener?.('change', handleMotionChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
