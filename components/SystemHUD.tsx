import React, { useState, useEffect, useLayoutEffect, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import ErrorBoundary from './ErrorBoundary';
import { useAnimationGate } from '../hooks/useAnimationGate';
import type { ThemeMode } from '../types';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const hexToRgb = (hex: string) => {
  const normalized = hex.replace('#', '');
  const bigint = parseInt(normalized, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `${r}, ${g}, ${b}`;
};

// ──────────────────────────────────────────────────────────────
// Theme palette helpers
// ──────────────────────────────────────────────────────────────
const DARK_PALETTE = {
  bg: 'rgba(5, 10, 22, 0.97)',
  gridLine: 'rgba(255,255,255,0.06)',
  textPrimary: 'rgba(226,232,240,0.90)',
  textDim: 'rgba(148,163,184,0.70)',
  fidelityStroke: '#22d3ee',      // bright cyan
  fidelityGlow: 'rgba(34,211,238,0.45)',
  fidelityFill: 'rgba(34,211,238,0.12)',
  qberStroke: '#f97316',          // vivid orange
  qberGlow: 'rgba(249,115,22,0.40)',
  qberFill: 'rgba(249,115,22,0.08)',
  coincidenceDot: '34,211,238',
  coincidenceGlow: 'rgba(34,211,238,0.30)',
  coincidenceBar: [249, 115, 22],
  histBases: [
    { label: 'H', mean: 22, sigma: 6,   color: 'rgba(34,211,238,0.95)'  },
    { label: 'V', mean: 44, sigma: 7.5, color: 'rgba(16,185,129,0.90)'  },
    { label: 'D', mean: 62, sigma: 6.8, color: 'rgba(249,115,22,0.92)'  },
    { label: 'A', mean: 80, sigma: 8.2, color: 'rgba(168,85,247,0.88)'  },
  ],
  sphereBg: 'rgba(5, 10, 22, 0.98)',
  sphereGrad0: 'rgba(34,211,238,0.14)',
  sphereGrad1: 'rgba(5,10,30,0.96)',
  sphereBorder: 'rgba(255,255,255,0.12)',
  sphereVec: 'rgba(168,85,247,0.95)',
  gaugeOrbitStroke: (rgb: string, alpha: number) => `rgba(${rgb},${alpha})`,
};

const LIGHT_PALETTE = {
  bg: 'rgba(232, 228, 220, 0.98)',     // distinctly off-white — stands out on the page
  gridLine: 'rgba(15,23,42,0.15)',     // visible grid
  textPrimary: 'rgba(8,16,37,0.92)',
  textDim: 'rgba(51,65,85,0.85)',
  fidelityStroke: '#0369a1',           // deep ocean blue — strong contrast
  fidelityGlow: 'rgba(3,105,161,0.55)',
  fidelityFill: 'rgba(3,105,161,0.22)',
  qberStroke: '#b91c1c',               // deep crimson
  qberGlow: 'rgba(185,28,28,0.45)',
  qberFill: 'rgba(185,28,28,0.16)',
  coincidenceDot: '3,105,161',
  coincidenceGlow: 'rgba(3,105,161,0.40)',
  coincidenceBar: [185, 28, 28],
  histBases: [
    { label: 'H', mean: 22, sigma: 6,   color: 'rgba(3,105,161,0.98)'   },
    { label: 'V', mean: 44, sigma: 7.5, color: 'rgba(4,120,87,0.95)'    },
    { label: 'D', mean: 62, sigma: 6.8, color: 'rgba(194,65,12,0.96)'   },
    { label: 'A', mean: 80, sigma: 8.2, color: 'rgba(109,40,217,0.94)'  },
  ],
  sphereBg: 'rgba(232,228,220,0.98)',
  sphereGrad0: 'rgba(3,105,161,0.20)',
  sphereGrad1: 'rgba(232,228,220,0.96)',
  sphereBorder: 'rgba(8,16,37,0.22)',
  sphereVec: 'rgba(109,40,217,0.98)',
  gaugeOrbitStroke: (rgb: string, alpha: number) => `rgba(${rgb},${alpha})`,
};

const EVENING_PALETTE = {
  ...DARK_PALETTE,
  bg: 'rgba(31, 24, 20, 0.98)',
  gridLine: 'rgba(240, 218, 198, 0.09)',
  textPrimary: 'rgba(245, 238, 231, 0.92)',
  textDim: 'rgba(208, 193, 180, 0.78)',
  fidelityStroke: '#e9a36e',
  fidelityGlow: 'rgba(233, 163, 110, 0.4)',
  fidelityFill: 'rgba(233, 163, 110, 0.12)',
  qberStroke: '#f08a4b',
  qberGlow: 'rgba(240, 138, 75, 0.36)',
  qberFill: 'rgba(240, 138, 75, 0.08)',
  coincidenceDot: '240,138,75',
  coincidenceGlow: 'rgba(240,138,75,0.28)',
  coincidenceBar: [240, 138, 75],
  histBases: [
    { label: 'H', mean: 22, sigma: 6, color: 'rgba(240,138,75,0.95)' },
    { label: 'V', mean: 44, sigma: 7.5, color: 'rgba(201,157,117,0.90)' },
    { label: 'D', mean: 62, sigma: 6.8, color: 'rgba(233,163,110,0.92)' },
    { label: 'A', mean: 80, sigma: 8.2, color: 'rgba(196,160,238,0.88)' },
  ],
  sphereBg: 'rgba(31, 24, 20, 0.98)',
  sphereGrad0: 'rgba(240,138,75,0.15)',
  sphereGrad1: 'rgba(31,24,20,0.96)',
  sphereBorder: 'rgba(240, 218, 198, 0.16)',
  sphereVec: 'rgba(196,160,238,0.95)',
};

const getPalette = (isDark: boolean, isEvening: boolean) =>
  isEvening ? EVENING_PALETTE : isDark ? DARK_PALETTE : LIGHT_PALETTE;

// ──────────────────────────────────────────────────────────────
// QuantumOrbitGauge
// ──────────────────────────────────────────────────────────────
const QuantumOrbitGauge: React.FC<{
  value: number;
  max: number;
  color: string;
  size?: number;
  isDark?: boolean;
}> = ({ value, max, color, size = 64, isDark = true }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const phaseRef = useRef(0);
  const { shouldRender, shouldAnimate } = useAnimationGate(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldRender) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const DPR = window.devicePixelRatio || 1;
    const S = size * DPR;
    canvas.width = S;
    canvas.height = S;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;

    const rgb = hexToRgb(color);
    const cx = S / 2;
    const cy = S / 2;
    const R = cx * 0.78;
    const pct = clamp(value / max, 0, 1);
    // Track bg color for inner fill
    const innerAlpha = isDark ? 0.10 : 0.14;

    const draw = () => {
      phaseRef.current += 0.028;
      const t = phaseRef.current;
      ctx.clearRect(0, 0, S, S);

      // outer glow halo
      ctx.beginPath();
      ctx.arc(cx, cy, R + 6 * DPR, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, ${isDark ? 0.07 : 0.10})`;
      ctx.fill();

      // orbit rings
      for (let ring = 0; ring < 3; ring += 1) {
        const radius = R - ring * (R * 0.16);
        ctx.save();
        ctx.strokeStyle = `rgba(${rgb}, ${isDark ? 0.24 - ring * 0.05 : 0.30 - ring * 0.06})`;
        ctx.lineWidth = 1.8 - ring * 0.3;
        ctx.setLineDash([4 + ring * 2, 8 + ring * 2]);
        ctx.lineDashOffset = t * (0.8 + ring * 0.3);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        const angle = t * (1 + ring * 0.4);
        const px = cx + Math.cos(angle) * radius;
        const py = cy + Math.sin(angle) * radius;
        ctx.beginPath();
        ctx.arc(px, py, 2.5 * DPR, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${isDark ? 0.88 - ring * 0.18 : 0.95 - ring * 0.18})`;
        ctx.shadowColor = color;
        ctx.shadowBlur = isDark ? 8 : 10;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // arc progress
      ctx.beginPath();
      ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = isDark ? 4 * DPR : 4.5 * DPR;
      ctx.lineCap = 'round';
      ctx.shadowColor = color;
      ctx.shadowBlur = isDark ? 14 : 16;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // centre dot
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, ${innerAlpha})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      if (shouldAnimate) animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [value, max, color, size, isDark, shouldAnimate, shouldRender]);

  return <canvas ref={canvasRef} style={{ width: size, height: size, display: 'block' }} />;
};

// ──────────────────────────────────────────────────────────────
// QuantumTrend — Oscilloscope scanner with photon sparks
// ──────────────────────────────────────────────────────────────
const QuantumTrend: React.FC<{ history: { fidelity: number; qber: number }[]; isDark: boolean; isEvening?: boolean }> = ({ history, isDark, isEvening = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const phaseRef = useRef(0);
  const isDarkRef = useRef(isDark);
  const isEveningRef = useRef(isEvening);
  const { shouldRender, shouldAnimate } = useAnimationGate(canvasRef);
  // sparks that shoot off the live cursor
  const sparksRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>>([]);
  useEffect(() => { isDarkRef.current = isDark; isEveningRef.current = isEvening; }, [isDark, isEvening]);

  // Re-kick animation after parent expand lays out so we never render at 0×0
  const kickRef = useRef(0);
  useLayoutEffect(() => {
    cancelAnimationFrame(kickRef.current);
    if (!shouldRender) return;
    kickRef.current = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = canvas.offsetWidth || 420;
        canvas.height = canvas.offsetHeight || 170;
      }
    });
    return () => cancelAnimationFrame(kickRef.current);
  }, [shouldRender]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldRender) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const W = canvas.width = canvas.offsetWidth || 420;
      const H = canvas.height = canvas.offsetHeight || 170;
      phaseRef.current += 0.025;
      const t = phaseRef.current;
      const p = getPalette(isDarkRef.current, isEveningRef.current);
      const data = history.slice(-60);

      // ── deep fade trail (oscilloscope persistence)
      ctx.fillStyle = isEveningRef.current ? 'rgba(31,24,20,0.55)' : isDarkRef.current ? 'rgba(5,10,22,0.55)' : 'rgba(248,246,242,0.55)';
      ctx.fillRect(0, 0, W, H);

      if (data.length < 2) {
        if (shouldAnimate) animRef.current = requestAnimationFrame(draw);
        return;
      }

      const xStep = W / (data.length - 1);
      const mapFid  = (v: number) => H - ((v - 94) / 6) * (H * 0.60) - H * 0.16;
      const mapQber = (v: number) => H - (v / 5) * (H * 0.55) - H * 0.18;

      // ── dot-matrix background (hex grid)
      ctx.save();
      const dotSpacing = 18;
      for (let row = 0; row * dotSpacing < H + dotSpacing; row++) {
        for (let col = 0; col * dotSpacing < W + dotSpacing; col++) {
          const ox = (row % 2) * (dotSpacing / 2);
          const dx = col * dotSpacing + ox;
          const dy = row * dotSpacing;
          ctx.beginPath();
          ctx.arc(dx, dy, 1.1, 0, Math.PI * 2);
          ctx.fillStyle = isDarkRef.current ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,80,0.06)';
          ctx.fill();
        }
      }
      ctx.restore();

      // ── vertical axis ticks
      ['98%', '97%', '96%'].forEach((label, i) => {
        const y = H * (0.18 + i * 0.20);
        ctx.strokeStyle = p.gridLine;
        ctx.lineWidth = 0.7;
        ctx.setLineDash([3, 5]);
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = p.textDim;
        ctx.font = '500 9px Inter, monospace';
        ctx.fillText(label, 4, y - 3);
      });

      // ── QBER area fill
      const qberG = ctx.createLinearGradient(0, H, 0, H * 0.3);
      qberG.addColorStop(0, p.qberFill);
      qberG.addColorStop(1, 'transparent');
      ctx.beginPath();
      data.forEach((pt, i) => {
        const x = i * xStep;
        const y = mapQber(pt.qber) + Math.cos(i * 0.3 + t * 0.9) * 1.4;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.lineTo((data.length - 1) * xStep, H); ctx.lineTo(0, H); ctx.closePath();
      ctx.fillStyle = qberG; ctx.fill();

      // ── QBER line — pulsing stroke width
      const qPulse = 1.8 + Math.sin(t * 3) * 0.4;
      ctx.save();
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      data.forEach((pt, i) => {
        const x = i * xStep;
        const y = mapQber(pt.qber) + Math.cos(i * 0.3 + t * 0.9) * 1.4;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.strokeStyle = p.qberStroke; ctx.lineWidth = qPulse; ctx.lineJoin = 'round';
      ctx.shadowColor = p.qberGlow; ctx.shadowBlur = 9;
      ctx.stroke(); ctx.shadowBlur = 0; ctx.restore();

      // ── Fidelity area fill
      const fidG = ctx.createLinearGradient(0, 0, 0, H);
      fidG.addColorStop(0, p.fidelityFill);
      fidG.addColorStop(1, 'transparent');
      ctx.beginPath();
      data.forEach((pt, i) => {
        const x = i * xStep;
        const y = mapFid(pt.fidelity) + Math.sin(i * 0.25 + t) * 1.3;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.lineTo((data.length - 1) * xStep, H); ctx.lineTo(0, H); ctx.closePath();
      ctx.fillStyle = fidG; ctx.fill();

      // ── Fidelity line — bright neon with thick glow
      ctx.beginPath();
      data.forEach((pt, i) => {
        const x = i * xStep;
        const y = mapFid(pt.fidelity) + Math.sin(i * 0.25 + t) * 1.3;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.strokeStyle = p.fidelityStroke; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.shadowColor = p.fidelityGlow; ctx.shadowBlur = 14;
      ctx.stroke(); ctx.shadowBlur = 0;

      // ── Scanline cursor (vertical moving line)
      const scanX = ((t * 28) % (W + 40)) - 20;
      const scanG = ctx.createLinearGradient(scanX - 24, 0, scanX + 24, 0);
      scanG.addColorStop(0, 'transparent');
      scanG.addColorStop(0.5, isDarkRef.current ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,120,0.10)');
      scanG.addColorStop(1, 'transparent');
      ctx.fillStyle = scanG;
      ctx.fillRect(scanX - 24, 0, 48, H);

      // ── Live cursor + spark emit on fidelity
      const lastIdx = data.length - 1;
      const curX = lastIdx * xStep;
      const curY = mapFid(data[lastIdx].fidelity) + Math.sin(lastIdx * 0.25 + t) * 1.3;

      // spawn sparks occasionally
      if (Math.random() < 0.3) {
        sparksRef.current.push({
          x: curX, y: curY,
          vx: (Math.random() - 0.5) * 3.5,
          vy: -Math.random() * 3.5 - 0.5,
          life: 1,
          color: p.fidelityStroke,
        });
      }
      // update + draw sparks
      sparksRef.current = sparksRef.current.filter(s => s.life > 0.04);
      sparksRef.current.forEach(s => {
        s.x += s.vx; s.y += s.vy; s.vy += 0.12; s.life -= 0.06;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.8 * s.life, 0, Math.PI * 2);
        // Parse hex or rgba color safely for spark alpha
        const sc = s.color;
        if (sc.startsWith('#')) {
          const sr = parseInt(sc.slice(1, 3), 16);
          const sg = parseInt(sc.slice(3, 5), 16);
          const sb = parseInt(sc.slice(5, 7), 16);
          ctx.fillStyle = `rgba(${sr},${sg},${sb},${s.life * 0.9})`;
        } else {
          ctx.fillStyle = sc.replace(/,[\d.]+\)$/, `,${s.life * 0.9})`);
        }
        ctx.fill();
      });

      // pulsing live cursor ring
      const ringR = 6 + Math.sin(t * 5) * 2.5;
      ctx.beginPath();
      ctx.arc(curX, curY, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = p.fidelityStroke;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.5 - (ringR - 6) / 10;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(curX, curY, 4, 0, Math.PI * 2);
      ctx.fillStyle = p.fidelityStroke;
      ctx.shadowColor = p.fidelityGlow; ctx.shadowBlur = 16;
      ctx.fill(); ctx.shadowBlur = 0;

      // QBER cursor
      const qCurY = mapQber(data[lastIdx].qber) + Math.cos(lastIdx * 0.3 + t * 0.9) * 1.4;
      ctx.beginPath();
      ctx.arc(curX, qCurY, 4, 0, Math.PI * 2);
      ctx.fillStyle = p.qberStroke;
      ctx.shadowColor = p.qberGlow; ctx.shadowBlur = 12;
      ctx.fill(); ctx.shadowBlur = 0;

      // ── Legend pills
      const pill = (x: number, y: number, color: string, label: string, dashed: boolean) => {
        ctx.save();
        ctx.fillStyle = isDarkRef.current ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';
        ctx.beginPath();
        const pw = 78; const ph = 18;
        // Polyfill: roundRect may not exist in all browsers
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, y - 13, pw, ph, 9);
        } else {
          const rx = 9, ry2 = y - 13;
          ctx.moveTo(x + rx, ry2);
          ctx.lineTo(x + pw - rx, ry2);
          ctx.arcTo(x + pw, ry2, x + pw, ry2 + rx, rx);
          ctx.lineTo(x + pw, ry2 + ph - rx);
          ctx.arcTo(x + pw, ry2 + ph, x + pw - rx, ry2 + ph, rx);
          ctx.lineTo(x + rx, ry2 + ph);
          ctx.arcTo(x, ry2 + ph, x, ry2 + ph - rx, rx);
          ctx.lineTo(x, ry2 + rx);
          ctx.arcTo(x, ry2, x + rx, ry2, rx);
          ctx.closePath();
        }
        ctx.fill();
        if (dashed) {
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = color; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x + 8, y - 4); ctx.lineTo(x + 22, y - 4); ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.fillStyle = color;
          ctx.fillRect(x + 8, y - 7, 14, 4);
          ctx.beginPath();
          ctx.arc(x + 15, y - 5, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = p.textPrimary;
        ctx.font = '600 10px Inter, sans-serif';
        ctx.fillText(label, x + 28, y - 2);
        ctx.restore();
      };
      pill(8, 20, p.fidelityStroke, 'Fidelity', false);
      pill(8, H - 6, p.qberStroke, 'QBER', true);

      // window label
      ctx.fillStyle = p.textDim;
      ctx.font = '500 9px Inter, monospace';
      ctx.fillText(`${Math.round(data.length * 3)}s`, W - 28, H - 6);

      if (shouldAnimate) animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [history, isEvening, shouldAnimate, shouldRender]);

  return <canvas ref={canvasRef} className="w-full rounded-2xl" style={{ height: 170 }} />;
};

// ──────────────────────────────────────────────────────────────
// CoincidenceField — Entanglement Web (neural proximity mesh)
// ──────────────────────────────────────────────────────────────
const CoincidenceField: React.FC<{ rate: number; isDark: boolean; isEvening?: boolean }> = ({ rate, isDark, isEvening = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodesRef  = useRef<Array<{ x: number; y: number; vx: number; vy: number; r: number }>>([]);
  const phaseRef  = useRef(0);
  const animRef   = useRef<number>(0);
  const isDarkRef = useRef(isDark);
  const isEveningRef = useRef(isEvening);
  const { shouldRender, shouldAnimate } = useAnimationGate(canvasRef);
  useEffect(() => { isDarkRef.current = isDark; isEveningRef.current = isEvening; }, [isDark, isEvening]);

  const kickRef2 = useRef(0);
  useLayoutEffect(() => {
    cancelAnimationFrame(kickRef2.current);
    if (!shouldRender) return;
    kickRef2.current = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = canvas.offsetWidth || 200;
        canvas.height = canvas.offsetHeight || 144;
      }
    });
    return () => cancelAnimationFrame(kickRef2.current);
  }, [shouldRender]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldRender) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W0 = canvas.offsetWidth || 200;
    const H0 = canvas.offsetHeight || 144;
    nodesRef.current = Array.from({ length: 22 }, () => ({
      x:  Math.random() * W0,
      y:  Math.random() * H0,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      r:  1.8 + Math.random() * 2.2,
    }));

    const draw = () => {
      const W = canvas.width  = canvas.offsetWidth  || W0;
      const H = canvas.height = canvas.offsetHeight || H0;
      ctx.clearRect(0, 0, W, H);
      phaseRef.current += 0.022;
      const t = phaseRef.current;
      const density = clamp(rate / 8000, 0.35, 1);
      const p = getPalette(isDarkRef.current, isEveningRef.current);

      // Background
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);

      // Concentric radar rings from centre
      const cx = W / 2; const cy = H / 2;
      for (let ring = 1; ring <= 4; ring++) {
        const r = (Math.min(W, H) / 2) * (ring / 4) * 0.92;
        const alpha = 0.07 + (ring === 4 ? 0.05 : 0);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = isDarkRef.current
          ? `rgba(34,211,238,${alpha})`
          : `rgba(2,132,199,${alpha})`;
        ctx.lineWidth = ring === 4 ? 1.2 : 0.7;
        ctx.stroke();
      }
      // cross-hairs
      ctx.save();
      ctx.strokeStyle = isDarkRef.current ? 'rgba(34,211,238,0.07)' : 'rgba(2,132,199,0.07)';
      ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();
      ctx.restore();

      // Move nodes + bounce
      nodesRef.current.forEach(node => {
        node.x += node.vx + Math.sin(t * 0.7 + node.y * 0.04) * 0.25;
        node.y += node.vy + Math.cos(t * 0.6 + node.x * 0.04) * 0.25;
        if (node.x < 0 || node.x > W) node.vx *= -1;
        if (node.y < 0 || node.y > H) node.vy *= -1;
        node.x = clamp(node.x, 0, W);
        node.y = clamp(node.y, 0, H);
      });

      // Draw edges (proximity links)
      const maxDist = 62 + density * 28;
      const nodes = nodesRef.current;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < maxDist) {
            const strength = (1 - dist / maxDist) * density;
            // animated pulse along the line
            const pulseAlpha = strength * (0.55 + 0.3 * Math.sin(t * 2.5 + i * 0.7 + j * 0.5));
            const lineGrad = ctx.createLinearGradient(nodes[i].x, nodes[i].y, nodes[j].x, nodes[j].y);
            if (isDarkRef.current) {
              lineGrad.addColorStop(0,   `rgba(34,211,238,${pulseAlpha})`);
              lineGrad.addColorStop(0.5, `rgba(168,85,247,${pulseAlpha * 0.7})`);
              lineGrad.addColorStop(1,   `rgba(34,211,238,${pulseAlpha})`);
            } else {
              lineGrad.addColorStop(0,   `rgba(2,132,199,${pulseAlpha})`);
              lineGrad.addColorStop(0.5, `rgba(124,58,237,${pulseAlpha * 0.7})`);
              lineGrad.addColorStop(1,   `rgba(2,132,199,${pulseAlpha})`);
            }
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.strokeStyle = lineGrad;
            ctx.lineWidth = strength * 1.8;
            ctx.stroke();
          }
        }
      }

      // Draw node dots
      nodes.forEach((node, idx) => {
        const pulse = 0.6 + 0.4 * Math.sin(t * 2 + idx * 0.9);
        const r = node.r * (1 + density * 0.6) * pulse;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
        ctx.fillStyle = isDarkRef.current
          ? `rgba(34,211,238,${0.7 + density * 0.2})`
          : `rgba(2,132,199,${0.7 + density * 0.2})`;
        ctx.shadowColor = isDarkRef.current ? 'rgba(34,211,238,0.5)' : 'rgba(2,132,199,0.4)';
        ctx.shadowBlur = 6 * density;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Rate label
      ctx.fillStyle = p.textDim;
      ctx.font = '600 9px Inter, monospace';
      ctx.fillText(`${Math.round(rate)} pairs/s`, 8, H - 8);

      if (shouldAnimate) animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [rate, isEvening, shouldAnimate, shouldRender]);

  return <canvas ref={canvasRef} className="w-full h-full rounded-2xl" />;
};

// ──────────────────────────────────────────────────────────────
// TimingHistogram — Radial Polar Bar Chart
// ──────────────────────────────────────────────────────────────
const TimingHistogram: React.FC<{ isDark: boolean; isEvening?: boolean }> = ({ isDark, isEvening = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef  = useRef(0);
  const animRef   = useRef<number>(0);
  const isDarkRef = useRef(isDark);
  const isEveningRef = useRef(isEvening);
  const { shouldRender, shouldAnimate } = useAnimationGate(canvasRef);
  useEffect(() => { isDarkRef.current = isDark; isEveningRef.current = isEvening; }, [isDark, isEvening]);

  const kickRef3 = useRef(0);
  useLayoutEffect(() => {
    cancelAnimationFrame(kickRef3.current);
    if (!shouldRender) return;
    kickRef3.current = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = canvas.offsetWidth || 240;
        canvas.height = canvas.offsetHeight || 144;
      }
    });
    return () => cancelAnimationFrame(kickRef3.current);
  }, [shouldRender]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldRender) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gaussian = (x: number, mean: number, sigma: number) =>
      Math.exp(-((x - mean) ** 2) / (2 * sigma * sigma));

    // 4 bases, each occupying a 90° quadrant, split into fine radial bars
    const BASES = [
      { label: 'H', sectorStart: -Math.PI / 2,         sectorSpan: Math.PI / 2, sigma: 0.18, peakVal: 0.92 },
      { label: 'V', sectorStart: 0,                    sectorSpan: Math.PI / 2, sigma: 0.15, peakVal: 0.85 },
      { label: 'D', sectorStart:  Math.PI / 2,         sectorSpan: Math.PI / 2, sigma: 0.20, peakVal: 0.78 },
      { label: 'A', sectorStart:  Math.PI,             sectorSpan: Math.PI / 2, sigma: 0.17, peakVal: 0.88 },
    ];
    const BAR_COUNT = 24; // bars per quadrant

    const draw = () => {
      const W = canvas.width  = canvas.offsetWidth  || 240;
      const H = canvas.height = canvas.offsetHeight || 144;
      ctx.clearRect(0, 0, W, H);
      phaseRef.current += 0.018;
      const t = phaseRef.current;
      const p = getPalette(isDarkRef.current, isEveningRef.current);
      const cx = W / 2;
      const cy = H / 2;
      const maxR = Math.min(W, H) * 0.46;
      const minR = maxR * 0.22;

      // Background
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);

      // Concentric guide rings
      for (let ring = 1; ring <= 3; ring++) {
        const r = minR + (maxR - minR) * (ring / 3);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = p.gridLine;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      // divider lines between quadrants
      for (let q = 0; q < 4; q++) {
        const ang = q * (Math.PI / 2) - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * minR, cy + Math.sin(ang) * minR);
        ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
        ctx.strokeStyle = p.gridLine;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // Draw radial bars per basis
      const colors = p.histBases.map(base => base.color);

      BASES.forEach((base, bIdx) => {
        const color = colors[bIdx];
        const barSpan = (base.sectorSpan - 0.06) / BAR_COUNT;

        for (let i = 0; i < BAR_COUNT; i++) {
          // normalized position within sector [0,1]
          const norm = i / (BAR_COUNT - 1);
          // gaussian centred at middle of sector
          const g = gaussian(norm, 0.5, base.sigma) * base.peakVal;
          // jitter animation
          const animated = g * (1 + Math.sin(t * 1.8 + bIdx * 1.2 + i * 0.4) * 0.06);
          const barR = minR + (maxR - minR) * animated;

          const ang = base.sectorStart + 0.03 + i * barSpan;
          const angEnd = ang + barSpan * 0.78;

          // bar sector path
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * minR, cy + Math.sin(ang) * minR);
          ctx.arc(cx, cy, barR, ang, angEnd);
          ctx.lineTo(cx + Math.cos(angEnd) * minR, cy + Math.sin(angEnd) * minR);
          ctx.arc(cx, cy, minR, angEnd, ang, true);
          ctx.closePath();

          // radial gradient fill
          const grad = ctx.createRadialGradient(cx, cy, minR, cx, cy, maxR);
          const baseAlpha = 0.25 + animated * 0.55;
          // Properly parse hex color to rgba
          const cr = parseInt(color.slice(1, 3), 16);
          const cg = parseInt(color.slice(3, 5), 16);
          const cb = parseInt(color.slice(5, 7), 16);
          grad.addColorStop(0, `rgba(${cr},${cg},${cb},${baseAlpha * 0.4})`);
          // simple approach: parse hex
          const rr = parseInt(color.slice(1, 3), 16);
          const rg = parseInt(color.slice(3, 5), 16);
          const rb = parseInt(color.slice(5, 7), 16);
          const topG = ctx.createRadialGradient(cx, cy, minR, cx, cy, barR);
          topG.addColorStop(0, `rgba(${rr},${rg},${rb},${baseAlpha * 0.5})`);
          topG.addColorStop(1, `rgba(${rr},${rg},${rb},${baseAlpha})`);
          ctx.fillStyle = topG;
          ctx.fill();

          // glowing top edge
          if (animated > 0.5) {
            ctx.beginPath();
            ctx.arc(cx, cy, barR, ang, angEnd);
            ctx.strokeStyle = `rgba(${rr},${rg},${rb},${0.85 * animated})`;
            ctx.lineWidth = 1.8;
            ctx.shadowColor = color;
            ctx.shadowBlur = isDarkRef.current ? 8 : 10;
            ctx.stroke();
            ctx.shadowBlur = 0;
          }
        }
      });

      // Centre disc
      const centreG = ctx.createRadialGradient(cx, cy, 0, cx, cy, minR);
      if (isDarkRef.current) {
        centreG.addColorStop(0, 'rgba(34,211,238,0.18)');
        centreG.addColorStop(1, 'rgba(5,10,22,0.95)');
      } else {
        centreG.addColorStop(0, 'rgba(2,132,199,0.14)');
        centreG.addColorStop(1, 'rgba(248,246,242,0.96)');
      }
      ctx.beginPath();
      ctx.arc(cx, cy, minR, 0, Math.PI * 2);
      ctx.fillStyle = centreG;
      ctx.fill();

      // Axis labels at outer rim
      const labelAngles = [-Math.PI / 4, Math.PI / 4, (3 * Math.PI) / 4, -(3 * Math.PI) / 4];
      ['H', 'V', 'D', 'A'].forEach((label, i) => {
        const ang = labelAngles[i];
        const lx = cx + Math.cos(ang) * (maxR + 10);
        const ly = cy + Math.sin(ang) * (maxR + 10);
        ctx.font = '700 11px Inter, sans-serif';
        ctx.fillStyle = colors[i];
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, lx, ly);
      });
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      // Title
      ctx.fillStyle = p.textDim;
      ctx.font = '600 9px Inter, sans-serif';
      ctx.fillText('Jitter profile — polar', 6, H - 6);

      if (shouldAnimate) animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [isDark, isEvening, shouldAnimate, shouldRender]);

  return <canvas ref={canvasRef} className="w-full h-full rounded-2xl" />;
};

// ──────────────────────────────────────────────────────────────
// PolarizationSphere — Enhanced Bloch Sphere with wireframe + trail
// ──────────────────────────────────────────────────────────────
const PolarizationSphere: React.FC<{ theta: number; phi: number; isDark: boolean; isEvening?: boolean }> = ({ theta, phi, isDark, isEvening = false }) => {
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const animRef    = useRef<number>(0);
  const phaseRef   = useRef(0);
  const trailRef   = useRef<Array<{ px: number; py: number; age: number }>>([]);
  const isDarkRef  = useRef(isDark);
  const isEveningRef = useRef(isEvening);
  const { shouldRender, shouldAnimate } = useAnimationGate(canvasRef);
  useEffect(() => { isDarkRef.current = isDark; isEveningRef.current = isEvening; }, [isDark, isEvening]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldRender) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const W = canvas.width  = canvas.offsetWidth  || 220;
      const H = canvas.height = canvas.offsetHeight || 192;
      const cx = W / 2;
      const cy = H / 2;
      const R  = Math.min(W, H) * 0.40;
      ctx.clearRect(0, 0, W, H);
      phaseRef.current += 0.012;
      const t = phaseRef.current;
      const p = getPalette(isDarkRef.current, isEveningRef.current);

      // ── Outer glow halo
      const outerG = ctx.createRadialGradient(cx, cy, R * 0.7, cx, cy, R + 22);
      outerG.addColorStop(0, 'transparent');
      outerG.addColorStop(1, isEveningRef.current ? 'rgba(240,138,75,0.06)' : isDarkRef.current ? 'rgba(34,211,238,0.06)' : 'rgba(2,132,199,0.07)');
      ctx.beginPath(); ctx.arc(cx, cy, R + 22, 0, Math.PI * 2);
      ctx.fillStyle = outerG; ctx.fill();

      // ── Sphere body
      const sphG = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.28, 0, cx, cy, R);
      sphG.addColorStop(0, p.sphereGrad0);
      sphG.addColorStop(1, p.sphereGrad1);
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = sphG; ctx.fill();

      // ── Wireframe latitude lines (5 rings)
      ctx.save();
      for (let lat = -2; lat <= 2; lat++) {
        const latAngle = (lat / 2.5) * (Math.PI / 2);
        const ry = Math.abs(Math.cos(latAngle)) * R;
        const yOff = Math.sin(latAngle) * R * 0.32;
        ctx.beginPath();
        ctx.ellipse(cx, cy + yOff, ry, ry * 0.28, 0, 0, Math.PI * 2);
        ctx.strokeStyle = isDarkRef.current
          ? `rgba(34,211,238,${lat === 0 ? 0.22 : 0.10})`
          : `rgba(2,132,199,${lat === 0 ? 0.22 : 0.10})`;
        ctx.lineWidth = lat === 0 ? 1.2 : 0.7;
        if (lat !== 0) ctx.setLineDash([3, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // ── Wireframe longitude lines (6 meridians)
      for (let lon = 0; lon < 6; lon++) {
        const ang = (lon / 6) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * R, cy);
        // approximate arc via many points
        for (let step = 0; step <= 32; step++) {
          const a = (step / 32) * Math.PI * 2;
          const lx = cx + Math.cos(ang) * Math.cos(a) * R;
          const ly = cy + Math.sin(a) * R * 0.30;
          step === 0 ? ctx.moveTo(lx, ly) : ctx.lineTo(lx, ly);
        }
        ctx.strokeStyle = isDarkRef.current
          ? 'rgba(168,85,247,0.10)'
          : 'rgba(124,58,237,0.10)';
        ctx.lineWidth = 0.7;
        ctx.setLineDash([2, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();

      // ── Sphere outline
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = p.sphereBorder; ctx.lineWidth = 1.5; ctx.stroke();

      // ── Axis poles
      const poles = [
        { label: '+Z', x: cx,            y: cy - R - 14 },
        { label: '−Z', x: cx,            y: cy + R + 14 },
        { label: '+X', x: cx + R + 14,   y: cy },
        { label: '−X', x: cx - R - 14,   y: cy },
      ];
      poles.forEach(pole => {
        ctx.font = '700 10px Inter, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = p.textDim;
        ctx.fillText(pole.label, pole.x, pole.y);
      });
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

      // ── Animated state vector (auto-precessing)
      const precTheta = theta + Math.sin(t * 0.6) * 0.18;
      const precPhi   = phi   + t * 0.35;
      const vx = Math.cos(precTheta) * Math.cos(precPhi);
      const vy = Math.sin(precTheta);
      const px = cx + vx * R * 0.82;
      const py = cy - vy * R * 0.82;

      // record trail
      trailRef.current.push({ px, py, age: 0 });
      trailRef.current.forEach(tr => { tr.age += 1; });
      trailRef.current = trailRef.current.filter(tr => tr.age < 55);

      // draw trail
      trailRef.current.forEach((tr, i, arr) => {
        if (i === 0) return;
        const alpha = (1 - tr.age / 55) * 0.55;
        ctx.beginPath();
        ctx.moveTo(arr[i - 1].px, arr[i - 1].py);
        ctx.lineTo(tr.px, tr.py);
        ctx.strokeStyle = isDarkRef.current
          ? `rgba(168,85,247,${alpha})`
          : `rgba(124,58,237,${alpha})`;
        ctx.lineWidth = 1.5 * (1 - tr.age / 55);
        ctx.stroke();
      });

      // projection shadow on equatorial plane
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + vx * R * 0.82, cy);
      ctx.strokeStyle = isDarkRef.current
        ? 'rgba(34,211,238,0.18)'
        : 'rgba(2,132,199,0.18)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // state vector line
      const vecColor = p.sphereVec;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px, py);
      ctx.strokeStyle = vecColor;
      ctx.lineWidth = 2.8;
      ctx.shadowColor = vecColor;
      ctx.shadowBlur = isDarkRef.current ? 12 : 14;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // arrowhead
      const vecAng = Math.atan2(py - cy, px - cx);
      const aSize = 7;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - aSize * Math.cos(vecAng - 0.5), py - aSize * Math.sin(vecAng - 0.5));
      ctx.lineTo(px - aSize * Math.cos(vecAng + 0.5), py - aSize * Math.sin(vecAng + 0.5));
      ctx.closePath();
      ctx.fillStyle = vecColor;
      ctx.shadowColor = vecColor; ctx.shadowBlur = 14;
      ctx.fill(); ctx.shadowBlur = 0;

      // pulsing end dot
      const dotR = 5.5 + Math.sin(t * 4) * 1.5;
      ctx.beginPath();
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
      ctx.fillStyle = vecColor;
      ctx.shadowColor = vecColor; ctx.shadowBlur = 18;
      ctx.fill(); ctx.shadowBlur = 0;

      // centre marker
      ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = p.textDim; ctx.fill();

      // |ψ⟩ label
      ctx.font = '700 11px Inter, sans-serif';
      ctx.fillStyle = vecColor;
      ctx.fillText('|ψ⟩', px + 8, py - 6);

      if (shouldAnimate) animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [theta, phi, isDark, isEvening, shouldAnimate, shouldRender]);

  return <canvas ref={canvasRef} className="w-full rounded-2xl" style={{ height: 192 }} />;
};

import type { TelemetryMetrics } from '../types';

const formatTimestamp = (date: Date) => date.toLocaleTimeString('en-US', { hour12: false });

interface SystemHUDProps {
  telemetry?: TelemetryMetrics;
}

// ──────────────────────────────────────────────────────────────
// SystemHUD — main component
// ──────────────────────────────────────────────────────────────
const SystemHUD: React.FC<SystemHUDProps> = ({ telemetry: externalTelemetry }) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = React.useRef<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const activeTheme = document.documentElement.dataset.theme;
    return activeTheme === 'evening' || activeTheme === 'night' ? activeTheme : 'day';
  });
  const isDarkTheme = themeMode !== 'day';
  const isEveningTheme = themeMode === 'evening';
  const [metrics, setMetrics] = useState<TelemetryMetrics>(() => externalTelemetry || {
    fidelity: 98.1,
    qber: 1.1,
    secureKeyRate: 16.8,
    sync: 99.9,
    photonPairs: 5620,
    channelLoss: 6.4,
    heralding: 44.3,
  });

  const [history, setHistory] = useState<{ fidelity: number; qber: number }[]>([
    { fidelity: 98.1, qber: 1.1 },
    { fidelity: 98.0, qber: 1.2 },
    { fidelity: 98.2, qber: 1.0 },
    { fidelity: 98.3, qber: 1.0 },
  ]);

  const [events, setEvents] = useState([
    { label: 'Link Stable', detail: 'Timing lock maintained across the fiber channel.', timestamp: formatTimestamp(new Date()) },
    { label: 'Entanglement Verified', detail: 'Bell visibility above secure threshold.', timestamp: formatTimestamp(new Date(Date.now() - 47000)) },
    { label: 'Rekey Scheduled', detail: 'Next key refresh scheduled in 15 min.', timestamp: formatTimestamp(new Date(Date.now() - 88000)) },
  ]);

  useEffect(() => () => {
    if (scrollTimeoutRef.current !== null) window.clearTimeout(scrollTimeoutRef.current);
  }, []);

  useEffect(() => {
    const updateTheme = () => {
      const activeTheme = document.documentElement.dataset.theme;
      setThemeMode(activeTheme === 'evening' || activeTheme === 'night' ? activeTheme : 'day');
    };
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (externalTelemetry) {
      setMetrics(externalTelemetry);
      setHistory(prev => [
        ...prev.slice(-59),
        { fidelity: externalTelemetry.fidelity, qber: externalTelemetry.qber },
      ]);
      return;
    }

    const actionList = [
      { label: 'Link Stable', detail: 'Timing lock maintained across the fiber channel.' },
      { label: 'QBER Check', detail: 'QBER remains within secure bounds.' },
      { label: 'Secure Rekey', detail: 'Key material will rotate after current session.' },
      { label: 'Photon Drift', detail: 'Photon arrival histogram is calibrated.' },
      { label: 'Detector Sync', detail: 'Single-photon detectors are aligned.' },
    ];

    const interval = window.setInterval(() => {
      setMetrics(prev => {
        // Each metric walks independently — larger deltas for visible fluctuation
        const fidelity = clamp(prev.fidelity + (Math.random() - 0.48) * 0.40, 95.8, 98.6);
        const qber     = clamp(prev.qber     + (Math.random() - 0.46) * 0.18, 0.9,  2.4);
        const secureKeyRate = clamp(prev.secureKeyRate + (Math.random() - 0.5) * 1.2, 11.5, 18.8);
        const photonPairs   = clamp(prev.photonPairs   + (Math.random() - 0.5) * 220, 4400, 6100);
        const channelLoss   = clamp(prev.channelLoss   + (Math.random() - 0.5) * 0.25, 6.5, 8.4);
        const heralding     = clamp(prev.heralding     + (Math.random() - 0.5) * 0.5,  39.4, 44.9);
        return {
          fidelity,
          qber,
          secureKeyRate,
          sync: clamp(prev.sync + (Math.random() - 0.5) * 0.04, 99.4, 100),
          photonPairs,
          channelLoss,
          heralding,
        };
      });

      setHistory(prev => [
        ...prev.slice(-59),
        {
          // Fidelity and QBER walk independently in history too
          fidelity: clamp(prev[prev.length - 1].fidelity + (Math.random() - 0.48) * 0.40, 95.8, 98.6),
          qber:     clamp(prev[prev.length - 1].qber     + (Math.random() - 0.46) * 0.18, 0.9,  2.4),
        },
      ]);

      if (Math.random() > 0.5) {
        const nextEvent = actionList[Math.floor(Math.random() * actionList.length)];
        setEvents(prev => [{ ...nextEvent, timestamp: formatTimestamp(new Date()) }, ...prev].slice(0, 4));
      }
    }, 1200);

    return () => window.clearInterval(interval);
  }, [externalTelemetry]);

  const activityInsights = useMemo(() => {
    const recentFidelity = history.map(point => point.fidelity).slice(-5);
    const recentQber = history.map(point => point.qber).slice(-5);
    const qberDelta = recentQber.length > 1 ? recentQber[recentQber.length - 1] - recentQber[0] : 0;

    return [
      `Demo fidelity is ${metrics.fidelity.toFixed(2)}%; this synthetic value does not validate entanglement coherence.`,
      qberDelta > 0.12
        ? `Demo QBER rose by ${qberDelta.toFixed(2)}% over the last cycle; the synthetic stream does not indicate a device fault.`
        : `Demo QBER is ${metrics.qber.toFixed(2)}%; this synthetic value is not a security assessment.`,
      `Demo key rate is ${metrics.secureKeyRate.toFixed(1)} kbps; this synthetic value does not report detector efficiency.`,
      metrics.channelLoss > 8
        ? `Demo channel-loss value is ${metrics.channelLoss.toFixed(1)} dB; no physical link is being monitored.`
        : `Demo channel-loss value is ${metrics.channelLoss.toFixed(1)} dB; it is not a measurement of a metro fiber span.`,
    ];
  }, [history, metrics]);

  // Gauge colors differ per theme
  const gaugeMetrics = isEveningTheme
    ? [
        { label: 'State Fidelity', value: metrics.fidelity, max: 100, unit: '%', color: '#e9a36e' },
        { label: 'QBER',           value: metrics.qber,     max: 5,   unit: '%', color: '#f08a4b' },
        { label: 'Sync Efficiency',value: metrics.sync,     max: 100, unit: '%', color: '#c4a0ee' },
      ]
    : isDarkTheme
    ? [
        { label: 'State Fidelity', value: metrics.fidelity, max: 100, unit: '%', color: '#22d3ee' },
        { label: 'QBER',           value: metrics.qber,     max: 5,   unit: '%', color: '#f97316' },
        { label: 'Sync Efficiency',value: metrics.sync,     max: 100, unit: '%', color: '#a855f7' },
      ]
    : [
        { label: 'State Fidelity', value: metrics.fidelity, max: 100, unit: '%', color: '#0369a1' },
        { label: 'QBER',           value: metrics.qber,     max: 5,   unit: '%', color: '#b91c1c' },
        { label: 'Sync Efficiency',value: metrics.sync,     max: 100, unit: '%', color: '#6d28d9' },
      ];

  // Theme-specific stat card text colors
  const statColor = {
    keyRate: isEveningTheme ? '#e9a36e' : isDarkTheme ? '#22d3ee' : '#0369a1',
    channel: isEveningTheme ? '#c99d75' : isDarkTheme ? '#10b981' : '#047857',
    herald:  isEveningTheme ? '#c4a0ee' : isDarkTheme ? '#a855f7' : '#6d28d9',
  };

  return (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 0, scale: 0.98, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.7, ease: 'easeOut' }}
      className="w-full max-w-2xl mx-auto lg:ml-auto"
    >
      <div className="glass-panel rounded-[2.5rem] p-5 border border-surface-border/60 shadow-xl relative overflow-hidden group">
        {/* Ambient glow orbs */}
        {isDarkTheme && (
          <>
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-quantum-500/10 blur-[80px] rounded-full group-hover:bg-quantum-500/18 transition-colors duration-700" />
            <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-emerald-500/10 blur-[80px] rounded-full group-hover:bg-emerald-500/18 transition-colors duration-700" />
          </>
        )}

        <div className="relative z-10">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between mb-4 gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-quantum-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-quantum-500" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-content-main">Quantum Operations</span>
              <span className="rounded-full border border-quantum-500/25 bg-quantum-500/10 px-2.5 py-1 text-[8px] font-black uppercase tracking-[0.2em] text-quantum-500">Demo Data</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setExpanded(prev => !prev);
                if (scrollTimeoutRef.current !== null) window.clearTimeout(scrollTimeoutRef.current);
                scrollTimeoutRef.current = window.setTimeout(() => {
                  scrollTimeoutRef.current = null;
                  containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 120);
              }}
              className="ml-auto px-4 py-2 rounded-full border border-surface-border bg-surface-panel text-[10px] font-black uppercase tracking-[0.25em] text-content-main hover:bg-quantum-500/10 transition-colors"
            >
              {expanded ? 'Collapse' : 'View system'}
            </button>
          </div>

          {/* Status row */}
          <div className="flex items-center justify-between mb-4 gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.35em] text-content-dim font-black">View Mode</p>
              <div className="mt-2 text-sm text-content-main font-semibold">{expanded ? 'Expanded view enabled' : 'Compact summary mode'}</div>
            </div>
            <span className="text-[8px] font-mono text-slate-500 tabular-nums">{formatTimestamp(new Date())}</span>
          </div>

          {/* Gauges */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            {gaugeMetrics.slice(0, expanded ? 4 : 2).map(metric => (
              <div
                key={metric.label}
                className={`rounded-2xl border p-3 text-center backdrop-blur-lg transition-colors ${
                  isDarkTheme
                    ? 'border-slate-700/30 bg-slate-950/85'
                    : 'border-slate-200/45 bg-white/80'
                }`}
              >
                <div className="mx-auto w-16 h-16 mb-3 relative">
                  <QuantumOrbitGauge value={metric.value} max={metric.max} color={metric.color} size={64} isDark={isDarkTheme} />
                </div>
                <div
                  className="text-base font-black"
                  style={{ color: metric.color }}
                >
                  {metric.value.toFixed(1)}
                </div>
                <div className="text-[8px] text-content-sub uppercase tracking-[0.35em] mt-1">{metric.label}</div>
              </div>
            ))}
          </div>

          {/* Expanded / Compact panels */}
          {expanded ? (
            <ErrorBoundary title="Quantum Telemetry Visualization" onReset={() => {}}>
            <div className="max-h-[66vh] overflow-y-auto space-y-4 pr-3 scroll-smooth scrollbar-thin scrollbar-thumb-quantum-500/40 scrollbar-track-transparent">

              {/* Trend chart */}
              <div className={`rounded-3xl border p-4 ${isDarkTheme ? 'border-slate-700/30 bg-slate-950/90' : 'border-slate-200/45 bg-white/90'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.35em] text-content-dim font-black">Fidelity / QBER Trend</p>
                    <h3 className="text-lg font-black text-content-main">Quantum Channel Telemetry</h3>
                  </div>
                  <span className="text-[8px] text-content-dim uppercase tracking-[0.35em]">Simulated Stream</span>
                </div>
                <QuantumTrend history={history} isDark={isDarkTheme} isEvening={isEveningTheme} />
              </div>

              {/* Coincidence + Histogram */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className={`rounded-3xl border p-4 ${isDarkTheme ? 'border-slate-700/30 bg-slate-950/90' : 'border-slate-200/45 bg-white/90'}`}>
                  <p className="text-[9px] uppercase tracking-[0.35em] text-content-dim font-black mb-2">Coincidence Field</p>
                  <div className={`h-36 overflow-hidden rounded-2xl ${isEveningTheme ? 'bg-[#211915]' : isDarkTheme ? 'bg-[#030710]' : 'bg-[#f5f3ef]'}`}>
                    <CoincidenceField rate={metrics.photonPairs} isDark={isDarkTheme} isEvening={isEveningTheme} />
                  </div>
                </div>
                <div className={`rounded-3xl border p-4 ${isDarkTheme ? 'border-slate-800/40 bg-slate-950/90' : 'border-slate-200/60 bg-white/90'}`}>
                  <p className="text-[9px] uppercase tracking-[0.35em] text-content-dim font-black mb-2">Timing Histogram</p>
                  <div className={`h-36 overflow-hidden rounded-2xl ${isEveningTheme ? 'bg-[#211915]' : isDarkTheme ? 'bg-[#030710]' : 'bg-[#f5f3ef]'}`}>
                    <TimingHistogram isDark={isDarkTheme} isEvening={isEveningTheme} />
                  </div>
                </div>
              </div>

              {/* Protocol health + events */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className={`rounded-3xl border p-4 ${isDarkTheme ? 'border-slate-800/40 bg-slate-950/90' : 'border-slate-200/60 bg-white/90'}`}>
                  <p className="text-[9px] uppercase tracking-[0.35em] text-content-dim font-black mb-3">Protocol Health</p>
                  <div className="space-y-3">
                    <div className={`rounded-2xl p-3 border ${isDarkTheme ? 'bg-slate-950/85 border-slate-800/40' : 'bg-slate-50/90 border-slate-200/60'}`}>
                      <div className="text-[8px] uppercase tracking-[0.35em] text-content-sub mb-1">Secure Key Rate</div>
                      <div className="text-2xl font-black" style={{ color: statColor.keyRate }}>{metrics.secureKeyRate.toFixed(1)} kbps</div>
                    </div>
                    <div className={`rounded-2xl p-3 border ${isDarkTheme ? 'bg-slate-950/85 border-slate-800/40' : 'bg-slate-50/90 border-slate-200/60'}`}>
                      <div className="text-[8px] uppercase tracking-[0.35em] text-content-sub mb-1">Channel Loss</div>
                      <div className="text-2xl font-black" style={{ color: statColor.channel }}>{metrics.channelLoss.toFixed(1)} dB</div>
                    </div>
                    <div className={`rounded-2xl p-3 border ${isDarkTheme ? 'bg-slate-950/85 border-slate-800/40' : 'bg-slate-50/90 border-slate-200/60'}`}>
                      <div className="text-[8px] uppercase tracking-[0.35em] text-content-sub mb-1">Heralding Efficiency</div>
                      <div className="text-2xl font-black" style={{ color: statColor.herald }}>{metrics.heralding.toFixed(1)}%</div>
                    </div>
                  </div>
                </div>

                <div className={`rounded-3xl border p-4 ${isDarkTheme ? 'border-slate-800/40 bg-slate-950/90' : 'border-slate-200/60 bg-white/90'}`}>
                  <p className="text-[9px] uppercase tracking-[0.35em] text-content-dim font-black mb-3">Simulated Event Feed</p>
                  <div className="space-y-3 text-[11px] text-content-main">
                    {events.slice(0, 2).map((event, index) => (
                      <div key={index} className={`rounded-2xl p-3 border ${isDarkTheme ? 'bg-slate-950/85 border-slate-800/40' : 'bg-slate-50/80 border-slate-200/50'}`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-bold text-content-main">{event.label}</span>
                          <span className="text-[8px] text-content-dim">{event.timestamp}</span>
                        </div>
                        <p className="text-[9px] text-content-dim leading-relaxed">{event.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            </ErrorBoundary>
          ) : (
            <div className={`rounded-3xl border p-4 backdrop-blur-lg ${isDarkTheme ? 'border-slate-800/40 bg-slate-950/85' : 'border-slate-200/60 bg-white/80'}`}>
              <p className="text-[9px] uppercase tracking-[0.35em] text-content-dim font-black mb-3">Compact summary</p>
              <div className="grid grid-cols-1 gap-3">
                {[
                  { label: 'Fidelity', value: `${metrics.fidelity.toFixed(1)}%`, color: gaugeMetrics[0].color },
                  { label: 'QBER', value: `${metrics.qber.toFixed(1)}%`, color: gaugeMetrics[1].color },
                  { label: 'Sync Efficiency', value: `${metrics.sync.toFixed(1)}%`, color: gaugeMetrics[2].color },
                  { label: 'Secure Key Rate', value: `${metrics.secureKeyRate.toFixed(1)} kbps`, color: statColor.keyRate },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between text-[11px]">
                    <span className="text-content-main">{item.label}</span>
                    <span className="font-black tabular-nums" style={{ color: item.color }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default SystemHUD;
