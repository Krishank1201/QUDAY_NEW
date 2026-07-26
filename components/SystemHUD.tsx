import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// ─── Mini Quantum Ring Gauge ────────────────────────────────────────────────
const QuantumRingGauge: React.FC<{
  value: number; max: number; color: string; size?: number;
}> = ({ value, max, color, size = 64 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const angleRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const DPR = window.devicePixelRatio || 1;
    const S = size * DPR;
    canvas.width = S;
    canvas.height = S;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    const cx = S / 2;
    const cy = S / 2;
    const R = cx * 0.8;
    const pct = Math.min(1, Math.max(0, value / max));

    const draw = () => {
      ctx.clearRect(0, 0, S, S);
      angleRef.current += 0.025;
      const t = angleRef.current;

      // Track ring
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 4 * DPR;
      ctx.stroke();

      // Progress arc
      ctx.beginPath();
      ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 4 * DPR;
      ctx.lineCap = 'round';
      ctx.shadowColor = color;
      ctx.shadowBlur = 10 * DPR;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Orbiting photon
      const px = cx + Math.cos(t) * R;
      const py = cy + Math.sin(t) * R;
      const orbitOpacity = 0.3 + 0.5 * pct;
      ctx.beginPath();
      ctx.arc(px, py, 2.5 * DPR, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 8 * DPR;
      ctx.globalAlpha = orbitOpacity;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [value, max, color, size]);

  return <canvas ref={canvasRef} style={{ width: size, height: size, display: 'block' }} />;
};

// ─── Quantum Heartbeat Oscilloscope ─────────────────────────────────────────
const QuantumHeartbeat: React.FC<{ fidelity: number; qber: number }> = ({ fidelity, qber }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const historyRef = useRef<{ fid: number; qber: number }[]>([]);
  const tRef = useRef(0);

  useEffect(() => {
    // Update history on metric change
    historyRef.current.push({ fid: fidelity, qber });
    if (historyRef.current.length > 80) {
      historyRef.current = historyRef.current.slice(-80);
    }
  }, [fidelity, qber]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const W = canvas.width = canvas.offsetWidth || 400;
      const H = canvas.height = canvas.offsetHeight || 80;
      ctx.clearRect(0, 0, W, H);
      tRef.current += 0.03;
      const t = tRef.current;

      const hist = historyRef.current;
      if (hist.length < 2) {
        animRef.current = requestAnimationFrame(draw);
        return;
      }

      const step = W / (hist.length - 1);

      // Fidelity wave (blue)
      ctx.beginPath();
      hist.forEach(({ fid }, i) => {
        const x = i * step;
        const y = H * 0.5 - (fid - 94) / 6 * H * 0.38;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.strokeStyle = 'rgba(56,189,248,0.85)';
      ctx.lineWidth = 1.8;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 6;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // QBER wave (orange)
      ctx.beginPath();
      hist.forEach(({ qber: q }, i) => {
        const x = i * step;
        const y = H * 0.5 + (q / 5) * H * 0.38;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.strokeStyle = 'rgba(249,115,22,0.75)';
      ctx.lineWidth = 1.5;
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 5;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Centerline
      ctx.beginPath();
      ctx.moveTo(0, H / 2);
      ctx.lineTo(W, H / 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Scan line pulse at the end
      const scanX = W - 2;
      const grd = ctx.createLinearGradient(scanX - 20, 0, scanX, 0);
      grd.addColorStop(0, 'transparent');
      grd.addColorStop(1, 'rgba(56,189,248,0.5)');
      ctx.fillStyle = grd;
      ctx.fillRect(scanX - 20, 0, 20, H);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return <canvas ref={canvasRef} className="w-full" style={{ height: 80 }} />;
};

// ─── Typing Log ─────────────────────────────────────────────────────────────
const TypingLog: React.FC<{ logs: string[] }> = ({ logs }) => {
  const [visibleLogs, setVisibleLogs] = useState<string[]>([]);
  const [currentLogIndex, setCurrentLogIndex] = useState(0);
  const [currentCharIndex, setCurrentCharIndex] = useState(0);

  useEffect(() => {
    if (currentLogIndex < logs.length) {
      const timer = setTimeout(() => {
        if (currentCharIndex < logs[currentLogIndex].length) {
          setCurrentCharIndex(prev => prev + 1);
        } else {
          setVisibleLogs(prev => [...prev, logs[currentLogIndex]]);
          setCurrentLogIndex(prev => prev + 1);
          setCurrentCharIndex(0);
        }
      }, 28);
      return () => clearTimeout(timer);
    }
  }, [currentLogIndex, currentCharIndex, logs]);

  return (
    <div className="space-y-1.5 font-mono text-[10px] uppercase tracking-tighter">
      {visibleLogs.map((log, i) => (
        <div key={i} className="text-content-dim/60 flex gap-2">
          <span className="text-quantum-500 opacity-40">[{i.toString().padStart(2, '0')}]</span>
          <span>{log}</span>
        </div>
      ))}
      {currentLogIndex < logs.length && (
        <div className="text-quantum-500 flex gap-2">
          <span className="text-quantum-500 opacity-40">[{currentLogIndex.toString().padStart(2, '0')}]</span>
          <span>
            {logs[currentLogIndex].substring(0, currentCharIndex)}
            <span className="animate-pulse">_</span>
          </span>
        </div>
      )}
    </div>
  );
};

// ─── Main SystemHUD ──────────────────────────────────────────────────────────
const SystemHUD: React.FC = () => {
  const [metrics, setMetrics] = useState(() => {
    const initialFidelity = 95.00;
    return {
      fidelity: initialFidelity,
      keyRate: 95.0,
      qber: (100 - initialFidelity) / 2,
      sync: 99.8,
      photonRate: 4820,
    };
  });

  const [uptimeSeconds, setUptimeSeconds] = useState(512405);
  const [showFull, setShowFull] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(prev => {
        const nextFidelity = 94.60 + Math.random() * 0.80;
        const nextQber = (100 - nextFidelity) / 2;
        return {
          fidelity: nextFidelity,
          keyRate: 90.0 + Math.random() * 10.0,
          qber: nextQber,
          sync: 99.4 + Math.random() * 0.6,
          photonRate: 4000 + Math.random() * 1500,
        };
      });
      setUptimeSeconds(prev => prev + 3);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const formatUptime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${String(h).padStart(3, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const logs = [
    'TRACE_SYNC: ESTABLISHED',
    'BBM92_PROTOCOL: ACTIVE',
    'ENTANGLEMENT_FIDELITY: OPTIMAL',
    'PHOTON_SOURCE: STABLE',
    'QUANTUM_CHANNEL_01: SECURE',
    'KEY_GEN: SYNCHRONIZING',
  ];

  const gauges = [
    { label: 'Fidelity', value: metrics.fidelity, max: 100, color: '#38bdf8', unit: '%', fmt: (v: number) => v.toFixed(2) },
    { label: 'QBER', value: metrics.qber, max: 10, color: '#f97316', unit: '%', fmt: (v: number) => v.toFixed(2) },
    { label: 'Key Rate', value: metrics.keyRate, max: 100, color: '#10b981', unit: 'Mb/s', fmt: (v: number) => v.toFixed(1) },
    { label: 'Sync', value: metrics.sync, max: 100, color: '#a855f7', unit: '%', fmt: (v: number) => v.toFixed(1) },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, x: 20 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      className="w-full max-w-md mx-auto lg:ml-auto"
    >
      <div className="glass-panel rounded-[2.5rem] p-7 border border-surface-border shadow-2xl relative overflow-hidden group">
        {/* Ambient glows */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-quantum-500/10 blur-[80px] rounded-full group-hover:bg-quantum-500/18 transition-colors duration-700" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-emerald-500/10 blur-[80px] rounded-full group-hover:bg-emerald-500/18 transition-colors duration-700" />

        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-quantum-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-quantum-500" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-content-dim">System Status • Live</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[8px] font-mono text-slate-500 tabular-nums">{formatUptime(uptimeSeconds)}</span>
              <div className="px-2 py-1 rounded-full bg-surface-panel border border-surface-border text-[8px] font-mono text-quantum-500 uppercase tracking-widest">
                Jena-01
              </div>
            </div>
          </div>

          {/* Live Quantum Ring Gauges */}
          <div className="grid grid-cols-4 gap-2 mb-5">
            {gauges.map((g, i) => (
              <div key={i} className="flex flex-col items-center gap-1.5 group/gauge relative p-2 rounded-2xl hover:bg-white/5 transition-colors">
                <div className="relative">
                  <QuantumRingGauge value={g.value} max={g.max} color={g.color} size={56} />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-[10px] font-mono font-black tabular-nums" style={{ color: g.color }}>
                      {g.fmt(g.value)}
                    </span>
                  </div>
                </div>
                <span className="text-[8px] font-mono uppercase tracking-widest text-content-dim text-center leading-tight">{g.label}</span>
                <span className="text-[7px] font-mono text-slate-600">{g.unit}</span>
              </div>
            ))}
          </div>

          {/* Live Oscilloscope */}
          <div className="rounded-2xl overflow-hidden border border-surface-border/30 bg-black/20 mb-5 relative">
            <div className="absolute top-2 left-3 text-[7px] font-mono text-blue-400/60 uppercase tracking-widest z-10 flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-blue-400 animate-pulse" />Fidelity
              <span className="ml-2 w-1 h-1 rounded-full bg-orange-400 animate-pulse" />QBER
            </div>
            <QuantumHeartbeat fidelity={metrics.fidelity} qber={metrics.qber} />
          </div>

          {/* Photon Rate Meter */}
          <div className="flex items-center justify-between px-3 py-2.5 rounded-2xl border border-surface-border/30 bg-black/10 mb-5">
            <div className="flex items-center gap-2">
              <iconify-icon icon="solar:atom-bold-duotone" class="text-purple-400" width="14"></iconify-icon>
              <span className="text-[9px] font-mono uppercase tracking-widest text-content-dim">Photon Pairs</span>
            </div>
            <div className="flex items-center gap-2">
              <motion.span
                key={Math.round(metrics.photonRate)}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-[13px] font-mono font-black tabular-nums text-purple-400"
              >
                {Math.round(metrics.photonRate).toLocaleString()}
              </motion.span>
              <span className="text-[7px] font-mono text-slate-600 uppercase">pairs/s</span>
            </div>
          </div>

          {/* Security Status Bar */}
          <div className="flex items-center justify-between px-3 py-2.5 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 mb-5">
            <div className="flex items-center gap-2">
              <iconify-icon icon="solar:shield-keyhole-bold-duotone" class="text-emerald-400" width="14"></iconify-icon>
              <span className="text-[9px] font-mono uppercase tracking-widest text-emerald-400/80">BBM92 Protocol</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#34d399]" />
              <span className="text-[8px] font-mono font-black text-emerald-400 uppercase tracking-widest">Secured</span>
            </div>
          </div>

          {/* Boot log */}
          <div
            className="rounded-2xl border border-surface-border/30 bg-black/20 px-3 py-3 cursor-pointer select-none"
            onClick={() => setShowFull(v => !v)}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[8px] font-mono uppercase tracking-widest text-slate-600">Channel Logs</span>
              <iconify-icon icon={showFull ? 'solar:alt-arrow-up-linear' : 'solar:alt-arrow-down-linear'} width="10" class="text-slate-600"></iconify-icon>
            </div>
            <AnimatePresence>
              {showFull && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <TypingLog logs={logs} />
                </motion.div>
              )}
            </AnimatePresence>
            {!showFull && (
              <div className="text-[9px] font-mono text-quantum-500/60 flex items-center gap-1">
                <span className="animate-pulse">▶</span>
                <span>All systems nominal — tap to expand</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default SystemHUD;
