import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import ErrorBoundary from './ErrorBoundary';
import { useCanvasLoop } from '../hooks/useCanvasLifecycle';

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
    { label: 'H', mean: 22, sigma: 6, color: 'rgba(34,211,238,0.95)' },
    { label: 'V', mean: 44, sigma: 7.5, color: 'rgba(16,185,129,0.90)' },
    { label: 'D', mean: 62, sigma: 6.8, color: 'rgba(249,115,22,0.92)' },
    { label: 'A', mean: 80, sigma: 8.2, color: 'rgba(168,85,247,0.88)' },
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
    { label: 'H', mean: 22, sigma: 6, color: 'rgba(3,105,161,0.98)' },
    { label: 'V', mean: 44, sigma: 7.5, color: 'rgba(4,120,87,0.95)' },
    { label: 'D', mean: 62, sigma: 6.8, color: 'rgba(194,65,12,0.96)' },
    { label: 'A', mean: 80, sigma: 8.2, color: 'rgba(109,40,217,0.94)' },
  ],
  sphereBg: 'rgba(232,228,220,0.98)',
  sphereGrad0: 'rgba(3,105,161,0.20)',
  sphereGrad1: 'rgba(232,228,220,0.96)',
  sphereBorder: 'rgba(8,16,37,0.22)',
  sphereVec: 'rgba(109,40,217,0.98)',
  gaugeOrbitStroke: (rgb: string, alpha: number) => `rgba(${rgb},${alpha})`,
};

// ──────────────────────────────────────────────────────────────
// QuantumOrbitGauge
// ──────────────────────────────────────────────────────────────
const QuantumOrbitGauge: React.FC<{
  value: number;
  max: number;
  color: string;
  size?: number;
  isDark?: boolean;
}> = React.memo(({ value, max, color, size = 64, isDark = true }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef(0);
  const valueRef = useRef(value);
  const maxRef = useRef(max);
  valueRef.current = value;
  maxRef.current = max;

  const rgb = useMemo(() => hexToRgb(color), [color]);

  useCanvasLoop(
    canvasRef,
    ({ ctx, width: W, height: H, isReducedMotion }) => {
      if (!isReducedMotion) phaseRef.current += 0.028;
      const t = phaseRef.current;
      const cx = W / 2;
      const cy = H / 2;
      const R = cx * 0.78;
      const pct = clamp(valueRef.current / maxRef.current, 0, 1);
      const innerAlpha = isDark ? 0.10 : 0.14;

      ctx.clearRect(0, 0, W, H);

      // outer glow halo
      ctx.beginPath();
      ctx.arc(cx, cy, R + 6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, ${isDark ? 0.07 : 0.10})`;
      ctx.fill();

      // orbit rings
      for (let ring = 0; ring < 3; ring += 1) {
        const radius = R - ring * (R * 0.16);
        ctx.strokeStyle = `rgba(${rgb}, ${isDark ? 0.24 - ring * 0.05 : 0.30 - ring * 0.06})`;
        ctx.lineWidth = 1.4 - ring * 0.25;
        ctx.setLineDash([4 + ring * 2, 8 + ring * 2]);
        ctx.lineDashOffset = t * (0.8 + ring * 0.3);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();

        const angle = t * (1 + ring * 0.4);
        const px = cx + Math.cos(angle) * radius;
        const py = cy + Math.sin(angle) * radius;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, 0.22)`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${isDark ? 0.88 - ring * 0.18 : 0.95 - ring * 0.18})`;
        ctx.fill();
      }
      ctx.setLineDash([]);

      // arc progress soft glow under-stroke + crisp arc
      const endAngle = -Math.PI / 2 + pct * Math.PI * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, R, -Math.PI / 2, endAngle);
      ctx.strokeStyle = `rgba(${rgb}, 0.24)`;
      ctx.lineWidth = isDark ? 8 : 8.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, R, -Math.PI / 2, endAngle);
      ctx.strokeStyle = color;
      ctx.lineWidth = isDark ? 4 : 4.5;
      ctx.stroke();

      // centre dot
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, ${innerAlpha})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    },
    { defaultWidth: size, defaultHeight: size, deps: [color, rgb, size, isDark] }
  );

  return <canvas ref={canvasRef} style={{ width: size, height: size, display: 'block' }} />;
});

// ──────────────────────────────────────────────────────────────
// QuantumTrend — Oscilloscope scanner with photon sparks
// ──────────────────────────────────────────────────────────────
const QuantumTrend: React.FC<{ history: { fidelity: number; qber: number }[]; isDark: boolean }> = React.memo(({ history, isDark }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef(0);
  const isDarkRef = useRef(isDark);
  const historyRef = useRef(history);
  historyRef.current = history;
  isDarkRef.current = isDark;

  const sparksRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; life: number }>>([]);
  const bgCacheRef = useRef<{ canvas: HTMLCanvasElement; w: number; h: number; isDark: boolean } | null>(null);
  const gradCacheRef = useRef<{
    w: number;
    h: number;
    isDark: boolean;
    fidG: CanvasGradient;
    qberG: CanvasGradient;
    scanG: CanvasGradient;
    fidRgb: string;
    qberRgb: string;
  } | null>(null);

  const ensureBgCache = (W: number, H: number, dark: boolean) => {
    const cached = bgCacheRef.current;
    if (cached && cached.w === W && cached.h === H && cached.isDark === dark) {
      return cached.canvas;
    }
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const octx = off.getContext('2d');
    if (octx) {
      const p = dark ? DARK_PALETTE : LIGHT_PALETTE;
      octx.fillStyle = dark ? 'rgba(5,10,22,1)' : 'rgba(248,246,242,1)';
      octx.fillRect(0, 0, W, H);

      // Dot-matrix background (cached once per resize/theme)
      const dotSpacing = 18;
      octx.fillStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,80,0.065)';
      octx.beginPath();
      for (let row = 0; row * dotSpacing < H + dotSpacing; row++) {
        const ox = (row % 2) * (dotSpacing / 2);
        const dy = row * dotSpacing;
        for (let col = 0; col * dotSpacing < W + dotSpacing; col++) {
          const dx = col * dotSpacing + ox;
          octx.moveTo(dx + 1.1, dy);
          octx.arc(dx, dy, 1.1, 0, Math.PI * 2);
        }
      }
      octx.fill();

      // Vertical axis ticks
      ['98%', '97%', '96%'].forEach((label, i) => {
        const y = H * (0.18 + i * 0.20);
        octx.strokeStyle = p.gridLine;
        octx.lineWidth = 0.7;
        octx.setLineDash([3, 5]);
        octx.beginPath();
        octx.moveTo(0, y);
        octx.lineTo(W, y);
        octx.stroke();
        octx.setLineDash([]);
        octx.fillStyle = p.textDim;
        octx.font = '500 9px Inter, monospace';
        octx.fillText(label, 4, y - 3);
      });
    }
    bgCacheRef.current = { canvas: off, w: W, h: H, isDark: dark };
    return off;
  };

  useCanvasLoop(
    canvasRef,
    ({ ctx, width: W, height: H, isReducedMotion }) => {
      if (!isReducedMotion) phaseRef.current += 0.025;
      const t = phaseRef.current;
      const dark = isDarkRef.current;
      const p = dark ? DARK_PALETTE : LIGHT_PALETTE;
      const data = historyRef.current.slice(-60);

      // Draw cached static background
      const bgCanvas = ensureBgCache(W, H, dark);
      ctx.drawImage(bgCanvas, 0, 0, W, H);

      if (data.length < 2) return;

      // Cache gradients per (W, H, dark)
      let grads = gradCacheRef.current;
      if (!grads || grads.w !== W || grads.h !== H || grads.isDark !== dark) {
        const qberG = ctx.createLinearGradient(0, H, 0, H * 0.3);
        qberG.addColorStop(0, p.qberFill);
        qberG.addColorStop(1, 'transparent');

        const fidG = ctx.createLinearGradient(0, 0, 0, H);
        fidG.addColorStop(0, p.fidelityFill);
        fidG.addColorStop(1, 'transparent');

        const scanG = ctx.createLinearGradient(-24, 0, 24, 0);
        scanG.addColorStop(0, 'transparent');
        scanG.addColorStop(0.5, dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,120,0.10)');
        scanG.addColorStop(1, 'transparent');

        grads = {
          w: W,
          h: H,
          isDark: dark,
          fidG,
          qberG,
          scanG,
          fidRgb: hexToRgb(p.fidelityStroke),
          qberRgb: hexToRgb(p.qberStroke),
        };
        gradCacheRef.current = grads;
      }

      const xStep = W / (data.length - 1);
      const mapFid = (v: number) => H - ((v - 94) / 6) * (H * 0.60) - H * 0.16;
      const mapQber = (v: number) => H - (v / 5) * (H * 0.55) - H * 0.18;

      // QBER area + line
      ctx.beginPath();
      for (let i = 0; i < data.length; i++) {
        const x = i * xStep;
        const y = mapQber(data[i].qber) + Math.cos(i * 0.3 + t * 0.9) * 1.4;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineJoin = 'round';
      ctx.setLineDash([8, 5]);
      ctx.strokeStyle = `rgba(${grads.qberRgb}, 0.22)`;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = p.qberStroke;
      ctx.lineWidth = 1.8 + Math.sin(t * 3) * 0.4;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.lineTo((data.length - 1) * xStep, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fillStyle = grads.qberG;
      ctx.fill();

      // Fidelity area + line
      ctx.beginPath();
      for (let i = 0; i < data.length; i++) {
        const x = i * xStep;
        const y = mapFid(data[i].fidelity) + Math.sin(i * 0.25 + t) * 1.3;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${grads.fidRgb}, 0.22)`;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = p.fidelityStroke;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.lineTo((data.length - 1) * xStep, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fillStyle = grads.fidG;
      ctx.fill();

      // Scanline cursor
      const scanX = ((t * 28) % (W + 40)) - 20;
      ctx.save();
      ctx.translate(scanX, 0);
      ctx.fillStyle = grads.scanG;
      ctx.fillRect(-24, 0, 48, H);
      ctx.restore();

      // Live cursor + sparks
      const lastIdx = data.length - 1;
      const curX = lastIdx * xStep;
      const curY = mapFid(data[lastIdx].fidelity) + Math.sin(lastIdx * 0.25 + t) * 1.3;

      const sparks = sparksRef.current;
      if (!isReducedMotion && Math.random() < 0.3 && sparks.length < 24) {
        sparks.push({
          x: curX,
          y: curY,
          vx: (Math.random() - 0.5) * 3.5,
          vy: -Math.random() * 3.5 - 0.5,
          life: 1,
        });
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.12;
        s.life -= 0.06;
        if (s.life <= 0.04) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.8 * s.life, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${grads.fidRgb}, ${s.life * 0.9})`;
        ctx.fill();
      }

      // Pulsing live cursor ring + dot
      const ringR = 6 + Math.sin(t * 5) * 2.5;
      ctx.beginPath();
      ctx.arc(curX, curY, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${grads.fidRgb}, ${0.5 - (ringR - 6) / 10})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(curX, curY, 7, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${grads.fidRgb}, 0.25)`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(curX, curY, 4, 0, Math.PI * 2);
      ctx.fillStyle = p.fidelityStroke;
      ctx.fill();

      // QBER cursor
      const qCurY = mapQber(data[lastIdx].qber) + Math.cos(lastIdx * 0.3 + t * 0.9) * 1.4;
      ctx.beginPath();
      ctx.arc(curX, qCurY, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${grads.qberRgb}, 0.25)`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(curX, qCurY, 4, 0, Math.PI * 2);
      ctx.fillStyle = p.qberStroke;
      ctx.fill();

      // Legend pills
      const pill = (x: number, y: number, color: string, label: string, dashed: boolean) => {
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';
        ctx.beginPath();
        const pw = 78;
        const ph = 18;
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, y - 13, pw, ph, 9);
        } else {
          ctx.rect(x, y - 13, pw, ph);
        }
        ctx.fill();
        if (dashed) {
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 8, y - 4);
          ctx.lineTo(x + 22, y - 4);
          ctx.stroke();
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
      };
      pill(8, 20, p.fidelityStroke, 'Fidelity', false);
      pill(8, H - 6, p.qberStroke, 'QBER', true);

      ctx.fillStyle = p.textDim;
      ctx.font = '500 9px Inter, monospace';
      ctx.fillText(`${Math.round(data.length * 3)}s`, W - 28, H - 6);
    },
    { defaultWidth: 420, defaultHeight: 170, deps: [isDark] }
  );

  return <canvas ref={canvasRef} className="w-full rounded-2xl" style={{ height: 170 }} />;
});

// ──────────────────────────────────────────────────────────────
// CoincidenceField — Entanglement Web (neural proximity mesh)
// ──────────────────────────────────────────────────────────────
const CoincidenceField: React.FC<{ rate: number; isDark: boolean }> = React.memo(({ rate, isDark }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodesRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; r: number }>>([]);
  const phaseRef = useRef(0);
  const isDarkRef = useRef(isDark);
  const rateRef = useRef(rate);
  rateRef.current = rate;
  isDarkRef.current = isDark;

  const bgCacheRef = useRef<{ canvas: HTMLCanvasElement; w: number; h: number; isDark: boolean } | null>(null);

  const ensureBgCache = (W: number, H: number, dark: boolean) => {
    const cached = bgCacheRef.current;
    if (cached && cached.w === W && cached.h === H && cached.isDark === dark) {
      return cached.canvas;
    }
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const octx = off.getContext('2d');
    if (octx) {
      const p = dark ? DARK_PALETTE : LIGHT_PALETTE;
      octx.fillStyle = p.bg;
      octx.fillRect(0, 0, W, H);

      const cx = W / 2;
      const cy = H / 2;
      for (let ring = 1; ring <= 4; ring++) {
        const r = (Math.min(W, H) / 2) * (ring / 4) * 0.92;
        const alpha = 0.07 + (ring === 4 ? 0.05 : 0);
        octx.beginPath();
        octx.arc(cx, cy, r, 0, Math.PI * 2);
        octx.strokeStyle = dark ? `rgba(34,211,238,${alpha})` : `rgba(2,132,199,${alpha})`;
        octx.lineWidth = ring === 4 ? 1.2 : 0.7;
        octx.stroke();
      }
      octx.strokeStyle = dark ? 'rgba(34,211,238,0.07)' : 'rgba(2,132,199,0.07)';
      octx.lineWidth = 0.7;
      octx.beginPath();
      octx.moveTo(cx, 0);
      octx.lineTo(cx, H);
      octx.moveTo(0, cy);
      octx.lineTo(W, cy);
      octx.stroke();
    }
    bgCacheRef.current = { canvas: off, w: W, h: H, isDark: dark };
    return off;
  };

  useCanvasLoop(
    canvasRef,
    ({ ctx, width: W, height: H, isReducedMotion, isMobile }) => {
      const targetCount = isMobile ? 14 : 22;
      if (nodesRef.current.length !== targetCount) {
        nodesRef.current = Array.from({ length: targetCount }, () => ({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.6,
          vy: (Math.random() - 0.5) * 0.6,
          r: 1.8 + Math.random() * 2.2,
        }));
      }

      if (!isReducedMotion) phaseRef.current += 0.022;
      const t = phaseRef.current;
      const dark = isDarkRef.current;
      const currentRate = rateRef.current;
      const density = clamp(currentRate / 8000, 0.35, 1);
      const p = dark ? DARK_PALETTE : LIGHT_PALETTE;

      const bgCanvas = ensureBgCache(W, H, dark);
      ctx.drawImage(bgCanvas, 0, 0, W, H);

      const nodes = nodesRef.current;
      if (!isReducedMotion) {
        for (let i = 0; i < nodes.length; i++) {
          const node = nodes[i];
          node.x += node.vx + Math.sin(t * 0.7 + node.y * 0.04) * 0.25;
          node.y += node.vy + Math.cos(t * 0.6 + node.x * 0.04) * 0.25;
          if (node.x < 0 || node.x > W) node.vx *= -1;
          if (node.y < 0 || node.y > H) node.vy *= -1;
          node.x = clamp(node.x, 0, W);
          node.y = clamp(node.y, 0, H);
        }
      }

      // Draw edges without per-edge createLinearGradient allocations
      const maxDist = 62 + density * 28;
      const maxDistSq = maxDist * maxDist;
      const edgeRgb = dark ? '34,211,238' : '2,132,199';
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxDistSq) {
            const dist = Math.sqrt(distSq);
            const strength = (1 - dist / maxDist) * density;
            const pulseAlpha = strength * (0.55 + 0.3 * Math.sin(t * 2.5 + i * 0.7 + j * 0.5));
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(${edgeRgb},${pulseAlpha})`;
            ctx.lineWidth = strength * 1.8;
            ctx.stroke();
          }
        }
      }

      // Draw node dots + soft halo (no shadowBlur)
      const dotRgb = dark ? '34,211,238' : '2,132,199';
      const dotAlpha = 0.7 + density * 0.2;
      for (let idx = 0; idx < nodes.length; idx++) {
        const node = nodes[idx];
        const pulse = 0.6 + 0.4 * Math.sin(t * 2 + idx * 0.9);
        const r = node.r * (1 + density * 0.6) * pulse;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r * 1.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${dotRgb}, ${0.14 * density})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${dotRgb},${dotAlpha})`;
        ctx.fill();
      }

      ctx.fillStyle = p.textDim;
      ctx.font = '600 9px Inter, monospace';
      ctx.fillText(`${Math.round(currentRate)} pairs/s`, 8, H - 8);
    },
    { defaultWidth: 200, defaultHeight: 144, deps: [isDark] }
  );

  return <canvas ref={canvasRef} className="w-full h-full rounded-2xl" />;
});

// ──────────────────────────────────────────────────────────────
// TimingHistogram — Radial Polar Bar Chart
// ──────────────────────────────────────────────────────────────
const HIST_BASES = [
  { label: 'H', sectorStart: -Math.PI / 2, sectorSpan: Math.PI / 2, sigma: 0.18, peakVal: 0.92 },
  { label: 'V', sectorStart: 0, sectorSpan: Math.PI / 2, sigma: 0.15, peakVal: 0.85 },
  { label: 'D', sectorStart: Math.PI / 2, sectorSpan: Math.PI / 2, sigma: 0.20, peakVal: 0.78 },
  { label: 'A', sectorStart: Math.PI, sectorSpan: Math.PI / 2, sigma: 0.17, peakVal: 0.88 },
];
const HIST_BAR_COUNT = 24;
const HIST_GAUSSIAN = HIST_BASES.map((base) =>
  Array.from({ length: HIST_BAR_COUNT }, (_, i) => {
    const norm = i / (HIST_BAR_COUNT - 1);
    return Math.exp(-((norm - 0.5) ** 2) / (2 * base.sigma * base.sigma)) * base.peakVal;
  })
);

const TimingHistogram: React.FC<{ isDark: boolean }> = React.memo(({ isDark }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef(0);
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;
  const bgCacheRef = useRef<{ canvas: HTMLCanvasElement; w: number; h: number; isDark: boolean } | null>(null);

  const ensureBgCache = (W: number, H: number, dark: boolean) => {
    const cached = bgCacheRef.current;
    if (cached && cached.w === W && cached.h === H && cached.isDark === dark) {
      return cached.canvas;
    }
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const octx = off.getContext('2d');
    if (octx) {
      const p = dark ? DARK_PALETTE : LIGHT_PALETTE;
      const cx = W / 2;
      const cy = H / 2;
      const maxR = Math.min(W, H) * 0.46;
      const minR = maxR * 0.22;

      octx.fillStyle = p.bg;
      octx.fillRect(0, 0, W, H);

      for (let ring = 1; ring <= 3; ring++) {
        const r = minR + (maxR - minR) * (ring / 3);
        octx.beginPath();
        octx.arc(cx, cy, r, 0, Math.PI * 2);
        octx.strokeStyle = p.gridLine;
        octx.lineWidth = 0.8;
        octx.stroke();
      }
      for (let q = 0; q < 4; q++) {
        const ang = q * (Math.PI / 2) - Math.PI / 2;
        octx.beginPath();
        octx.moveTo(cx + Math.cos(ang) * minR, cy + Math.sin(ang) * minR);
        octx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
        octx.strokeStyle = p.gridLine;
        octx.lineWidth = 0.8;
        octx.stroke();
      }

      // Static axis labels & title
      const colors = dark
        ? ['#22d3ee', '#10b981', '#f97316', '#a855f7']
        : ['#0284c7', '#059669', '#ea580c', '#7c3aed'];
      const labelAngles = [-Math.PI / 4, Math.PI / 4, (3 * Math.PI) / 4, -(3 * Math.PI) / 4];
      octx.font = '700 11px Inter, sans-serif';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      ['H', 'V', 'D', 'A'].forEach((label, i) => {
        const ang = labelAngles[i];
        octx.fillStyle = colors[i];
        octx.fillText(label, cx + Math.cos(ang) * (maxR + 10), cy + Math.sin(ang) * (maxR + 10));
      });
      octx.textAlign = 'left';
      octx.textBaseline = 'alphabetic';
      octx.fillStyle = p.textDim;
      octx.font = '600 9px Inter, sans-serif';
      octx.fillText('Jitter profile — polar', 6, H - 6);
    }
    bgCacheRef.current = { canvas: off, w: W, h: H, isDark: dark };
    return off;
  };

  useCanvasLoop(
    canvasRef,
    ({ ctx, width: W, height: H, isReducedMotion }) => {
      if (!isReducedMotion) phaseRef.current += 0.018;
      const t = phaseRef.current;
      const dark = isDarkRef.current;
      const cx = W / 2;
      const cy = H / 2;
      const maxR = Math.min(W, H) * 0.46;
      const minR = maxR * 0.22;

      const bgCanvas = ensureBgCache(W, H, dark);
      ctx.drawImage(bgCanvas, 0, 0, W, H);

      const rgbs = dark
        ? ['34,211,238', '16,185,129', '249,115,22', '168,85,247']
        : ['2,132,199', '5,150,105', '234,88,12', '124,58,237'];

      for (let bIdx = 0; bIdx < HIST_BASES.length; bIdx++) {
        const base = HIST_BASES[bIdx];
        const rgb = rgbs[bIdx];
        const barSpan = (base.sectorSpan - 0.06) / HIST_BAR_COUNT;
        const gArr = HIST_GAUSSIAN[bIdx];

        for (let i = 0; i < HIST_BAR_COUNT; i++) {
          const g = gArr[i];
          const animated = g * (1 + Math.sin(t * 1.8 + bIdx * 1.2 + i * 0.4) * 0.06);
          const barR = minR + (maxR - minR) * animated;

          const ang = base.sectorStart + 0.03 + i * barSpan;
          const angEnd = ang + barSpan * 0.78;

          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * minR, cy + Math.sin(ang) * minR);
          ctx.arc(cx, cy, barR, ang, angEnd);
          ctx.lineTo(cx + Math.cos(angEnd) * minR, cy + Math.sin(angEnd) * minR);
          ctx.arc(cx, cy, minR, angEnd, ang, true);
          ctx.closePath();

          const baseAlpha = 0.25 + animated * 0.55;
          ctx.fillStyle = `rgba(${rgb},${baseAlpha * 0.78})`;
          ctx.fill();

          if (animated > 0.5) {
            ctx.beginPath();
            ctx.arc(cx, cy, barR, ang, angEnd);
            ctx.strokeStyle = `rgba(${rgb},${0.85 * animated})`;
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }
        }
      }

      // Centre disc
      ctx.beginPath();
      ctx.arc(cx, cy, minR, 0, Math.PI * 2);
      ctx.fillStyle = dark ? 'rgba(5,10,22,0.95)' : 'rgba(248,246,242,0.96)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, minR * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = dark ? 'rgba(34,211,238,0.16)' : 'rgba(2,132,199,0.14)';
      ctx.fill();
    },
    { defaultWidth: 240, defaultHeight: 144, deps: [isDark] }
  );

  return <canvas ref={canvasRef} className="w-full h-full rounded-2xl" />;
});

// ──────────────────────────────────────────────────────────────
// PolarizationSphere — Enhanced Bloch Sphere with wireframe + trail
// ──────────────────────────────────────────────────────────────
const PolarizationSphere: React.FC<{ theta: number; phi: number; isDark: boolean }> = ({ theta, phi, isDark }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const phaseRef = useRef(0);
  const trailRef = useRef<Array<{ px: number; py: number; age: number }>>([]);
  const isDarkRef = useRef(isDark);
  useEffect(() => { isDarkRef.current = isDark; }, [isDark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const W = canvas.width = canvas.offsetWidth || 220;
      const H = canvas.height = canvas.offsetHeight || 192;
      const cx = W / 2;
      const cy = H / 2;
      const R = Math.min(W, H) * 0.40;
      ctx.clearRect(0, 0, W, H);
      phaseRef.current += 0.012;
      const t = phaseRef.current;
      const p = isDarkRef.current ? DARK_PALETTE : LIGHT_PALETTE;

      // ── Outer glow halo
      const outerG = ctx.createRadialGradient(cx, cy, R * 0.7, cx, cy, R + 22);
      outerG.addColorStop(0, 'transparent');
      outerG.addColorStop(1, isDarkRef.current ? 'rgba(34,211,238,0.06)' : 'rgba(2,132,199,0.07)');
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
        { label: '+Z', x: cx, y: cy - R - 14 },
        { label: '−Z', x: cx, y: cy + R + 14 },
        { label: '+X', x: cx + R + 14, y: cy },
        { label: '−X', x: cx - R - 14, y: cy },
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
      const precPhi = phi + t * 0.35;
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
      const vecColor = isDarkRef.current ? '#a855f7' : '#7c3aed';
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

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [theta, phi, isDark]);

  return <canvas ref={canvasRef} className="w-full rounded-2xl" style={{ height: 192 }} />;
};

import { TelemetryMetrics } from '../types';
import { useTelemetry, useTelemetryHistory } from '../services/telemetryStore';

const formatTimestamp = (date: Date) => date.toLocaleTimeString('en-US', { hour12: false });

const ACTION_LIST = [
  { label: 'Link Stable', detail: 'Timing lock maintained across the fiber channel.' },
  { label: 'QBER Check', detail: 'QBER remains within secure bounds.' },
  { label: 'Secure Rekey', detail: 'Key material will rotate after current session.' },
  { label: 'Photon Drift', detail: 'Photon arrival histogram is calibrated.' },
  { label: 'Detector Sync', detail: 'Single-photon detectors are aligned.' },
];

interface SystemHUDProps {
  telemetry?: TelemetryMetrics;
}

// ──────────────────────────────────────────────────────────────
// SystemHUD — main component
// ──────────────────────────────────────────────────────────────
const SystemHUD: React.FC<SystemHUDProps> = React.memo(({ telemetry: externalTelemetry }) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(false);

  const storeMetrics = useTelemetry();
  const storeHistory = useTelemetryHistory();
  const metrics = externalTelemetry ?? storeMetrics;
  const history = storeHistory;

  const [events, setEvents] = useState(() => [
    { label: 'Link Stable', detail: 'Timing lock maintained across the fiber channel.', timestamp: formatTimestamp(new Date()) },
    { label: 'Entanglement Verified', detail: 'Bell visibility above secure threshold.', timestamp: formatTimestamp(new Date(Date.now() - 47000)) },
    { label: 'Rekey Scheduled', detail: 'Next key refresh scheduled in 15 min.', timestamp: formatTimestamp(new Date(Date.now() - 88000)) },
  ]);

  useEffect(() => {
    const updateTheme = () => {
      setIsDarkTheme(document.documentElement.classList.contains('theme-uv'));
    };
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current !== null) {
        window.clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  // Append an operational event occasionally on telemetry ticks only when expanded
  const isFirstTickRef = useRef(true);
  useEffect(() => {
    if (isFirstTickRef.current) {
      isFirstTickRef.current = false;
      return;
    }
    if (!expanded) return;
    if (Math.random() > 0.5) {
      const nextEvent = ACTION_LIST[Math.floor(Math.random() * ACTION_LIST.length)];
      setEvents(prev => [{ ...nextEvent, timestamp: formatTimestamp(new Date()) }, ...prev].slice(0, 4));
    }
  }, [metrics, expanded]);

  const activityInsights = useMemo(() => {
    const recentFidelity = history.map(point => point.fidelity).slice(-5);
    const recentQber = history.map(point => point.qber).slice(-5);
    const qberDelta = recentQber.length > 1 ? recentQber[recentQber.length - 1] - recentQber[0] : 0;

    return [
      `Fidelity remains above ${metrics.fidelity.toFixed(2)}%, validating entanglement coherence.`,
      qberDelta > 0.12
        ? `QBER rose by ${qberDelta.toFixed(2)}% over the last cycle; investigate polarizer alignment.`
        : `QBER remains stable at ${metrics.qber.toFixed(2)}%, within secure thresholds.`,
      `Secure key throughput is ${metrics.secureKeyRate.toFixed(1)} kbps, consistent with current detector efficiency.`,
      metrics.channelLoss > 8
        ? `Channel attenuation is ${metrics.channelLoss.toFixed(1)} dB; monitor fiber losses closely.`
        : `Channel loss is healthy at ${metrics.channelLoss.toFixed(1)} dB for the current metro fiber span.`,
    ];
  }, [history, metrics]);

  // Gauge colors differ per theme
  const gaugeMetrics = isDarkTheme
    ? [
      { label: 'State Fidelity', value: metrics.fidelity, max: 100, unit: '%', color: '#22d3ee' },
      { label: 'QBER', value: metrics.qber, max: 5, unit: '%', color: '#f97316' },
      { label: 'Sync Efficiency', value: metrics.sync, max: 100, unit: '%', color: '#a855f7' },
    ]
    : [
      { label: 'State Fidelity', value: metrics.fidelity, max: 100, unit: '%', color: '#0369a1' },
      { label: 'QBER', value: metrics.qber, max: 5, unit: '%', color: '#b91c1c' },
      { label: 'Sync Efficiency', value: metrics.sync, max: 100, unit: '%', color: '#6d28d9' },
    ];

  // Theme-specific stat card text colors
  const statColor = {
    keyRate: isDarkTheme ? '#22d3ee' : '#0369a1',
    channel: isDarkTheme ? '#10b981' : '#047857',
    herald: isDarkTheme ? '#a855f7' : '#6d28d9',
  };

  return (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="w-full max-w-2xl mx-auto lg:ml-auto"
    >
      <div className="glass-panel rounded-[2.5rem] p-5 border border-surface-border shadow-2xl relative overflow-hidden group">
        {/* Ambient glow orbs */}
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-quantum-500/10 blur-[80px] rounded-full group-hover:bg-quantum-500/18 transition-colors duration-700" />
        <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-emerald-500/10 blur-[80px] rounded-full group-hover:bg-emerald-500/18 transition-colors duration-700" />

        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-center justify-between mb-4 gap-4">
            <div className="flex items-center gap-3">
              <div className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-quantum-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-quantum-500" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-content-dim">Quantum Operations Dashboard</span>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(prev => !prev)}
              className="px-4 py-2 rounded-full border border-surface-border bg-surface-panel text-[10px] font-black uppercase tracking-[0.25em] text-content-main hover:bg-quantum-500/10 transition-colors"
            >
              {expanded ? 'Collapse' : 'View system'}
            </button>
          </div>

          {/* Status row */}
          <div className="flex items-center justify-between mb-4 gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.35em] text-content-dim font-black">Link Status</p>
              <div className="mt-2 text-sm text-content-main font-semibold">{expanded ? 'Expanded view enabled' : 'Compact summary mode'}</div>
            </div>
            <span className="text-[8px] font-mono text-slate-500 tabular-nums">{formatTimestamp(new Date())}</span>
          </div>

          {/* Gauges */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            {gaugeMetrics.slice(0, expanded ? 4 : 2).map(metric => (
              <div
                key={metric.label}
                className={`rounded-2xl border p-3 text-center transition-colors ${
                  isDarkTheme
                    ? 'border-slate-800/40 bg-slate-950/90'
                    : 'border-slate-200/60 bg-white/90'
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
            <ErrorBoundary title="Quantum Telemetry Visualization" onReset={() => { }}>
              <div className="max-h-[66vh] overflow-y-auto space-y-4 pr-3 scroll-smooth scrollbar-thin scrollbar-thumb-quantum-500/40 scrollbar-track-transparent">

                {/* Trend chart */}
                <div className={`rounded-3xl border p-4 ${isDarkTheme ? 'border-slate-800/40 bg-slate-950/90' : 'border-slate-200/60 bg-white/90'}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.35em] text-content-dim font-black">Fidelity / QBER Trend</p>
                      <h3 className="text-lg font-black text-content-main">Quantum Channel Telemetry</h3>
                    </div>
                    <span className="text-[8px] text-content-dim uppercase tracking-[0.35em]">Real-Time</span>
                  </div>
                  <QuantumTrend history={history} isDark={isDarkTheme} />
                </div>

                {/* Coincidence + Histogram */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className={`rounded-3xl border p-4 ${isDarkTheme ? 'border-slate-800/40 bg-slate-950/90' : 'border-slate-200/60 bg-white/90'}`}>
                    <p className="text-[9px] uppercase tracking-[0.35em] text-content-dim font-black mb-2">Coincidence Field</p>
                    <div className={`h-36 overflow-hidden rounded-2xl ${isDarkTheme ? 'bg-[#030710]' : 'bg-[#f5f3ef]'}`}>
                      <CoincidenceField rate={metrics.photonPairs} isDark={isDarkTheme} />
                    </div>
                  </div>
                  <div className={`rounded-3xl border p-4 ${isDarkTheme ? 'border-slate-800/40 bg-slate-950/90' : 'border-slate-200/60 bg-white/90'}`}>
                    <p className="text-[9px] uppercase tracking-[0.35em] text-content-dim font-black mb-2">Timing Histogram</p>
                    <div className={`h-36 overflow-hidden rounded-2xl ${isDarkTheme ? 'bg-[#030710]' : 'bg-[#f5f3ef]'}`}>
                      <TimingHistogram isDark={isDarkTheme} />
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
                    <p className="text-[9px] uppercase tracking-[0.35em] text-content-dim font-black mb-3">Live Event Feed</p>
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
            <div className={`rounded-3xl border p-4 ${isDarkTheme ? 'border-slate-800/40 bg-slate-950/90' : 'border-slate-200/60 bg-white/90'}`}>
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
});

export default SystemHUD;
