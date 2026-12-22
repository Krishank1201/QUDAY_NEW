import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Language } from '../types';
import { useAnimationGate } from '../hooks/useAnimationGate';

interface ConsultancyPageProps {
  lang: Language;
  content: any;
  onBack: () => void;
  onNavigate: (page: string) => void;
}

const ConsultancyPage: React.FC<ConsultancyPageProps> = ({ lang, content, onBack, onNavigate }) => {
  const [activeCase, setActiveCase] = useState(content.useCases[0].id);
  const [isUV, setIsUV] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { shouldRender, shouldAnimate } = useAnimationGate(canvasRef);

  // Track theme
  useEffect(() => {
    const update = () => setIsUV(document.documentElement.classList.contains('theme-uv'));
    update();
    const obs = new MutationObserver(update);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  // Ambient particle canvas (same pattern as SoftwarePage)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldRender) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let animId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight);
    const onResize = () => {
      width = canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const particles = Array.from({ length: 32 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      size: Math.random() * 2 + 0.8,
      phase: Math.random() * Math.PI * 2,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const uv = document.documentElement.classList.contains('theme-uv');
      const dotColor = uv ? 'rgba(168,85,247,0.4)' : 'rgba(234,88,12,0.18)';
      const lineColor = uv ? 'rgba(6,182,212,0.07)' : 'rgba(249,115,22,0.05)';
      particles.forEach((p, i) => {
        p.x += p.vx; p.y += p.vy; p.phase += 0.018;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;
        const r = Math.max(0.4, p.size + Math.sin(p.phase) * 0.5);
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = dotColor; ctx.fill();
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 130) {
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = lineColor; ctx.lineWidth = (1 - d / 130) * 0.7; ctx.stroke();
          }
        }
      });
      if (shouldAnimate) animId = requestAnimationFrame(draw);
    };
    if (shouldRender) draw();
    return () => { window.removeEventListener('resize', onResize); cancelAnimationFrame(animId); };
  }, [shouldAnimate, shouldRender]);

  const stats = [
    { label: 'Protocols', value: `${content.protocols?.length ?? 4}+` },
    { label: 'Deployment', value: '3–6 Mo' },
    { label: 'Target', value: 'EuroQCI / ISO' },
  ];

  return (
    <div className="pt-20 min-h-screen bg-surface-base relative z-20 overflow-hidden w-full">
      {/* Ambient canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 pointer-events-none mix-blend-screen opacity-60"
        style={{ zIndex: 0 }}
      />

      {/* Top gradient accent */}
      <div
        className="absolute top-0 inset-x-0 h-[420px] pointer-events-none"
        style={{
          zIndex: 1,
          background: isUV
            ? 'radial-gradient(ellipse at 80% 0%, rgba(168,85,247,0.14) 0%, transparent 55%), radial-gradient(ellipse at 20% 10%, rgba(6,182,212,0.08) 0%, transparent 40%)'
            : 'radial-gradient(ellipse at 80% 0%, rgba(249,115,22,0.10) 0%, transparent 50%), radial-gradient(ellipse at 20% 10%, rgba(234,88,12,0.06) 0%, transparent 40%)',
        }}
      />

      <div className="max-w-7xl mx-auto px-6 relative" style={{ zIndex: 2 }}>
        {/* Back button */}
        <div className="pt-8 mb-10">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-content-dim hover:text-quantum-500 transition-colors interactive"
          >
            <iconify-icon icon="solar:arrow-left-linear"></iconify-icon>
            {lang === Language.EN ? 'Back to Core' : 'Zurück zum Kern'}
          </button>
        </div>

        {/* ── Hero ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 mb-20 items-center">
          <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }}>
            {/* Tag */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-quantum-500/25 bg-quantum-500/6 backdrop-blur-md mb-8">
              <span className="w-1.5 h-1.5 rounded-full bg-quantum-500 animate-pulse" />
              <span className="text-[9px] font-mono font-bold text-quantum-500 uppercase tracking-widest">Quantum Decoded</span>
            </div>

            <h1 className="text-5xl md:text-7xl font-black font-display text-content-main mb-6 leading-[0.9] tracking-tighter">
              {content.hero.title.split(' ').map((word: string, i: number) => (
                <span key={i} className={i === 1 ? 'text-gradient-main' : ''}>{word} </span>
              ))}
            </h1>

            <p className="text-lg text-content-dim font-light leading-relaxed mb-8 max-w-lg">
              {content.hero.desc}
            </p>

            {/* Stat chips */}
            <div className="flex flex-wrap gap-3 mb-10">
              {stats.map((s) => (
                <div key={s.label} className="glass-panel px-5 py-3 rounded-2xl flex flex-col items-center min-w-[80px]">
                  <span className="text-lg font-black text-quantum-500 leading-none">{s.value}</span>
                  <span className="text-[9px] font-mono uppercase tracking-widest text-content-sub mt-1">{s.label}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-4">
              <button
                onClick={() => onNavigate('contact')}
                className="px-8 py-4 bg-quantum-500 text-surface-base font-black text-xs uppercase tracking-[0.2em] rounded-full hover:shadow-lg hover:shadow-quantum-500/40 hover:scale-105 transition-all duration-300 interactive"
              >
                {content.hero.cta}
              </button>
              <button
                onClick={() => document.getElementById('use-cases')?.scrollIntoView({ behavior: 'smooth' })}
                className="px-8 py-4 border-2 border-surface-border text-content-main font-black text-xs uppercase tracking-[0.2em] rounded-full hover:border-quantum-500 hover:text-quantum-500 hover:bg-quantum-500/8 hover:scale-105 transition-all duration-300 interactive"
              >
                {lang === Language.EN ? 'View Use Cases' : 'Anwendungsfälle'}
              </button>
            </div>
          </motion.div>

          {/* Hero right — quantum compliance card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="relative"
          >
            <div className="glass-panel rounded-[3rem] p-10 flex flex-col justify-center relative overflow-hidden min-h-[360px]">
              {/* Decorative SVG orbit rings */}
              <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none" viewBox="0 0 400 360">
                <ellipse cx="200" cy="180" rx="160" ry="60" stroke="currentColor" strokeWidth="1" fill="none" className="text-quantum-500" />
                <ellipse cx="200" cy="180" rx="120" ry="45" stroke="currentColor" strokeWidth="0.8" fill="none" className="text-quantum-500" strokeDasharray="4 6" />
                <ellipse cx="200" cy="180" rx="80" ry="30" stroke="currentColor" strokeWidth="0.6" fill="none" className="text-quantum-500" />
                <circle cx="200" cy="120" r="6" fill="currentColor" className="text-quantum-500" opacity="0.6" />
                <circle cx="340" cy="180" r="4" fill="currentColor" className="text-quantum-500" opacity="0.4" />
                <circle cx="70" cy="200" r="3" fill="currentColor" className="text-quantum-500" opacity="0.35" />
              </svg>

              <div className="relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-quantum-500/12 border border-quantum-500/25 flex items-center justify-center mb-6">
                  <iconify-icon icon="solar:shield-keyhole-bold-duotone" width="28" className="text-quantum-500"></iconify-icon>
                </div>
                <h3 className="text-3xl font-display font-black uppercase text-content-main mb-2 tracking-tight">
                  Quantum Compliance
                </h3>
                <div className="h-0.5 w-16 bg-quantum-500 mb-6 rounded-full" />
                <div className="space-y-2 mb-8">
                  {[
                    ['Evaluation Track', 'Common Criteria (EAL4+ Target)'],
                    ['ISMS Alignment', 'ISO/IEC 27001'],
                    ['Origin', 'Jena, DE'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between text-sm">
                      <span className="text-content-sub font-mono text-xs uppercase tracking-widest">{k}</span>
                      <span className="text-content-main font-bold">{v}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-3 pt-6 border-t border-surface-border">
                  <div className="w-10 h-10 rounded-full border border-surface-border flex items-center justify-center text-quantum-500">
                    <iconify-icon icon="solar:shield-check-linear" width="20"></iconify-icon>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-content-sub">German Security Standard</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Ticker strip */}
        <div className="mb-20 border-y border-surface-border py-4 bg-surface-panel/30 backdrop-blur-sm overflow-hidden -mx-6 px-0">
          <div className="flex gap-20 animate-marquee whitespace-nowrap text-[9px] font-mono text-quantum-500/60 uppercase tracking-[0.3em] font-bold">
            {['QKD Ready', 'BBM92 Protocol', 'E91 Entanglement', 'Common Criteria Track', 'ISO 27001 Aligned', 'Physical-Layer Security', 'Fiber Quantum Link', 'Quantum Key Rate'].concat(['QKD Ready', 'BBM92 Protocol', 'E91 Entanglement', 'Common Criteria Track', 'ISO 27001 Aligned', 'Physical-Layer Security', 'Fiber Quantum Link', 'Quantum Key Rate']).map((item, i) => (
              <span key={i} className="flex items-center gap-3">
                <iconify-icon icon="solar:star-bold"></iconify-icon> {item}
              </span>
            ))}
          </div>
        </div>

        {/* ── Use Case Navigator ── */}
        <section id="use-cases" className="mb-24 scroll-mt-28">
          <div className="text-center mb-12">
            <p className="text-[9px] font-mono uppercase tracking-[0.4em] text-quantum-500 mb-3">Deployment Scenarios</p>
            <h2 className="text-3xl md:text-4xl font-display font-black uppercase tracking-tighter text-content-main">Business Scenarios</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Case selector */}
            <div className="lg:col-span-1 space-y-2">
              {content.useCases.map((uc: any) => (
                <button
                  key={uc.id}
                  onClick={() => setActiveCase(uc.id)}
                  className={`w-full text-left p-5 rounded-2xl border transition-all duration-300 interactive group ${
                    activeCase === uc.id
                      ? 'bg-quantum-500 text-white border-quantum-500 shadow-lg shadow-quantum-500/30'
                      : 'glass-panel hover:border-quantum-500/50 hover:scale-[1.02]'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className={`text-xs font-black uppercase tracking-widest transition-colors ${activeCase === uc.id ? 'text-white' : 'text-content-sub group-hover:text-content-main'}`}>
                      {uc.title}
                    </span>
                    {activeCase === uc.id && <iconify-icon icon="solar:arrow-right-linear" width="14" className="text-white"></iconify-icon>}
                  </div>
                </button>
              ))}
            </div>

            {/* Case detail */}
            <div className="lg:col-span-2">
              <AnimatePresence mode="wait">
                {content.useCases.map((uc: any) => uc.id === activeCase && (
                  <motion.div
                    key={uc.id}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.25 }}
                    className="glass-panel rounded-[2.5rem] p-10 h-full flex flex-col justify-center"
                  >
                    <span className="text-quantum-500 font-black text-[9px] uppercase tracking-[0.3em] mb-4 block">Recommended Solution</span>
                    <h3 className="text-3xl font-display font-black text-content-main mb-6">{uc.solution}</h3>
                    <p className="text-content-dim text-base font-light leading-relaxed mb-8 border-l-2 border-quantum-500 pl-6">
                      {uc.outcome}
                    </p>
                    <div className="mt-auto pt-6 border-t border-surface-border flex gap-8">
                      <div className="flex flex-col">
                        <span className="text-[9px] text-content-sub font-bold uppercase tracking-widest mb-1">Deployment</span>
                        <span className="text-content-main font-mono text-xs">3–6 Months</span>
                      </div>
                      <div className="w-px bg-surface-border" />
                      <div className="flex flex-col">
                        <span className="text-[9px] text-content-sub font-bold uppercase tracking-widest mb-1">Tech Stack</span>
                        <span className="text-content-main font-mono text-xs">BBM92 / E91</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* ── Protocols Grid ── */}
        <section className="mb-24">
          <div className="text-center mb-12">
            <p className="text-[9px] font-mono uppercase tracking-[0.4em] text-quantum-500 mb-3">Technical Foundation</p>
            <h2 className="text-3xl md:text-4xl font-display font-black uppercase tracking-tighter text-content-main">Quantum Protocols</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {content.protocols.map((p: any, i: number) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="glass-panel p-8 rounded-[2rem] border border-surface-border hover:border-quantum-500/50 hover:shadow-lg hover:shadow-quantum-500/15 hover:-translate-y-1 transition-all duration-300 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-quantum-500/10 border border-quantum-500/20 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-quantum-500/20 transition-all">
                  <iconify-icon icon="solar:shield-keyhole-linear" width="22" className="text-quantum-500"></iconify-icon>
                </div>
                <h3 className="text-base font-black uppercase text-content-main mb-3 group-hover:text-quantum-500 transition-colors tracking-tight">{p.name}</h3>
                <p className="text-content-dim text-sm font-light leading-relaxed">{p.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ── Engagement Models ── */}
        <section className="mb-20">
          <div className="text-center mb-12">
            <p className="text-[9px] font-mono uppercase tracking-[0.4em] text-quantum-500 mb-3">Partnership Tiers</p>
            <h2 className="text-3xl md:text-4xl font-display font-black uppercase tracking-tighter text-content-main">Engagement Models</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {content.engagement.map((model: any, i: number) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-panel border border-surface-border p-8 rounded-[2rem] flex flex-col hover:border-quantum-500/50 hover:-translate-y-2 hover:shadow-2xl hover:shadow-quantum-500/15 transition-all duration-300 group relative overflow-hidden"
              >
                {/* Hover gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-quantum-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none rounded-[2rem]" />

                <span className="text-content-sub text-[9px] font-black uppercase tracking-[0.2em] mb-3 group-hover:text-quantum-500 transition-colors relative z-10">{model.price}</span>
                <h3 className="text-xl font-display font-black text-content-main mb-6 relative z-10 tracking-tight">{model.title}</h3>

                <ul className="space-y-3 mb-8 flex-grow relative z-10">
                  {model.items.map((item: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-3 text-xs text-content-dim font-medium uppercase tracking-wide group-hover:text-content-main transition-colors">
                      <iconify-icon icon="solar:check-circle-linear" className="text-quantum-500 shrink-0 mt-0.5"></iconify-icon>
                      {item}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => onNavigate('contact')}
                  className="w-full py-4 bg-transparent border-2 border-surface-border group-hover:border-quantum-500 group-hover:bg-quantum-500 group-hover:text-white rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 interactive cursor-pointer relative z-10 text-content-main"
                >
                  Request Info
                </button>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ── CTA ── */}
        <div className="mb-20 text-center">
          <p className="text-content-sub font-mono text-[10px] uppercase tracking-widest mb-4">Ready to secure your future?</p>
          <button
            onClick={() => onNavigate('contact')}
            className="text-3xl md:text-5xl font-display font-black text-content-main hover:text-quantum-500 transition-colors uppercase interactive cursor-pointer tracking-tighter"
          >
            Start Feasibility Assessment{' '}
            <iconify-icon icon="solar:arrow-right-linear" className="align-middle ml-4"></iconify-icon>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConsultancyPage;