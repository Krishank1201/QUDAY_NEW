import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';
import { useAnimationGate, usePrefersReducedMotion } from '../hooks/useAnimationGate';
import type { ThemeMode } from '../types';

// Safe CSS RGBA Color Parser to prevent invalid canvas stroke/fill color DOMExceptions
const toRgba = (color: string, alpha: number): string => {
  if (!color) return `rgba(6, 182, 212, ${alpha})`;
  if (color.startsWith('rgba')) {
    return color.replace(/rgba?\(([^)]+)\)/, (_, contents) => {
      const parts = contents.split(',').map((s: string) => s.trim());
      return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${alpha})`;
    });
  }
  if (color.startsWith('rgb')) {
    return color.replace(/rgb\(([^)]+)\)/, (_, contents) => {
      return `rgba(${contents}, ${alpha})`;
    });
  }
  if (color.startsWith('#')) {
    let hex = color.slice(1);
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    const r = parseInt(hex.slice(0, 2), 16) || 0;
    const g = parseInt(hex.slice(2, 4), 16) || 0;
    const b = parseInt(hex.slice(4, 6), 16) || 0;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return color;
};

// ─────────────────────────────────────────────────────────────────────────────
// QUANTUM ORBIT INDICATOR
// Atomic-orbital style metric card replacing plain progress rings
// ─────────────────────────────────────────────────────────────────────────────
interface QuantumOrbitProps {
  label: string;
  value: number;
  max: number;
  unit: string;
  color: string;
  glowColor: string;
  icon: string;
  displayValue?: string;
  glow?: boolean;
  isDark?: boolean;
}

export const QuantumOrbitIndicator: React.FC<QuantumOrbitProps> = ({
  label, value, max, unit, color, glowColor, icon, displayValue, glow = true, isDark = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const angleRef = useRef(0);
  const { shouldRender, shouldAnimate } = useAnimationGate(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldRender) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width = canvas.offsetWidth || 120;
    const H = canvas.height = canvas.offsetHeight || 120;
    const cx = W / 2, cy = H / 2;
    const pct = Math.min(1, Math.max(0, value / max));

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      angleRef.current += 0.018;
      const t = angleRef.current;

      // Orbital rings
      const orbits = [
        { r: Math.min(cx, cy) * 0.88, speed: 1, alpha: 0.18 },
        { r: Math.min(cx, cy) * 0.72, speed: -1.6, alpha: 0.25 },
        { r: Math.min(cx, cy) * 0.55, speed: 2.4, alpha: 0.35 },
      ];

      orbits.forEach(({ r, speed, alpha }) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = toRgba(glowColor, alpha);
        ctx.lineWidth = 0.7;
        ctx.stroke();

        // Orbiting photon node
        const px = cx + Math.cos(t * speed) * r;
        const py = cy + Math.sin(t * speed) * r;
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = glow ? 10 : 0;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Progress arc (outer)
      const outerR = Math.min(cx, cy) * 0.92;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.shadowColor = color;
      ctx.shadowBlur = glow ? 12 : 0;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Track arc
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(23,23,23,0.10)';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Central glow
      if (glow) {
        const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(cx, cy) * 0.35);
        grd.addColorStop(0, toRgba(glowColor, 0.22));
        grd.addColorStop(1, 'transparent');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(cx, cy) * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }

      if (shouldAnimate) animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [value, max, color, glowColor, glow, isDark, shouldAnimate, shouldRender]);

  return (
    <div className="flex flex-col items-center justify-center group relative">
      {/* Hex background glow */}
      {glow && (
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-[2rem]"
          style={{ background: `radial-gradient(circle at center, ${glowColor}15 0%, transparent 70%)` }}
        />
      )}
      <div className="relative w-28 h-28 mb-3">
        <canvas
          ref={canvasRef}
          className="w-full h-full"
          style={{ imageRendering: 'crisp-edges' }}
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <iconify-icon icon={icon} width="14" style={{ color }} />
          <span className="text-2xl font-mono font-black text-content-main tabular-nums leading-none mt-1">
            {displayValue ?? value.toFixed(1)}
          </span>
          <span className="text-[9px] font-mono text-content-sub uppercase tracking-widest">{unit}</span>
        </div>
      </div>
      <div className="text-[9px] font-mono uppercase tracking-[0.2em] text-content-dim text-center px-1 leading-tight">
        {label}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// QUANTUM WAVE RIBBON  – replaces static area chart
// ─────────────────────────────────────────────────────────────────────────────
interface WaveRibbonProps {
  data: number[];
  color?: string;
  glowColor?: string;
  height?: number;
}

export const QuantumWaveRibbon: React.FC<WaveRibbonProps> = ({
  data, color = '#06b6d4', glowColor = 'rgba(6,182,212,0.5)', height = 200,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const offsetRef = useRef(0);
  const { shouldRender, shouldAnimate } = useAnimationGate(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldRender) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let canvasW = canvas.offsetWidth || 600;
    let canvasH = height;
    const syncSize = () => {
      canvasW = canvas.offsetWidth || 600;
      canvasH = height;
      if (canvas.width !== canvasW) canvas.width = canvasW;
      if (canvas.height !== canvasH) canvas.height = canvasH;
    };
    syncSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(canvas);

    const draw = () => {
      const W = canvasW;
      const H = canvasH;
      ctx.clearRect(0, 0, W, H);
      offsetRef.current -= 1.2;
      const off = offsetRef.current;
      const mid = H / 2;
      const pts = data.length;
      const step = W / (pts - 1);

      // Compute y positions from data + wave modulation
      const ys = data.map((v, i) => {
        const norm = (v - Math.min(...data)) / (Math.max(...data) - Math.min(...data) + 1);
        const wave = Math.sin((i / pts) * Math.PI * 4 + off * 0.04) * 12 * (1 - norm);
        return mid - norm * (H * 0.42) + wave;
      });

      // Fill gradient under ribbon
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, toRgba(glowColor, 0.35));
      grad.addColorStop(0.6, toRgba(glowColor, 0.04));
      grad.addColorStop(1, 'transparent');

      ctx.beginPath();
      ctx.moveTo(0, mid);
      ys.forEach((y, i) => {
        if (i === 0) ctx.moveTo(0, y);
        else {
          const px = (i - 1) * step;
          const cpx = px + step / 2;
          ctx.bezierCurveTo(cpx, ys[i - 1], cpx, y, i * step, y);
        }
      });
      ctx.lineTo((pts - 1) * step, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Ribbon stroke
      ctx.beginPath();
      ys.forEach((y, i) => {
        if (i === 0) ctx.moveTo(0, y);
        else {
          const px = (i - 1) * step;
          const cpx = px + step / 2;
          ctx.bezierCurveTo(cpx, ys[i - 1], cpx, y, i * step, y);
        }
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Travelling energy pulses
      const numPulses = 4;
      for (let p = 0; p < numPulses; p++) {
        const phase = ((off * 0.6 + p * (pts / numPulses)) % pts + pts) % pts;
        const idx = Math.floor(phase);
        const frac = phase - idx;
        if (idx < pts - 1) {
          const px = idx * step + frac * step;
          const py = ys[idx] + (ys[idx + 1] - ys[idx]) * frac;
          const pgrd = ctx.createRadialGradient(px, py, 0, px, py, 18);
          pgrd.addColorStop(0, `${color}ff`);
          pgrd.addColorStop(0.4, `${color}88`);
          pgrd.addColorStop(1, 'transparent');
          ctx.fillStyle = pgrd;
          ctx.beginPath();
          ctx.arc(px, py, 18, 0, Math.PI * 2);
          ctx.fill();
          // Photon dot
          ctx.beginPath();
          ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fillStyle = '#fff';
          ctx.fill();
        }
      }

      if (shouldAnimate) animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animRef.current);
      ro?.disconnect();
    };
  }, [data, color, glowColor, height, shouldAnimate, shouldRender]);

  return <canvas ref={canvasRef} className="w-full" style={{ height }} />;
};

// ─────────────────────────────────────────────────────────────────────────────
// BLOCH SPHERE 3D  – replaces radar chart for polarization
// ─────────────────────────────────────────────────────────────────────────────
interface BlochSphereProps {
  theta?: number; // polar angle
  phi?: number;   // azimuthal angle
  live?: boolean;
}

export const BlochSphere3D: React.FC<BlochSphereProps> = ({ theta = 0.9, phi = 0.6, live = true }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const rotRef = useRef({ phi: phi, theta: theta, t: 0 });
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const { shouldRender, shouldAnimate } = useAnimationGate(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldRender) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const onMouseDown = (e: MouseEvent) => {
      dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      rotRef.current.phi += dx * 0.008;
      rotRef.current.theta = Math.max(0.05, Math.min(Math.PI - 0.05, rotRef.current.theta + dy * 0.008));
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      if (!shouldAnimate) draw();
    };
    const onMouseUp = () => { dragRef.current.active = false; };

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    const project = (x3: number, y3: number, z3: number, cx: number, cy: number, R: number) => {
      // Simple isometric projection with auto-rotation
      const rPhi = rotRef.current.phi;
      const rTheta = rotRef.current.theta;
      // Rotate around Y axis (phi), then tilt (theta)
      const x1 = Math.cos(rPhi) * x3 - Math.sin(rPhi) * z3;
      const z1 = Math.sin(rPhi) * x3 + Math.cos(rPhi) * z3;
      const y1 = Math.cos(rTheta) * y3 - Math.sin(rTheta) * z1;
      const z2 = Math.sin(rTheta) * y3 + Math.cos(rTheta) * z1;
      const scale = (z2 + R * 2.5) / (R * 2.5);
      return {
        x: cx + x1 * scale * R * 0.9,
        y: cy - y1 * scale * R * 0.9,
        z: z2,
      };
    };

    let canvasW = canvas.offsetWidth || 280;
    let canvasH = canvas.offsetHeight || 280;
    const syncSize = () => {
      canvasW = canvas.offsetWidth || 280;
      canvasH = canvas.offsetHeight || 280;
      if (canvas.width !== canvasW) canvas.width = canvasW;
      if (canvas.height !== canvasH) canvas.height = canvasH;
    };
    syncSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(canvas);

    const draw = () => {
      const W = canvasW;
      const H = canvasH;
      const cx = W / 2, cy = H / 2;
      const R = Math.min(cx, cy) * 0.75;
      ctx.clearRect(0, 0, W, H);

      if (shouldAnimate && live && !dragRef.current.active) {
        rotRef.current.phi += 0.005;
      }
      if (shouldAnimate) rotRef.current.t += 0.012;

      // Sphere wireframe – latitude circles
      const latLines = 6;
      for (let li = 1; li < latLines; li++) {
        const lat = (li / latLines) * Math.PI - Math.PI / 2;
        const r2 = Math.cos(lat) * R;
        const y3 = Math.sin(lat) * R;
        ctx.beginPath();
        for (let a = 0; a <= 360; a += 5) {
          const rad = (a * Math.PI) / 180;
          const x3 = Math.cos(rad) * r2;
          const z3 = Math.sin(rad) * r2;
          const p = project(x3, y3, z3, cx, cy, R);
          if (a === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = 'rgba(6,182,212,0.18)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // Longitude lines
      const lonLines = 8;
      for (let lo = 0; lo < lonLines; lo++) {
        const lon = (lo / lonLines) * Math.PI;
        ctx.beginPath();
        for (let a = 0; a <= 180; a += 5) {
          const lat = ((a - 90) * Math.PI) / 180;
          const x3 = Math.cos(lat) * Math.cos(lon) * R;
          const z3 = Math.cos(lat) * Math.sin(lon) * R;
          const y3 = Math.sin(lat) * R;
          const p = project(x3, y3, z3, cx, cy, R);
          if (a === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = 'rgba(6,182,212,0.10)';
        ctx.stroke();
        // Mirror
        ctx.beginPath();
        for (let a = 0; a <= 180; a += 5) {
          const lat = ((a - 90) * Math.PI) / 180;
          const x3 = Math.cos(lat) * Math.cos(lon + Math.PI) * R;
          const z3 = Math.cos(lat) * Math.sin(lon + Math.PI) * R;
          const y3 = Math.sin(lat) * R;
          const p = project(x3, y3, z3, cx, cy, R);
          if (a === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = 'rgba(6,182,212,0.07)';
        ctx.stroke();
      }

      // Equator circle – brighter
      ctx.beginPath();
      for (let a = 0; a <= 360; a += 4) {
        const rad = (a * Math.PI) / 180;
        const p = project(Math.cos(rad) * R, 0, Math.sin(rad) * R, cx, cy, R);
        if (a === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = 'rgba(6,182,212,0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Axes
      const drawAxis = (x3: number, y3: number, z3: number, label: string, col: string) => {
        const p = project(x3 * R, y3 * R, z3 * R, cx, cy, R);
        const pn = project(-x3 * R * 0.5, -y3 * R * 0.5, -z3 * R * 0.5, cx, cy, R);
        ctx.beginPath();
        ctx.moveTo(pn.x, pn.y);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = `${col}66`;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.fillStyle = col;
        ctx.font = 'bold 11px monospace';
        ctx.fillText(label, p.x + 5, p.y - 3);
      };

      drawAxis(0, 1, 0, '|0⟩ (H)', '#38bdf8');
      drawAxis(0, -1, 0, '|1⟩ (V)', '#f472b6');
      drawAxis(1, 0, 0, '|+⟩ (D)', '#34d399');
      drawAxis(-1, 0, 0, '|−⟩ (A)', '#fb923c');
      drawAxis(0, 0, 1, '|R⟩', '#a78bfa');
      drawAxis(0, 0, -1, '|L⟩', '#fbbf24');

      // Live state vector (slowly precessing)
      const liveTheta = rotRef.current.theta + Math.sin(rotRef.current.t * 0.3) * 0.15;
      const livePhi2 = rotRef.current.t * 0.4;
      const sx = Math.sin(liveTheta) * Math.cos(livePhi2);
      const sy = Math.cos(liveTheta);
      const sz = Math.sin(liveTheta) * Math.sin(livePhi2);
      const sp = project(sx * R, sy * R, sz * R, cx, cy, R);

      // State vector line
      const orig = project(0, 0, 0, cx, cy, R);
      ctx.beginPath();
      ctx.moveTo(orig.x, orig.y);
      ctx.lineTo(sp.x, sp.y);
      const vecGrad = ctx.createLinearGradient(orig.x, orig.y, sp.x, sp.y);
      vecGrad.addColorStop(0, 'rgba(168,85,247,0.3)');
      vecGrad.addColorStop(1, 'rgba(168,85,247,1)');
      ctx.strokeStyle = vecGrad;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Tip
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#a855f7';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Projection on equator plane
      const spEq = project(sx * R, 0, sz * R, cx, cy, R);
      ctx.beginPath();
      ctx.setLineDash([3, 4]);
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(spEq.x, spEq.y);
      ctx.moveTo(orig.x, orig.y);
      ctx.lineTo(spEq.x, spEq.y);
      ctx.strokeStyle = 'rgba(168,85,247,0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);

      // Center dot
      ctx.beginPath();
      ctx.arc(orig.x, orig.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#06b6d4';
      ctx.fill();

      if (shouldAnimate) animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animRef.current);
      ro?.disconnect();
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [live, shouldAnimate, shouldRender]);

  return (
    <div className="relative w-full h-full" style={{ cursor: 'grab' }}>
      <canvas ref={canvasRef} className="w-full h-full" />
      <div className="absolute bottom-3 left-3 text-[8px] font-mono text-slate-600 uppercase tracking-widest">
        Drag to rotate · Live |ψ⟩ precession
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// PHOTON DENSITY COINCIDENCE  – replaces area chart
// ─────────────────────────────────────────────────────────────────────────────
interface PhotonDensityProps {
  coincidences: number; // current count rate (pairs/s)
}

export const PhotonDensityViz: React.FC<PhotonDensityProps> = ({ coincidences }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const { shouldRender, shouldAnimate } = useAnimationGate(canvasRef);

  type Photon = {
    x: number; y: number; vx: number; vy: number;
    life: number; maxLife: number; r: number; burst: boolean;
  };
  const photonsRef = useRef<Photon[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldRender) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spawnRate = Math.max(1, Math.round(coincidences / 1000));

    const draw = () => {
      const W = canvas.width = canvas.offsetWidth || 400;
      const H = canvas.height = canvas.offsetHeight || 200;
      ctx.clearRect(0, 0, W, H);

      // Spawn new photons
      for (let i = 0; i < spawnRate; i++) {
        photonsRef.current.push({
          x: Math.random() * W,
          y: H + 5,
          vx: (Math.random() - 0.5) * 2.5,
          vy: -(1 + Math.random() * 3),
          life: 0,
          maxLife: 40 + Math.random() * 60,
          r: 1.5 + Math.random() * 2.5,
          burst: Math.random() < 0.08,
        });
      }

      // Update & draw
      photonsRef.current = photonsRef.current.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life++;
        if (p.life > p.maxLife || p.y < -10) return false;

        const alpha = (1 - p.life / p.maxLife) * 0.9;
        if (p.burst) {
          // Photon pair burst
          const br = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
          br.addColorStop(0, `rgba(251,191,36,${alpha})`);
          br.addColorStop(0.4, `rgba(245,158,11,${alpha * 0.6})`);
          br.addColorStop(1, 'transparent');
          ctx.fillStyle = br;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Normal photon
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(6,182,212,${alpha})`;
          ctx.shadowColor = 'rgba(6,182,212,0.8)';
          ctx.shadowBlur = 6;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        return true;
      });

      // Clamp pool size
      if (photonsRef.current.length > 600) {
        photonsRef.current = photonsRef.current.slice(-600);
      }

      // Grid heatmap gradient underlay
      const hGrad = ctx.createLinearGradient(0, H, 0, 0);
      const density = Math.min(1, coincidences / 8000);
      hGrad.addColorStop(0, `rgba(6,182,212,${density * 0.12})`);
      hGrad.addColorStop(0.5, `rgba(14,165,233,${density * 0.05})`);
      hGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = hGrad;
      ctx.fillRect(0, 0, W, H);

      // Rate readout
      ctx.fillStyle = 'rgba(6,182,212,0.85)';
      ctx.font = '600 11px monospace';
      ctx.fillText(`${Math.round(coincidences).toLocaleString()} pairs/s`, 12, 20);

      if (shouldAnimate) animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [coincidences, shouldAnimate, shouldRender]);

  return <canvas ref={canvasRef} className="w-full h-full" />;
};

// ─────────────────────────────────────────────────────────────────────────────
// QUANTUM INTERFERENCE OSCILLOSCOPE  – replaces basic heralding line chart
// ─────────────────────────────────────────────────────────────────────────────
interface InterferenceWaveProps {
  localEff: number;   // heralding efficiency (0‒4)
  remoteEff: number;
  phaseShift?: number; // in radians
}

export const QuantumInterferenceOscilloscope: React.FC<InterferenceWaveProps> = ({
  localEff, remoteEff, phaseShift = 0.8,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const tRef = useRef(0);
  const { shouldRender, shouldAnimate } = useAnimationGate(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldRender) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const W = canvas.width = canvas.offsetWidth || 500;
      const H = canvas.height = canvas.offsetHeight || 200;
      ctx.clearRect(0, 0, W, H);
      if (shouldAnimate) tRef.current += 0.025;
      const t = tRef.current;

      // Oscilloscope grid
      ctx.strokeStyle = 'rgba(56,189,248,0.08)';
      ctx.lineWidth = 0.7;
      for (let gx = 0; gx < W; gx += W / 10) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
      }
      for (let gy = 0; gy < H; gy += H / 6) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
      }

      const drawWave = (amp: number, speed: number, phase: number, col: string, label: string) => {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 2) {
          const freq = 4;
          const y = H / 2 - amp * (H * 0.2) *
            (Math.sin((x / W) * Math.PI * freq * 2 + t * speed + phase) +
             0.3 * Math.sin((x / W) * Math.PI * freq * 4 + t * speed * 1.7 + phase));
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.shadowColor = col;
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.shadowBlur = 0;
        // Label
        ctx.fillStyle = col;
        ctx.font = '9px monospace';
        ctx.fillText(label, 6, H / 2 - amp * H * 0.2 - 5);
      };

      const drawInterference = (amp1: number, amp2: number, phase: number, speed: number) => {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 2) {
          const freq = 4;
          const w1 = amp1 * Math.sin((x / W) * Math.PI * freq * 2 + t * speed);
          const w2 = amp2 * Math.sin((x / W) * Math.PI * freq * 2 + t * speed + phase);
          const y = H / 2 - (w1 + w2) * H * 0.1;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        // Visibility colour based on interference
        const visibility = Math.abs(amp1 - amp2) < 0.5 ? '#34d399' : '#f97316';
        ctx.strokeStyle = visibility + 'aa';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      };

      drawWave(localEff / 4, 1.2, 0, '#3b82f6', 'LOCAL');
      drawWave(remoteEff / 4, 1.2, phaseShift, '#eab308', 'REMOTE');
      drawInterference(localEff / 4, remoteEff / 4, phaseShift, 1.2);

      // Phase shift readout
      const vis = (2 * Math.sqrt(localEff * remoteEff)) / (localEff + remoteEff + 0.001);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.fillText(`Δφ = ${phaseShift.toFixed(2)} rad  |  V = ${(vis * 100).toFixed(1)}%`, 6, H - 6);

      if (shouldAnimate) animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [localEff, remoteEff, phaseShift, shouldAnimate, shouldRender]);

  return <canvas ref={canvasRef} className="w-full h-full" />;
};

// ─────────────────────────────────────────────────────────────────────────────
// QUANTUM ENTANGLEMENT NETWORK  – new topology visualizer
// ─────────────────────────────────────────────────────────────────────────────
interface QNetNode {
  id: string;
  label: string;
  sub: string;
  fidelity: number;
  qber: number;
  loss: number;
}

interface EntanglementNetworkProps {
  nodes: QNetNode[];
  theme?: ThemeMode;
}

export const EntanglementNetwork: React.FC<EntanglementNetworkProps> = ({ nodes, theme = 'night' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const tRef = useRef(0);
  const isLight = theme === 'day';
  const { shouldRender, shouldAnimate } = useAnimationGate(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldRender) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const W = canvas.width = canvas.offsetWidth || 500;
      const H = canvas.height = canvas.offsetHeight || 300;
      ctx.clearRect(0, 0, W, H);
      if (shouldAnimate) tRef.current += 0.02;
      const t = tRef.current;

      // Place nodes
      const positions = nodes.map((_, i) => ({
        x: W * (0.15 + (i / (nodes.length - 1)) * 0.7),
        y: H / 2 + Math.sin(i * Math.PI / (nodes.length - 1)) * H * 0.2,
      }));

      // Draw entanglement links
      for (let i = 0; i < nodes.length - 1; i++) {
        const pa = positions[i];
        const pb = positions[i + 1];
        const fid = (nodes[i].fidelity + nodes[i + 1].fidelity) / 2 / 100;

        // Beam gradient
        const lg = ctx.createLinearGradient(pa.x, pa.y, pb.x, pb.y);
        lg.addColorStop(0, `rgba(168,85,247,${fid * 0.8})`);
        lg.addColorStop(0.5, `rgba(6,182,212,${fid * 0.9})`);
        lg.addColorStop(1, `rgba(168,85,247,${fid * 0.8})`);

        // Thick glow beam
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = lg;
        ctx.lineWidth = fid * 8 + 1;
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 18 * fid;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Thin core
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = `rgba(255,255,255,${fid * 0.25})`;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Travelling photon packets
        for (let p = 0; p < 3; p++) {
          const phase = ((t * 0.8 + p / 3) % 1 + 1) % 1;
          const px = pa.x + (pb.x - pa.x) * phase;
          const py = pa.y + (pb.y - pa.y) * phase;
          const pr = ctx.createRadialGradient(px, py, 0, px, py, 10);
          pr.addColorStop(0, 'rgba(255,255,255,0.9)');
          pr.addColorStop(0.4, 'rgba(6,182,212,0.6)');
          pr.addColorStop(1, 'transparent');
          ctx.fillStyle = pr;
          ctx.beginPath();
          ctx.arc(px, py, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw nodes
      nodes.forEach((node, i) => {
        const { x, y } = positions[i];
        const isHovered = hoveredNode === node.id;
        const pulse = 1 + Math.sin(t * 2 + i) * 0.12;

        // Outer glow ring
        const gr = ctx.createRadialGradient(x, y, 0, x, y, 35 * pulse);
        gr.addColorStop(0, 'rgba(6,182,212,0.25)');
        gr.addColorStop(0.5, 'rgba(168,85,247,0.1)');
        gr.addColorStop(1, 'transparent');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(x, y, 35 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Node circle
        ctx.beginPath();
        ctx.arc(x, y, 20, 0, Math.PI * 2);
        ctx.fillStyle = isLight ? 'rgba(255,255,255,0.95)' : '#0f172a';
        ctx.fill();
        ctx.strokeStyle = isHovered ? '#06b6d4' : (isLight ? 'rgba(249,115,22,0.7)' : 'rgba(168,85,247,0.7)');
        ctx.lineWidth = isHovered ? 2.5 : 1.5;
        ctx.shadowColor = isHovered ? '#06b6d4' : (isLight ? '#f97316' : '#a855f7');
        ctx.shadowBlur = isHovered ? 20 : 10;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Inner dot
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#06b6d4';
        ctx.fill();

        // Label
        ctx.fillStyle = isLight ? '#0f172a' : '#e2e8f0';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(node.label, x, y + 34);
        ctx.fillStyle = isLight ? '#64748b' : '#64748b';
        ctx.font = '8px monospace';
        ctx.fillText(node.sub, x, y + 44);

        if (isHovered) {
          // Tooltip box
          const bx = x - 60, by = y - 80;
          ctx.fillStyle = isLight ? 'rgba(255,255,255,0.97)' : 'rgba(2,6,23,0.92)';
          ctx.strokeStyle = isLight ? '#f97316' : '#a855f7';
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(bx, by, 120, 72, 6);
          } else {
            ctx.rect(bx, by, 120, 72);
          }
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isLight ? '#f97316' : '#06b6d4';
          ctx.font = 'bold 9px monospace';
          ctx.fillText(node.label, x, by + 14);
          ctx.fillStyle = isLight ? '#334155' : '#94a3b8';
          ctx.font = '8px monospace';
          ctx.fillText(`Fidelity: ${node.fidelity.toFixed(1)}%`, x, by + 28);
          ctx.fillText(`QBER: ${node.qber.toFixed(2)}%`, x, by + 40);
          ctx.fillText(`Loss: ${node.loss.toFixed(2)} dB`, x, by + 52);
        }
      });

      ctx.textAlign = 'left';
      if (shouldAnimate) animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [nodes, hoveredNode, isLight, shouldAnimate, shouldRender]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const W = canvas.offsetWidth;
    const H = canvas.offsetHeight;

    const found = nodes.findIndex((_, i) => {
      const x = W * (0.15 + (i / (nodes.length - 1)) * 0.7);
      const y = H / 2 + Math.sin(i * Math.PI / (nodes.length - 1)) * H * 0.2;
      return Math.hypot(mx - x, my - y) < 24;
    });

    setHoveredNode(found >= 0 ? nodes[found].id : null);
  }, [nodes]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full cursor-pointer"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoveredNode(null)}
    />
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// QUANTUM STATE LIFECYCLE  – animated state progression bar
// ─────────────────────────────────────────────────────────────────────────────
export const QuantumStateLifecycle: React.FC = () => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const steps = [
    { label: '|0⟩ Ground', sub: 'Initialization', color: '#64748b' },
    { label: '|+⟩ Superpos.', sub: 'H-Gate Applied', color: '#a78bfa' },
    { label: '|Φ⁺⟩ Entangled', sub: 'Bell State Gen.', color: '#06b6d4' },
    { label: 'QChannel', sub: 'Fiber / Satellite', color: '#34d399' },
    { label: 'BSM', sub: 'Bell Measurement', color: '#f59e0b' },
    { label: '🔑 Secret Key', sub: 'Privacy Amplif.', color: '#10b981' },
  ];
  const stepCount = steps.length;
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const id = setInterval(() => setActiveStep(s => (s + 1) % stepCount), 1500);
    return () => clearInterval(id);
  }, [prefersReducedMotion, stepCount]);

  return (
    <div className="flex items-center justify-between w-full gap-1 relative">
      {steps.map((step, i) => (
        <React.Fragment key={i}>
          <div className="flex flex-col items-center gap-1 min-w-0">
            <motion.div
              className="w-10 h-10 rounded-full flex items-center justify-center text-[10px] font-mono font-black border"
              animate={{
                borderColor: i <= activeStep ? step.color : 'rgba(51,65,85,0.5)',
                backgroundColor: i === activeStep ? toRgba(step.color, 0.15) : 'rgba(15,23,42,0.8)',
                boxShadow: i === activeStep ? `0 0 16px ${toRgba(step.color, 0.5)}` : 'none',
                scale: i === activeStep ? 1.15 : 1,
              }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.4 }}
              style={{ color: i <= activeStep ? step.color : '#475569' }}
            >
              {i + 1}
            </motion.div>
            <span className="text-[8px] font-mono text-center leading-tight"
              style={{ color: i <= activeStep ? step.color : '#475569' }}>
              {step.label}
            </span>
            <span className="text-[7px] text-slate-600 text-center hidden lg:block">{step.sub}</span>
          </div>
          {i < steps.length - 1 && (
            <motion.div
              className="flex-1 h-px"
              animate={{
                backgroundColor: i < activeStep ? step.color : 'rgba(51,65,85,0.4)',
                opacity: i < activeStep ? 1 : 0.3,
              }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.4 }}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};
