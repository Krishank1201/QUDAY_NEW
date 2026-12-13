import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useCanvasLoop } from '../hooks/useCanvasLifecycle';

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
}

export const QuantumOrbitIndicator: React.FC<QuantumOrbitProps> = React.memo(({
  label, value, max, unit, color, glowColor, icon, displayValue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const angleRef = useRef(0);
  const valueRef = useRef(value);
  const maxRef = useRef(max);
  valueRef.current = value;
  maxRef.current = max;

  const gradCacheRef = useRef<{ w: number; h: number; glowColor: string; grd: CanvasGradient } | null>(null);

  useCanvasLoop(
    canvasRef,
    ({ ctx, width: W, height: H, isReducedMotion }) => {
      if (!isReducedMotion) angleRef.current += 0.018;
      const t = angleRef.current;
      const cx = W / 2;
      const cy = H / 2;
      const minHalf = Math.min(cx, cy);
      const pct = Math.min(1, Math.max(0, valueRef.current / maxRef.current));

      ctx.clearRect(0, 0, W, H);

      const orbits = [
        { r: minHalf * 0.88, speed: 1, alpha: 0.18 },
        { r: minHalf * 0.72, speed: -1.6, alpha: 0.25 },
        { r: minHalf * 0.55, speed: 2.4, alpha: 0.35 },
      ];

      for (let i = 0; i < orbits.length; i++) {
        const { r, speed, alpha } = orbits[i];
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = toRgba(glowColor, alpha);
        ctx.lineWidth = 0.7;
        ctx.stroke();

        const px = cx + Math.cos(t * speed) * r;
        const py = cy + Math.sin(t * speed) * r;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = toRgba(color, 0.22);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }

      // Track arc
      const outerR = minHalf * 0.92;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Progress arc (soft glow under-stroke + crisp arc)
      const endAngle = -Math.PI / 2 + pct * Math.PI * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, -Math.PI / 2, endAngle);
      ctx.strokeStyle = toRgba(color, 0.25);
      ctx.lineWidth = 7.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, outerR, -Math.PI / 2, endAngle);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Central glow (cached per size/glowColor)
      let cached = gradCacheRef.current;
      if (!cached || cached.w !== W || cached.h !== H || cached.glowColor !== glowColor) {
        const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, minHalf * 0.35);
        grd.addColorStop(0, toRgba(glowColor, 0.22));
        grd.addColorStop(1, 'transparent');
        cached = { w: W, h: H, glowColor, grd };
        gradCacheRef.current = cached;
      }
      ctx.fillStyle = cached.grd;
      ctx.beginPath();
      ctx.arc(cx, cy, minHalf * 0.35, 0, Math.PI * 2);
      ctx.fill();
    },
    { defaultWidth: 120, defaultHeight: 120, deps: [color, glowColor] }
  );

  return (
    <div className="flex flex-col items-center justify-center group relative">
      {/* Hex background glow */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-[2rem]"
        style={{ background: `radial-gradient(circle at center, ${glowColor}15 0%, transparent 70%)` }}
      />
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
});

// ─────────────────────────────────────────────────────────────────────────────
// QUANTUM WAVE RIBBON  – replaces static area chart
// ─────────────────────────────────────────────────────────────────────────────
interface WaveRibbonProps {
  data: number[];
  color?: string;
  glowColor?: string;
  height?: number;
}

export const QuantumWaveRibbon: React.FC<WaveRibbonProps> = React.memo(({
  data, color = '#06b6d4', glowColor = 'rgba(6,182,212,0.5)', height = 200,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offsetRef = useRef(0);
  const dataRef = useRef(data);
  dataRef.current = data;
  const gradCacheRef = useRef<{ h: number; glowColor: string; grad: CanvasGradient } | null>(null);

  useCanvasLoop(
    canvasRef,
    ({ ctx, width: W, height: H, isReducedMotion }) => {
      const currentData = dataRef.current;
      ctx.clearRect(0, 0, W, H);
      if (!isReducedMotion) offsetRef.current -= 1.2;
      const off = offsetRef.current;
      const mid = H / 2;
      const pts = currentData.length;
      if (pts < 2) return;

      const step = W / (pts - 1);
      const minVal = Math.min(...currentData);
      const maxVal = Math.max(...currentData);
      const span = maxVal - minVal + 1;

      const ys = new Array<number>(pts);
      for (let i = 0; i < pts; i++) {
        const norm = (currentData[i] - minVal) / span;
        const wave = Math.sin((i / pts) * Math.PI * 4 + off * 0.04) * 12 * (1 - norm);
        ys[i] = mid - norm * (H * 0.42) + wave;
      }

      let cached = gradCacheRef.current;
      if (!cached || cached.h !== H || cached.glowColor !== glowColor) {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, toRgba(glowColor, 0.35));
        grad.addColorStop(0.6, toRgba(glowColor, 0.04));
        grad.addColorStop(1, 'transparent');
        cached = { h: H, glowColor, grad };
        gradCacheRef.current = cached;
      }

      ctx.beginPath();
      ctx.moveTo(0, ys[0]);
      for (let i = 1; i < pts; i++) {
        const px = (i - 1) * step;
        const cpx = px + step / 2;
        ctx.bezierCurveTo(cpx, ys[i - 1], cpx, ys[i], i * step, ys[i]);
      }

      // Soft glow under-stroke + crisp ribbon stroke
      ctx.strokeStyle = toRgba(color, 0.22);
      ctx.lineWidth = 7;
      ctx.stroke();

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Fill area under ribbon
      ctx.lineTo((pts - 1) * step, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fillStyle = cached.grad;
      ctx.fill();

      // Travelling energy pulses (halo + core, no per-frame radial gradient)
      const numPulses = 4;
      const haloOuter = toRgba(color, 0.16);
      const haloInner = toRgba(color, 0.42);
      for (let p = 0; p < numPulses; p++) {
        const phase = ((off * 0.6 + p * (pts / numPulses)) % pts + pts) % pts;
        const idx = Math.floor(phase);
        const frac = phase - idx;
        if (idx < pts - 1) {
          const px = idx * step + frac * step;
          const py = ys[idx] + (ys[idx + 1] - ys[idx]) * frac;
          ctx.beginPath();
          ctx.arc(px, py, 14, 0, Math.PI * 2);
          ctx.fillStyle = haloOuter;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px, py, 7, 0, Math.PI * 2);
          ctx.fillStyle = haloInner;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fillStyle = '#fff';
          ctx.fill();
        }
      }
    },
    { defaultWidth: 600, defaultHeight: height, deps: [color, glowColor, height] }
  );

  return <canvas ref={canvasRef} className="w-full" style={{ height }} />;
});

// ─────────────────────────────────────────────────────────────────────────────
// BLOCH SPHERE 3D  – replaces radar chart for polarization
// ─────────────────────────────────────────────────────────────────────────────
interface BlochSphereProps {
  theta?: number; // polar angle
  phi?: number;   // azimuthal angle
  live?: boolean;
}

export const BlochSphere3D: React.FC<BlochSphereProps> = React.memo(({ theta = 0.9, phi = 0.6, live = true }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotRef = useRef({ phi: phi, theta: theta, t: 0 });
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const liveRef = useRef(live);
  liveRef.current = live;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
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
    };
    const onMouseUp = () => { dragRef.current.active = false; };

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  useCanvasLoop(
    canvasRef,
    ({ ctx, width: W, height: H, isReducedMotion }) => {
      const cx = W / 2, cy = H / 2;
      const R = Math.min(cx, cy) * 0.75;
      ctx.clearRect(0, 0, W, H);

      const rPhi = rotRef.current.phi;
      const rTheta = rotRef.current.theta;
      const cosPhi = Math.cos(rPhi);
      const sinPhi = Math.sin(rPhi);
      const cosTheta = Math.cos(rTheta);
      const sinTheta = Math.sin(rTheta);

      const project = (x3: number, y3: number, z3: number) => {
        const x1 = cosPhi * x3 - sinPhi * z3;
        const z1 = sinPhi * x3 + cosPhi * z3;
        const y1 = cosTheta * y3 - sinTheta * z1;
        const z2 = sinTheta * y3 + cosTheta * z1;
        const scale = (z2 + R * 2.5) / (R * 2.5);
        return {
          x: cx + x1 * scale * R * 0.9,
          y: cy - y1 * scale * R * 0.9,
        };
      };

      if (!isReducedMotion && liveRef.current && !dragRef.current.active) {
        rotRef.current.phi += 0.005;
      }
      if (!isReducedMotion) {
        rotRef.current.t += 0.012;
      }

      // Latitude circles
      const latLines = 6;
      ctx.strokeStyle = 'rgba(6,182,212,0.18)';
      ctx.lineWidth = 0.8;
      for (let li = 1; li < latLines; li++) {
        const lat = (li / latLines) * Math.PI - Math.PI / 2;
        const r2 = Math.cos(lat) * R;
        const y3 = Math.sin(lat) * R;
        ctx.beginPath();
        for (let a = 0; a <= 360; a += 10) {
          const rad = (a * Math.PI) / 180;
          const p = project(Math.cos(rad) * r2, y3, Math.sin(rad) * r2);
          if (a === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      // Longitude lines
      const lonLines = 8;
      for (let lo = 0; lo < lonLines; lo++) {
        const lon = (lo / lonLines) * Math.PI;
        const cosLon = Math.cos(lon);
        const sinLon = Math.sin(lon);
        ctx.beginPath();
        for (let a = 0; a <= 180; a += 10) {
          const lat = ((a - 90) * Math.PI) / 180;
          const cosLat = Math.cos(lat);
          const p = project(cosLat * cosLon * R, Math.sin(lat) * R, cosLat * sinLon * R);
          if (a === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = 'rgba(6,182,212,0.10)';
        ctx.stroke();

        ctx.beginPath();
        for (let a = 0; a <= 180; a += 10) {
          const lat = ((a - 90) * Math.PI) / 180;
          const cosLat = Math.cos(lat);
          const p = project(-cosLat * cosLon * R, Math.sin(lat) * R, -cosLat * sinLon * R);
          if (a === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = 'rgba(6,182,212,0.07)';
        ctx.stroke();
      }

      // Equator circle
      ctx.beginPath();
      for (let a = 0; a <= 360; a += 6) {
        const rad = (a * Math.PI) / 180;
        const p = project(Math.cos(rad) * R, 0, Math.sin(rad) * R);
        if (a === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = 'rgba(6,182,212,0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Axes
      const drawAxis = (x3: number, y3: number, z3: number, label: string, col: string) => {
        const p = project(x3 * R, y3 * R, z3 * R);
        const pn = project(-x3 * R * 0.5, -y3 * R * 0.5, -z3 * R * 0.5);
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

      // Live state vector
      const liveTheta = rTheta + Math.sin(rotRef.current.t * 0.3) * 0.15;
      const livePhi2 = rotRef.current.t * 0.4;
      const sx = Math.sin(liveTheta) * Math.cos(livePhi2);
      const sy = Math.cos(liveTheta);
      const sz = Math.sin(liveTheta) * Math.sin(livePhi2);
      const sp = project(sx * R, sy * R, sz * R);
      const orig = project(0, 0, 0);

      ctx.beginPath();
      ctx.moveTo(orig.x, orig.y);
      ctx.lineTo(sp.x, sp.y);
      ctx.strokeStyle = 'rgba(168,85,247,0.28)';
      ctx.lineWidth = 6;
      ctx.stroke();

      const vecGrad = ctx.createLinearGradient(orig.x, orig.y, sp.x, sp.y);
      vecGrad.addColorStop(0, 'rgba(168,85,247,0.3)');
      vecGrad.addColorStop(1, 'rgba(168,85,247,1)');
      ctx.beginPath();
      ctx.moveTo(orig.x, orig.y);
      ctx.lineTo(sp.x, sp.y);
      ctx.strokeStyle = vecGrad;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Tip halo + dot
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(168,85,247,0.24)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#a855f7';
      ctx.fill();

      // Projection on equator plane
      const spEq = project(sx * R, 0, sz * R);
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

      ctx.beginPath();
      ctx.arc(orig.x, orig.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#06b6d4';
      ctx.fill();
    },
    { defaultWidth: 280, defaultHeight: 280, deps: [] }
  );

  return (
    <div className="relative w-full h-full" style={{ cursor: 'grab' }}>
      <canvas ref={canvasRef} className="w-full h-full" />
      <div className="absolute bottom-3 left-3 text-[8px] font-mono text-slate-600 uppercase tracking-widest">
        Drag to rotate · Live |ψ⟩ precession
      </div>
    </div>
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// PHOTON DENSITY COINCIDENCE  – replaces area chart
// ─────────────────────────────────────────────────────────────────────────────
interface PhotonDensityProps {
  coincidences: number; // current count rate (pairs/s)
}

export const PhotonDensityViz: React.FC<PhotonDensityProps> = React.memo(({ coincidences }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coincidencesRef = useRef(coincidences);
  coincidencesRef.current = coincidences;

  type Photon = {
    x: number; y: number; vx: number; vy: number;
    life: number; maxLife: number; r: number; burst: boolean;
  };
  const photonsRef = useRef<Photon[]>([]);

  useCanvasLoop(
    canvasRef,
    ({ ctx, width: W, height: H, isReducedMotion, isMobile }) => {
      const currentCoincidences = coincidencesRef.current;
      const maxPool = isMobile ? 250 : 450;
      const spawnRate = isReducedMotion ? 0 : Math.max(1, Math.round(currentCoincidences / (isMobile ? 1600 : 1000)));
      ctx.clearRect(0, 0, W, H);

      const photons = photonsRef.current;
      for (let i = 0; i < spawnRate; i++) {
        photons.push({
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

      // Update & draw in place (zero per-particle shadowBlur or createRadialGradient)
      for (let i = photons.length - 1; i >= 0; i--) {
        const p = photons[i];
        if (!isReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          p.life++;
        }
        if (p.life > p.maxLife || p.y < -10) {
          photons.splice(i, 1);
          continue;
        }

        const alpha = (1 - p.life / p.maxLife) * 0.9;
        if (p.burst) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 4.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(245,158,11,${alpha * 0.18})`;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.0, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(251,191,36,${alpha * 0.85})`;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.1, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(6,182,212,${alpha * 0.20})`;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(6,182,212,${alpha})`;
          ctx.fill();
        }
      }

      if (photons.length > maxPool) {
        photons.splice(0, photons.length - maxPool);
      }

      const hGrad = ctx.createLinearGradient(0, H, 0, 0);
      const density = Math.min(1, currentCoincidences / 8000);
      hGrad.addColorStop(0, `rgba(6,182,212,${density * 0.12})`);
      hGrad.addColorStop(0.5, `rgba(14,165,233,${density * 0.05})`);
      hGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = hGrad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(6,182,212,0.85)';
      ctx.font = '600 11px monospace';
      ctx.fillText(`${Math.round(currentCoincidences).toLocaleString()} pairs/s`, 12, 20);
    },
    { defaultWidth: 400, defaultHeight: 200, deps: [] }
  );

  return <canvas ref={canvasRef} className="w-full h-full" />;
});

// ─────────────────────────────────────────────────────────────────────────────
// QUANTUM INTERFERENCE OSCILLOSCOPE  – replaces basic heralding line chart
// ─────────────────────────────────────────────────────────────────────────────
interface InterferenceWaveProps {
  localEff: number;   // heralding efficiency (0‒4)
  remoteEff: number;
  phaseShift?: number; // in radians
}

export const QuantumInterferenceOscilloscope: React.FC<InterferenceWaveProps> = React.memo(({
  localEff, remoteEff, phaseShift = 0.8,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tRef = useRef(0);
  const propsRef = useRef({ localEff, remoteEff, phaseShift });
  propsRef.current = { localEff, remoteEff, phaseShift };

  useCanvasLoop(
    canvasRef,
    ({ ctx, width: W, height: H, isReducedMotion }) => {
      const { localEff: curLocal, remoteEff: curRemote, phaseShift: curPhase } = propsRef.current;
      ctx.clearRect(0, 0, W, H);
      if (!isReducedMotion) tRef.current += 0.025;
      const t = tRef.current;

      // Oscilloscope grid
      ctx.strokeStyle = 'rgba(56,189,248,0.08)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let gx = 0; gx < W; gx += W / 10) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
      }
      for (let gy = 0; gy < H; gy += H / 6) {
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
      }
      ctx.stroke();

      const drawWave = (amp: number, speed: number, phase: number, col: string, label: string) => {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 3) {
          const freq = 4;
          const y = H / 2 - amp * (H * 0.2) *
            (Math.sin((x / W) * Math.PI * freq * 2 + t * speed + phase) +
             0.3 * Math.sin((x / W) * Math.PI * freq * 4 + t * speed * 1.7 + phase));
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `${col}33`;
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.font = '9px monospace';
        ctx.fillText(label, 6, H / 2 - amp * H * 0.2 - 5);
      };

      const drawInterference = (amp1: number, amp2: number, phase: number, speed: number) => {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 3) {
          const freq = 4;
          const w1 = amp1 * Math.sin((x / W) * Math.PI * freq * 2 + t * speed);
          const w2 = amp2 * Math.sin((x / W) * Math.PI * freq * 2 + t * speed + phase);
          const y = H / 2 - (w1 + w2) * H * 0.1;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const visibility = Math.abs(amp1 - amp2) < 0.5 ? '#34d399' : '#f97316';
        ctx.strokeStyle = visibility + 'aa';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      };

      drawWave(curLocal / 4, 1.2, 0, '#3b82f6', 'LOCAL');
      drawWave(curRemote / 4, 1.2, curPhase, '#eab308', 'REMOTE');
      drawInterference(curLocal / 4, curRemote / 4, curPhase, 1.2);

      const vis = (2 * Math.sqrt(curLocal * curRemote)) / (curLocal + curRemote + 0.001);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.fillText(`Δφ = ${curPhase.toFixed(2)} rad  |  V = ${(vis * 100).toFixed(1)}%`, 6, H - 6);
    },
    { defaultWidth: 500, defaultHeight: 200, deps: [] }
  );

  return <canvas ref={canvasRef} className="w-full h-full" />;
});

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
  theme?: 'uv' | 'ir';
}

export const EntanglementNetwork: React.FC<EntanglementNetworkProps> = React.memo(({ nodes, theme = 'uv' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredNodeRef = useRef<string | null>(null);
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const tRef = useRef(0);
  const isLight = theme === 'ir';

  useCanvasLoop(
    canvasRef,
    ({ ctx, width: W, height: H, isReducedMotion }) => {
      const currentNodes = nodesRef.current;
      const currentHovered = hoveredNodeRef.current;
      ctx.clearRect(0, 0, W, H);
      if (!isReducedMotion) tRef.current += 0.02;
      const t = tRef.current;

      const positions = currentNodes.map((_, i) => ({
        x: W * (0.15 + (i / (currentNodes.length - 1)) * 0.7),
        y: H / 2 + Math.sin(i * Math.PI / (currentNodes.length - 1)) * H * 0.2,
      }));

      // Draw entanglement links
      for (let i = 0; i < currentNodes.length - 1; i++) {
        const pa = positions[i];
        const pb = positions[i + 1];
        const fid = (currentNodes[i].fidelity + currentNodes[i + 1].fidelity) / 2 / 100;

        // Soft glow under-stroke + core beam (no shadowBlur)
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = `rgba(168,85,247,${fid * 0.20})`;
        ctx.lineWidth = fid * 14 + 3;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = `rgba(6,182,212,${fid * 0.85})`;
        ctx.lineWidth = fid * 5 + 1;
        ctx.stroke();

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
          ctx.beginPath();
          ctx.arc(px, py, 7, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(6,182,212,0.28)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.fill();
        }
      }

      // Draw nodes
      for (let i = 0; i < currentNodes.length; i++) {
        const node = currentNodes[i];
        const { x, y } = positions[i];
        const isHovered = currentHovered === node.id;
        const pulse = 1 + Math.sin(t * 2 + i) * 0.12;

        // Outer glow ring
        ctx.beginPath();
        ctx.arc(x, y, 32 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(6,182,212,0.12)';
        ctx.fill();

        // Node circle + soft glow ring
        const strokeColor = isHovered ? '#06b6d4' : (isLight ? 'rgba(249,115,22,0.7)' : 'rgba(168,85,247,0.7)');
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.strokeStyle = isHovered ? 'rgba(6,182,212,0.28)' : (isLight ? 'rgba(249,115,22,0.22)' : 'rgba(168,85,247,0.22)');
        ctx.lineWidth = isHovered ? 7 : 4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x, y, 20, 0, Math.PI * 2);
        ctx.fillStyle = isLight ? 'rgba(255,255,255,0.95)' : '#0f172a';
        ctx.fill();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = isHovered ? 2.5 : 1.5;
        ctx.stroke();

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
        ctx.fillStyle = '#64748b';
        ctx.font = '8px monospace';
        ctx.fillText(node.sub, x, y + 44);

        if (isHovered) {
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
      }

      ctx.textAlign = 'left';
    },
    { defaultWidth: 500, defaultHeight: 300, deps: [isLight] }
  );

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const W = canvas.offsetWidth;
    const H = canvas.offsetHeight;
    const currentNodes = nodesRef.current;

    const found = currentNodes.findIndex((_, i) => {
      const x = W * (0.15 + (i / (currentNodes.length - 1)) * 0.7);
      const y = H / 2 + Math.sin(i * Math.PI / (currentNodes.length - 1)) * H * 0.2;
      return Math.hypot(mx - x, my - y) < 24;
    });

    hoveredNodeRef.current = found >= 0 ? currentNodes[found].id : null;
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full cursor-pointer"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => { hoveredNodeRef.current = null; }}
    />
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// QUANTUM STATE LIFECYCLE  – animated state progression bar
// ─────────────────────────────────────────────────────────────────────────────
export const QuantumStateLifecycle: React.FC = () => {
  const steps = [
    { label: '|0⟩ Ground', sub: 'Initialization', color: '#64748b' },
    { label: '|+⟩ Superpos.', sub: 'H-Gate Applied', color: '#a78bfa' },
    { label: '|Φ⁺⟩ Entangled', sub: 'Bell State Gen.', color: '#06b6d4' },
    { label: 'QChannel', sub: 'Fiber / Satellite', color: '#34d399' },
    { label: 'BSM', sub: 'Bell Measurement', color: '#f59e0b' },
    { label: '🔑 Secret Key', sub: 'Privacy Amplif.', color: '#10b981' },
  ];
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setActiveStep(s => (s + 1) % steps.length), 1500);
    return () => clearInterval(id);
  }, []);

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
              transition={{ duration: 0.4 }}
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
              transition={{ duration: 0.4 }}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};
