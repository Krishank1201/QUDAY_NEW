import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

interface D3PhotonVisualizerProps {
  sourceType: 'A' | 'B';
}

interface Photon {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  age: number;
  maxAge: number;
  color: string;
}

export const D3PhotonVisualizer: React.FC<D3PhotonVisualizerProps> = ({ sourceType }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 300, height: 160 });
  const isHoveredRef = useRef(false);
  const mouseRef = useRef<{ x: number; y: number } | null>(null);

  // Monitor parent dimensions and keep centering perfect
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nextW = Math.round(entry.contentRect.width) || 300;
        setDimensions((prev) => (prev.width === nextW ? prev : { width: nextW, height: 160 }));
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    const container = containerRef.current;
    if (!svg || !container) return;

    // Clear previous elements on dimension or sourceType change only
    d3.select(svg).selectAll('*').remove();

    const width = dimensions.width;
    const height = dimensions.height;
    const cx = width / 2;
    const cy = height / 2;

    const svgSelect = d3.select(svg)
      .attr('width', width)
      .attr('height', height);

    // Defs for glowing crystal (single static element)
    const defs = svgSelect.append('defs');
    const filter = defs.append('filter')
      .attr('id', `glow-${sourceType}`)
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%');
    filter.append('feGaussianBlur')
      .attr('stdDeviation', '4')
      .attr('result', 'blur');
    filter.append('feMerge')
      .selectAll('feMergeNode')
      .data(['blur', 'SourceGraphic'])
      .enter()
      .append('feMergeNode')
      .attr('in', d => d);

    const primaryColor = sourceType === 'A' ? '#a855f7' : '#ff5a36';
    const secondaryColor = sourceType === 'A' ? '#3b82f6' : '#ec4899';

    const centerGroup = svgSelect.append('g')
      .attr('transform', `translate(${cx}, ${cy})`);

    const bgGroup = svgSelect.append('g').attr('opacity', 0.25);

    bgGroup.append('circle')
      .attr('cx', cx).attr('cy', cy).attr('r', 50)
      .attr('fill', 'none').attr('stroke', '#334155')
      .attr('stroke-width', 1).attr('stroke-dasharray', '3, 4');

    bgGroup.append('circle')
      .attr('cx', cx).attr('cy', cy).attr('r', 75)
      .attr('fill', 'none').attr('stroke', '#334155')
      .attr('stroke-width', 1).attr('stroke-dasharray', '1, 5');

    bgGroup.append('line')
      .attr('x1', cx - 90).attr('y1', cy).attr('x2', cx + 90).attr('y2', cy)
      .attr('stroke', '#334155').attr('stroke-width', 0.5);
    bgGroup.append('line')
      .attr('x1', cx).attr('y1', cy - 70).attr('x2', cx).attr('y2', cy + 70)
      .attr('stroke', '#334155').attr('stroke-width', 0.5);

    const crystal = centerGroup.append('polygon')
      .attr('points', '-10,0 -5,-9 5,-9 10,0 5,9 -5,9')
      .attr('fill', primaryColor)
      .attr('opacity', 0.8)
      .style('filter', `url(#glow-${sourceType})`)
      .style('cursor', 'pointer');

    centerGroup.append('circle')
      .attr('r', 4)
      .attr('fill', '#ffffff');

    svgSelect.append('text')
      .attr('x', 15).attr('y', 20)
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-size', '8px')
      .attr('fill', '#e2e8f0')
      .attr('opacity', 0.4)
      .text('SYS://QUANTUM_SPONTANEOUS_DOWN_CONVERSION');

    const rateText = svgSelect.append('text')
      .attr('x', 15).attr('y', 32)
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-size', '8px')
      .attr('class', 'photon-rate-label')
      .attr('fill', primaryColor)
      .text('CONV_RATE: 1.4 MHz');

    let photons: Photon[] = [];
    const maxAge = 80;
    let nextId = 0;

    const spawnPhotons = () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 0.8;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;

      photons.push({
        id: String(++nextId),
        x: cx, y: cy, vx, vy,
        angle, speed, age: 0, maxAge,
        color: primaryColor,
      });

      photons.push({
        id: String(++nextId),
        x: cx, y: cy, vx: -vx, vy: -vy,
        angle: angle + Math.PI, speed, age: 0, maxAge,
        color: secondaryColor,
      });
    };

    const baseInterval = sourceType === 'A' ? 140 : 180;
    let spawnTimer = 0;
    let frameCounter = 0;

    const particlesGroup = svgSelect.append('g');

    let animFrame = 0;
    let isDisposed = false;
    let isVisible = true;
    let isHidden = document.hidden;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isReducedMotion = motionQuery.matches;

    const tick = () => {
      if (isDisposed || !isVisible || isHidden) {
        animFrame = 0;
        return;
      }

      const hovered = isHoveredRef.current;
      const generationSpeedMultiplier = hovered ? 2.5 : 1.0;

      if (!isReducedMotion) {
        spawnTimer += generationSpeedMultiplier;
        if (spawnTimer >= baseInterval / 12) {
          spawnPhotons();
          spawnTimer = 0;
        }
      }

      // Throttle rate label DOM text updates (~4Hz instead of 60Hz)
      frameCounter++;
      if (frameCounter % 15 === 0) {
        rateText.text(`CONV_RATE: ${(1.2 * generationSpeedMultiplier + Math.random() * 0.2).toFixed(2)} MHz`);
      }

      for (let i = photons.length - 1; i >= 0; i--) {
        const p = photons[i];
        if (!isReducedMotion) {
          p.age += 1;
          p.x += p.vx;
          p.y += p.vy;

          if (hovered && mouseRef.current) {
            const dx = mouseRef.current.x - p.x;
            const dy = mouseRef.current.y - p.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 120 * 120 && distSq > 0.001) {
              const dist = Math.sqrt(distSq);
              const pullForce = 0.045 * (1 - dist / 120);
              p.vx += (dx / dist) * pullForce;
              p.vy += (dy / dist) * pullForce;
            }
          }
        }
        if (p.age >= p.maxAge) {
          photons.splice(i, 1);
        }
      }

      // Update photon circles in-place without expensive per-particle feGaussianBlur
      const selection = particlesGroup.selectAll<SVGCircleElement, Photon>('circle.photon')
        .data(photons, d => d.id);

      selection.enter()
        .append('circle')
        .attr('class', 'photon')
        .attr('r', 2.8)
        .attr('fill', d => d.color)
        .merge(selection)
        .attr('cx', d => d.x)
        .attr('cy', d => d.y)
        .attr('opacity', d => Math.sin((d.age / d.maxAge) * Math.PI) * 0.95);

      selection.exit().remove();

      const t = performance.now() / 150;
      const crystalScale = 1.0 + Math.sin(t) * 0.12 + (hovered ? 0.25 : 0);
      crystal.attr('transform', `scale(${crystalScale})`);

      if (!isReducedMotion && isVisible && !isHidden && !isDisposed) {
        animFrame = requestAnimationFrame(tick);
      } else {
        animFrame = 0;
      }
    };

    const stopLoop = () => {
      if (animFrame) {
        cancelAnimationFrame(animFrame);
        animFrame = 0;
      }
    };

    const startLoop = () => {
      if (isDisposed || !isVisible || isHidden) return;
      if (isReducedMotion) {
        stopLoop();
        if (photons.length === 0) spawnPhotons();
        tick();
        return;
      }
      if (!animFrame) {
        animFrame = requestAnimationFrame(tick);
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        if (isVisible && !isHidden) startLoop();
        else stopLoop();
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(container);

    const handleVisibility = () => {
      isHidden = document.hidden;
      if (!isHidden && isVisible) startLoop();
      else stopLoop();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const handleMotionChange = (e: MediaQueryListEvent) => {
      isReducedMotion = e.matches;
      stopLoop();
      startLoop();
    };
    motionQuery.addEventListener?.('change', handleMotionChange);

    svgSelect.on('mousemove', (event) => {
      const [mx, my] = d3.pointer(event);
      mouseRef.current = { x: mx, y: my };
    });

    startLoop();

    return () => {
      isDisposed = true;
      stopLoop();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      motionQuery.removeEventListener?.('change', handleMotionChange);
      svgSelect.on('mousemove', null);
    };
  }, [dimensions, sourceType]);

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-center w-full h-[180px] bg-slate-950 rounded-[2rem] border border-surface-border/50 overflow-hidden group cursor-crosshair mt-4 transition-all hover:bg-slate-900 hover:border-quantum-500/30"
      onMouseEnter={() => { isHoveredRef.current = true; }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
        mouseRef.current = null;
      }}
    >
      <svg ref={svgRef} className="block overflow-visible"></svg>
      
      {/* Decorative reticle markings in corners */}
      <div className="absolute top-4 left-4 w-2 h-2 border-t border-l border-surface-border/40 group-hover:border-quantum-500/50 transition-colors"></div>
      <div className="absolute top-4 right-4 w-2 h-2 border-t border-r border-surface-border/40 group-hover:border-quantum-500/50 transition-colors"></div>
      <div className="absolute bottom-4 left-4 w-2 h-2 border-b border-l border-surface-border/40 group-hover:border-quantum-500/50 transition-colors"></div>
      <div className="absolute bottom-4 right-4 w-2 h-2 border-b border-r border-surface-border/40 group-hover:border-quantum-500/50 transition-colors"></div>

      <div className="absolute bottom-3 right-4 font-mono text-[8px] text-content-dim/30 tracking-wider">
        STATUS // ACTIVE
      </div>
    </div>
  );
};
