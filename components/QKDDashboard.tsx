import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, 
  BarChart, Bar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend, LineChart, Line, ComposedChart
} from 'recharts';
import * as d3 from 'd3';
import { Language } from '../types';
import ErrorBoundary from './ErrorBoundary';
import {
  QuantumOrbitIndicator,
  QuantumWaveRibbon,
  BlochSphere3D,
  PhotonDensityViz,
  QuantumInterferenceOscilloscope,
  EntanglementNetwork,
  QuantumStateLifecycle,
} from './QuantumVisualizations';

interface QKDDashboardProps {
  lang: Language;
  onBack: () => void;
  theme: 'uv' | 'ir';
  toggleTheme: () => void;
}

type Tab = 'overview' | 'singles' | 'protocol' | 'quantumlab' | 'support';

// Mock Data Generators for Dashboard
const generateCoincidences = () => Array.from({ length: 40 }, (_, i) => ({
  time: i, value: 4000 + Math.sin(i / 3) * 2000 + Math.random() * 800
}));

const generateHeralding = () => Array.from({ length: 50 }, (_, i) => ({
  time: i, 
  local: 2 + Math.sin(i / 2) * 0.5 + Math.random() * 0.2,
  remote: 1.5 + Math.cos(i / 2) * 0.4 + Math.random() * 0.2,
}));

const delayDataGen = (peak: number, spread: number) => {
  return Array.from({ length: 40 }, (_, i) => {
    const x = i - 20;
    const y = Math.exp(-0.5 * Math.pow((x - peak) / spread, 2)) * 100 + Math.random() * 5;
    return { x, y };
  });
};

// D3 engine chart visualizing secure key entropy rates
interface D3LineChartProps {
  data: Array<{ time: number; rate: number }>;
  theme?: 'uv' | 'ir';
}

const D3KeyExchangeChart: React.FC<D3LineChartProps> = ({ data, theme = 'uv' }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 220 });

  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({ width: width || 600, height: height || 220 });
      }
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    d3.select(svg).selectAll('*').remove();

    const margin = { top: 15, right: 30, bottom: 25, left: 55 };
    const chartWidth = dimensions.width - margin.left - margin.right;
    const chartHeight = dimensions.height - margin.top - margin.bottom;

    if (chartWidth <= 0 || chartHeight <= 0) return;

    const x = d3.scaleLinear()
      .domain([d3.min(data, d => d.time) || 0, d3.max(data, d => d.time) || 60])
      .range([0, chartWidth]);

    const y = d3.scaleLinear()
      .domain([1800, 2150]) // Focus scale specifically on standard output key rates
      .range([chartHeight, 0]);

    const g = d3.select(svg)
      .attr('width', dimensions.width)
      .attr('height', dimensions.height)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const defs = d3.select(svg).append('defs');
    
    const areaGrad = defs.append('linearGradient')
      .attr('id', 'd3-area-grad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    areaGrad.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#10b981')
      .attr('stop-opacity', '0.22');

    areaGrad.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#10b981')
      .attr('stop-opacity', '0.00');

    const gridStroke = theme === 'ir' ? '#cbd5e1' : '#334155';
    const tickTextCol = theme === 'ir' ? '#334155' : '#64748b';

    // Gridlines style matching QKDDashboard design rules
    g.append('g')
      .attr('class', 'grid')
      .attr('transform', `translate(0, ${chartHeight})`)
      .call(d3.axisBottom(x)
        .tickSize(-chartHeight)
        .tickFormat(() => '')
      )
      .selectAll('.tick line')
      .attr('stroke', gridStroke)
      .attr('stroke-opacity', '0.25');

    g.append('g')
      .attr('class', 'grid')
      .call(d3.axisLeft(y)
        .tickSize(-chartWidth)
        .tickFormat(() => '')
      )
      .selectAll('.tick line')
      .attr('stroke', gridStroke)
      .attr('stroke-opacity', '0.25');

    // Ticks formatters
    const xAxisFormat = d3.axisBottom(x)
      .ticks(Math.max(4, Math.floor(chartWidth / 80)))
      .tickFormat((d) => {
        const lastElem = data[data.length - 1];
        if (!lastElem) return '';
        const diff = lastElem.time - (d as number);
        return diff === 0 ? 'Now' : `${diff}s ago`;
      });

    const yAxisFormat = d3.axisLeft(y)
      .ticks(5)
      .tickFormat(d => `${d} bps`);

    g.append('g')
      .attr('transform', `translate(0,${chartHeight})`)
      .call(xAxisFormat)
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-size', '8px')
      .attr('color', tickTextCol)
      .selectAll('.domain, .tick line')
      .attr('stroke', gridStroke);

    g.append('g')
      .call(yAxisFormat)
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-size', '8px')
      .attr('color', tickTextCol)
      .selectAll('.domain, .tick line')
      .attr('stroke', gridStroke);

    const area = d3.area<{ time: number; rate: number }>()
      .x(d => x(d.time))
      .y0(chartHeight)
      .y1(d => y(d.rate))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(data)
      .attr('fill', 'url(#d3-area-grad)')
      .attr('d', area);

    const line = d3.line<{ time: number; rate: number }>()
      .x(d => x(d.time))
      .y(d => y(d.rate))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(data)
      .attr('fill', 'none')
      .attr('stroke', '#10b981')
      .attr('stroke-width', 2)
      .attr('stroke-linejoin', 'round')
      .attr('stroke-linecap', 'round')
      .attr('d', line)
      .style('filter', 'drop-shadow(0 0 5px rgba(16,185,129,0.3))');

    const focus = g.append('g').style('display', 'none');

    focus.append('circle')
      .attr('r', 5)
      .attr('fill', '#10b981')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.5)
      .style('filter', 'drop-shadow(0 0 6px #10b981)');

    focus.append('line')
      .attr('y1', 0)
      .attr('y2', chartHeight)
      .attr('stroke', '#10b981')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '3,3');

    const tooltipDiv = d3.select(containerRef.current)
      .append('div')
      .attr('class', `absolute ${theme === 'ir' ? 'bg-white/95 border-amber-500/30 text-slate-900 shadow-lg' : 'bg-slate-950/95 border-slate-800 text-slate-200 shadow-2xl'} border text-[9px] font-mono p-2 rounded-lg pointer-events-none opacity-0 transition-opacity duration-200 z-50`);

    g.append('rect')
      .attr('width', chartWidth)
      .attr('height', chartHeight)
      .attr('fill', 'none')
      .attr('pointer-events', 'all')
      .on('mouseover', () => {
        focus.style('display', null);
        tooltipDiv.style('opacity', 1);
      })
      .on('mouseout', () => {
        focus.style('display', 'none');
        tooltipDiv.style('opacity', 0);
      })
      .on('mousemove', (event) => {
        const mouseX = d3.pointer(event)[0];
        const xValue = x.invert(mouseX);
        const bisect = d3.bisector<{ time: number; rate: number }, number>(d => d.time).center;
        const index = bisect(data, xValue);
        const d = data[index];

        if (d) {
          const px = x(d.time);
          const py = y(d.rate);
          focus.attr('transform', `translate(${px},${py})`);
          focus.select('line').attr('transform', `translate(0,${-py})`);

          const lastElem = data[data.length - 1];
          const secAgo = lastElem ? Math.max(0, lastElem.time - d.time) : 0;
          
          tooltipDiv
            .html(`<strong>Rate:</strong> ${Math.round(d.rate)} bps<br/><strong>Time:</strong> ${secAgo === 0 ? 'Live' : `${secAgo}s ago`}`)
            .style('right', `${chartWidth - px > 110 ? 'auto' : '15px'}`)
            .style('left', `${chartWidth - px > 110 ? `${px + margin.left + 15}px` : 'auto'}`)
            .style('top', `${py}px`);
        }
      });

    return () => {
      try {
        if (tooltipDiv) tooltipDiv.remove();
      } catch (e) {
        // Safe silent catch on unmount
      }
    };
  }, [data, dimensions]);

  return (
    <div ref={containerRef} className="w-full relative h-[220px]">
      <svg ref={svgRef} className="w-full h-full overflow-visible"></svg>
    </div>
  );
};

// Helper for theme-adaptive card classes
const card = (theme: string, extra = '') =>
  `${theme === 'ir'
    ? 'bg-white/80 backdrop-blur-md border-surface-border shadow-md'
    : 'bg-slate-900/60 backdrop-blur-md border-slate-800'
  } border rounded-[2.5rem] ${extra}`;

const QKDDashboard: React.FC<QKDDashboardProps> = ({ lang, onBack, theme, toggleTheme }) => {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [tick, setTick] = useState(0);
  const [isBooting, setIsBooting] = useState(true);
  const [bootProgress, setBootProgress] = useState(0);
  const [bootLogIndex, setBootLogIndex] = useState(0);

  // Boot logs simulation
  const bootLogs = [
    "[CALIBRATING] Coherent single-photon source frequency...",
    "[CONNECTED] Symmetric physical key core established on 810nm channel.",
    "[MEASURING] Entanglement state correlations... Fidelity: 95.00%",
    "[INTERACTION] Sync level optimized at 99.8%. Phase lock: verified.",
    "[QBER] Evaluating background dark count fault rate (QBER: 1.39%)",
    "[SECURITY] Quantum key rate established: 1.95 kBps.",
    "[SYSTEM] Authorization key link verified. Secure telemetry online."
  ];

  // Progressive Boot Loader
  useEffect(() => {
    if (!isBooting) return;

    const progressInterval = setInterval(() => {
      setBootProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          setTimeout(() => setIsBooting(false), 300);
          return 100;
        }
        return prev + 1.5;
      });
    }, 30);

    const logInterval = setInterval(() => {
      setBootLogIndex((prev) => {
        if (prev < bootLogs.length - 1) {
          return prev + 1;
        }
        return prev;
      });
    }, 400);

    return () => {
      clearInterval(progressInterval);
      clearInterval(logInterval);
    };
  }, [isBooting]);

  // Live Data State & Controls
  const [isPaused, setIsPaused] = useState(false);
  const [coincidencesData, setCoincidencesData] = useState(generateCoincidences());
  const [heraldingData, setHeraldingData] = useState(generateHeralding());
  const [keyExchangeHistory, setKeyExchangeHistory] = useState(() => 
    Array.from({ length: 60 }, (_, i) => ({
      time: i,
      rate: 1950 + Math.sin(i / 5) * 80 + Math.random() * 50
    }))
  );

  const [stats, setStats] = useState(() => {
    const initialFidelity = 97.2;
    return {
      sync: 100,
      qber: (100 - initialFidelity) / 2,
      fidelity: initialFidelity,
      keyRate: 2000
    };
  });

  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      setTick(t => t + 1);
      
      const newKeyRate = 1950 + Math.random() * 100;
      const nextFidelity = 96.5 + Math.random() * 1.5;
      const nextQber = (100 - nextFidelity) / 2;

      setStats(prev => ({
        sync: 99.5 + Math.random() * 0.5,
        qber: nextQber,
        fidelity: nextFidelity,
        keyRate: newKeyRate
      }));

      setCoincidencesData(prev => {
        const newData = [...prev.slice(1)];
        newData.push({
          time: prev[prev.length - 1].time + 1,
          value: 4000 + Math.sin((prev[prev.length - 1].time + 1) / 3) * 2000 + Math.random() * 800
        });
        return newData;
      });

      setHeraldingData(prev => {
        const newData = [...prev.slice(1)];
        newData.push({
          time: prev[prev.length - 1].time + 1,
          local: 2 + Math.sin((prev[prev.length - 1].time + 1) / 2) * 0.5 + Math.random() * 0.2,
          remote: 1.5 + Math.cos((prev[prev.length - 1].time + 1) / 2) * 0.4 + Math.random() * 0.2,
        });
        return newData;
      });

      setKeyExchangeHistory(prev => {
        const newData = [...prev.slice(1)];
        const lastTime = prev[prev.length - 1]?.time || 60;
        newData.push({
          time: lastTime + 1,
          rate: newKeyRate
        });
        return newData;
      });

    }, 1000);
    return () => clearInterval(interval);
  }, [isPaused]);

  const singlesRadarData = [
    { subject: 'H', local: 380, remote: 350, fullMark: 500 },
    { subject: 'V', local: 390, remote: 340, fullMark: 500 },
    { subject: 'D', local: 150, remote: 140, fullMark: 500 },
    { subject: 'A', local: 280, remote: 260, fullMark: 500 },
  ];

  const polarizationData = [
    { name: 'HH', value1: 2.35, value2: 1.8 },
    { name: 'VV', value1: 2.97, value2: 2.1 },
    { name: 'HV', value1: 0.04, value2: 0.02 },
    { name: 'VH', value1: 0.05, value2: 0.03 },
    { name: 'DD', value1: 1.32, value2: 1.1 },
    { name: 'AA', value1: 1.81, value2: 1.5 },
    { name: 'DA', value1: 0.016, value2: 0.01 },
    { name: 'AD', value1: 0.028, value2: 0.02 },
  ];

  return (
    <div className={`w-full min-h-screen pt-28 pb-12 flex flex-col lg:flex-row font-sans selection:bg-cyan-500/30 relative z-10 overflow-hidden ${
      theme === 'ir' ? 'bg-surface-base text-content-main' : 'bg-slate-950 text-slate-200'
    }`}
         style={{ backgroundImage: theme === 'ir' ? 'radial-gradient(circle at center, #faf9f6 0%, #f4f2eb 100%)' : 'radial-gradient(circle at center, #0f172a 0%, #020617 100%)' }}>
      
      {/* Cinematic OS Boot Screen Overlay */}
      <AnimatePresence>
        {isBooting && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, y: -40 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed inset-0 z-[999] flex flex-col items-center justify-center p-6 md:p-12 font-mono cursor-wait ${
              theme === 'ir' ? 'bg-[#faf9f6] text-content-main' : 'bg-[#020617] text-slate-200'
            }`}
          >
            {/* Background sweeping lines and matrix grids */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.03]" 
                 style={{ backgroundImage: `linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)`, backgroundSize: '30px 30px' }} />
            
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-500/5 to-transparent h-1/2 w-full animate-[pulse_3s_infinite] pointer-events-none"></div>
            
            {/* Glowing sweep scanner line running infinitely from top to bottom */}
            <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_18px_#22d3ee,0_0_6px_#06b6d4] pointer-events-none top-0 z-[1000] opacity-80"
                 style={{ animation: 'bootScan 2.6s linear infinite' }} />

            <div className="w-full max-w-2xl relative">
              {/* Retro scanning aperture indicator */}
              <div className="flex justify-center mb-10 relative">
                <div className="w-24 h-24 rounded-full border border-dashed border-cyan-500/30 flex items-center justify-center animate-spin" style={{ animationDuration: '15s' }}>
                  <div className="w-20 h-20 rounded-full border border-double border-red-500/20 flex items-center justify-center animate-spin" style={{ animationDuration: '8s', animationDirection: 'reverse' }}>
                    <div className="w-12 h-12 rounded-full bg-cyan-500/10 border border-cyan-400/60 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.3)]">
                      <span className="text-[10px] font-bold text-cyan-400 tracking-tighter">{Math.floor(bootProgress)}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Title Section */}
              <div className="text-center mb-10">
                <h1 className="text-sm font-black tracking-[0.4em] text-cyan-400 mb-2 uppercase">QU‑DAY OPERATING PROTOCOL ACTIVE</h1>
                <p className="text-[8px] text-slate-500 tracking-widest uppercase mb-1">DEC_KEY_LEN: 256 || SYMMETRIC SHANDSHAKE CORE</p>
                <div className="h-[2px] w-12 bg-cyan-500/30 mx-auto"></div>
              </div>

              {/* Boot Loader Log Stream */}
              <div className={`border rounded-2xl p-6 h-56 flex flex-col justify-end overflow-hidden mb-8 shadow-inner select-none backdrop-blur-sm hologram-flicker ${
                theme === 'ir' ? 'bg-white/80 border-surface-border' : 'bg-slate-900/40 border-slate-800'
              }`}>
                <div className="space-y-2 mt-auto text-left">
                  {bootLogs.slice(0, bootLogIndex + 1).map((log, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`text-[10px] tracking-wider leading-relaxed ${i === bootLogIndex ? 'text-cyan-500 font-bold' : 'text-slate-500'}`}
                    >
                      <span className="text-cyan-500/50 mr-2">&gt;&gt;</span>
                      {log}
                    </motion.div>
                  ))}
                  <div className="text-[10px] text-red-400 font-black animate-pulse flex items-center gap-1">
                    <span>_</span>
                  </div>
                </div>
              </div>

              {/* Cyber-Physic Loading Bar */}
              <div className="space-y-2 select-none">
                <div className="flex justify-between text-[9px] text-slate-500 tracking-widest font-black uppercase">
                  <span>DEPLOYING SECURE STATIONS</span>
                  <span>{Math.floor(bootProgress)}% LOADED</span>
                </div>
                <div className="h-2 w-full bg-slate-900/10 rounded-full overflow-hidden border border-slate-400/20 p-[1px]">
                  <motion.div
                    className="h-full bg-gradient-to-r from-red-500 via-cyan-500 to-purple-500 rounded-full"
                    style={{ width: `${bootProgress}%` }}
                    transition={{ ease: "easeOut" }}
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Blueprint Grid Background overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03]" 
           style={{ backgroundImage: `linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)`, backgroundSize: '40px 40px' }} />

      {/* Sidebar */}
      <aside className={`w-full lg:w-80 border-b lg:border-b-0 lg:border-r flex flex-col p-6 lg:p-8 relative z-10 flex-shrink-0 lg:sticky lg:top-28 lg:h-[calc(100vh-140px)] rounded-2xl lg:rounded-none lg:overflow-visible mx-4 lg:mx-0 ${
        theme === 'ir'
          ? 'bg-surface-panel/90 backdrop-blur-xl border-surface-border shadow-xl'
          : 'bg-slate-950/80 backdrop-blur-xl border-slate-800 shadow-[4px_0_24px_rgba(0,0,0,0.5)]'
      }`}>
        <div className="mb-14 space-y-4">
           <div className="text-center space-y-1 relative">
              <div className="absolute -inset-4 bg-cyan-500/5 blur-2xl rounded-full"></div>
              <h1 className="text-xs font-black tracking-[0.25em] leading-tight text-quantum-500 font-mono">QKD SYSTEM</h1>
              <h1 className="text-xs font-black tracking-[0.25em] leading-tight text-content-main font-mono">EVALUATION INTERFACE</h1>
              <div className="inline-block mt-3 px-2 py-0.5 border border-quantum-500/30 bg-quantum-500/10 text-[9px] font-bold text-quantum-500 uppercase tracking-[0.3em] rounded">
                Version 2.0
              </div>
           </div>
        </div>

        <nav className="space-y-3 flex-grow relative z-10">
           {[
             { id: 'overview', label: 'Overview', icon: 'solar:widget-bold-duotone' },
             { id: 'singles', label: 'Singles & Coincidences', icon: 'solar:chart-square-bold-duotone' },
             { id: 'protocol', label: 'Delay Monitor', icon: 'solar:pulse-bold-duotone' },
             { id: 'quantumlab', label: 'Quantum Lab', icon: 'solar:atom-bold-duotone', accent: 'purple' },
             { id: 'support', label: 'Help & Support', icon: 'solar:question-circle-bold-duotone' }
           ].map((item: {id:string;label:string;icon:string;accent?:string}) => (
             <button
               key={item.id}
               onClick={() => setActiveTab(item.id as Tab)}
               className={`w-full group flex items-center gap-4 px-6 py-4 rounded-xl transition-all relative overflow-hidden font-mono text-xs uppercase tracking-widest ${
                 activeTab === item.id 
                   ? item.accent === 'purple'
                     ? 'bg-purple-500/10 text-purple-500 border border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.15)]'
                     : 'bg-quantum-500/10 text-quantum-500 border border-quantum-500/50 shadow-[0_0_15px_rgba(249,115,22,0.15)]' 
                   : theme === 'ir'
                     ? 'text-content-sub hover:text-content-main hover:bg-quantum-500/10 border border-transparent'
                     : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
               }`}
             >
               <iconify-icon icon={item.icon} width="20"></iconify-icon>
               {item.label}
               {item.id === 'quantumlab' && activeTab !== 'quantumlab' && (
                 <span className="ml-auto text-[7px] font-black tracking-wider px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-500 border border-purple-500/30">NEW</span>
               )}
               {activeTab === item.id && (
                 <motion.div layoutId="activeTabIndicator" className={`absolute left-0 top-0 bottom-0 w-1 ${item.accent === 'purple' ? 'bg-purple-500 shadow-[0_0_10px_#a855f7]' : 'bg-quantum-500 shadow-[0_0_10px_var(--q-500)]'}`} />
               )}
             </button>
           ))}
        </nav>

        <div className="mt-auto pt-8 border-t border-slate-800 relative z-10 space-y-3">
           <button 
             onClick={() => setIsPaused(prev => !prev)}
             className={`w-full py-4 rounded-full border shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)] transition-all group flex items-center justify-center gap-3 relative overflow-hidden ${
               isPaused 
                 ? 'bg-amber-950/40 border-amber-500/50 hover:bg-amber-900/40' 
                 : 'bg-slate-900 border-slate-700 hover:bg-red-950/40 hover:border-red-500/50'
             }`}
           >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-red-500/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
              <div className={`w-2.5 h-2.5 rounded-full ${isPaused ? 'bg-amber-500 shadow-[0_0_10px_#f59e0b]' : 'bg-red-500 group-hover:shadow-[0_0_10px_#ef4444]'} transition-shadow`}></div>
              <span className="text-[10px] font-black tracking-[0.2em] text-slate-400 font-mono group-hover:text-red-400 transition-colors">
                {isPaused ? 'RESUME SIMULATION' : 'PAUSE SYSTEM'}
              </span>
           </button>

           <button 
             onClick={onBack}
             className="w-full py-3 rounded-full border border-slate-800 bg-slate-950 hover:bg-slate-900 hover:border-cyan-500/40 transition-all group flex items-center justify-center gap-2 relative overflow-hidden"
           >
              <iconify-icon icon="solar:alt-arrow-left-linear" width="14" class="text-slate-400 group-hover:text-cyan-400 transition-colors"></iconify-icon>
              <span className="text-[10px] font-bold tracking-[0.15em] text-slate-400 font-mono group-hover:text-cyan-400 transition-colors">EXIT LAUNCH SUITE</span>
           </button>

           <div className="text-center mt-6 flex flex-col items-center gap-2">
              <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">DEVELOPED BY</p>
              <div className="flex items-center gap-2 text-slate-400">
                <iconify-icon icon="solar:q-circle-bold-duotone" width="16"></iconify-icon>
                <h2 className="text-[10px] font-black text-slate-300 tracking-[0.2em]">Qu‑Day</h2>
              </div>
           </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-grow p-4 lg:p-8 relative z-10 min-w-0">
        <ErrorBoundary title="Quantum Telemetry Engine">
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div 
                key="overview"
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                className="flex flex-col gap-8"
              >
                 <div className={`${theme === 'ir' ? 'bg-white/80 backdrop-blur-md border-surface-border shadow-md' : 'bg-slate-900/60 backdrop-blur-md border-cyan-500/20'} border rounded-[2rem] shadow-xl relative overflow-hidden flex-shrink-0`} style={{ minHeight: 320 }}>
                   <div className="absolute top-5 left-7 z-10 flex items-center gap-2">
                     <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
                     <span className="text-[10px] font-mono text-content-sub uppercase tracking-[0.4em]">Live Entanglement Network</span>
                   </div>
                   <div className="absolute top-5 right-7 z-10 flex items-center gap-3">
                     <span className="text-[8px] font-mono text-slate-500">→ {(1.8 + Math.sin(tick / 5) * 0.1).toFixed(2)} MBit/s</span>
                     <span className="text-[8px] font-mono text-fuchsia-500">← {(18.5 + Math.cos(tick / 5) * 0.8).toFixed(1)} MBit/s</span>
                   </div>
                   <div className="w-full h-full" style={{ minHeight: 320 }}>
                     <EntanglementNetwork
                       theme={theme}
                       nodes={[
                         { id: 'node-a', label: 'IOF-Demo-01', sub: 'Local Node', fidelity: stats?.fidelity ?? 95, qber: stats?.qber ?? 2.5, loss: 0.42 },
                         { id: 'node-b', label: 'Relay-01', sub: 'Fiber Relay', fidelity: (stats?.fidelity ?? 95) * 0.98, qber: (stats?.qber ?? 2.5) * 1.04, loss: 1.8 },
                         { id: 'node-c', label: 'BSM-01', sub: 'Bell Station', fidelity: (stats?.fidelity ?? 95) * 0.96, qber: (stats?.qber ?? 2.5) * 1.10, loss: 2.3 },
                         { id: 'node-d', label: 'Relay-02', sub: 'Satellite Uplink', fidelity: (stats?.fidelity ?? 95) * 0.94, qber: (stats?.qber ?? 2.5) * 1.18, loss: 3.1 },
                         { id: 'node-e', label: 'IOF-Demo-02', sub: 'Remote Node', fidelity: (stats?.fidelity ?? 95) * 0.92, qber: (stats?.qber ?? 2.5) * 1.25, loss: 4.2 },
                       ]}
                     />
                   </div>
                 </div>

                 <div className={`${theme === 'ir' ? 'bg-white/70 border-surface-border' : 'bg-slate-900/60 border-slate-800/50'} border rounded-2xl px-8 py-5`}>
                   <div className="flex items-center gap-3 mb-4">
                     <div className="w-1.5 h-1.5 rounded-full bg-purple-500 shadow-[0_0_8px_#a855f7] animate-pulse" />
                     <span className="text-[9px] font-mono uppercase tracking-[0.3em] text-content-sub">Live QKD Protocol Cycle</span>
                   </div>
                   <QuantumStateLifecycle />
                 </div>

                 <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {[
                      { label: 'Sync Level', value: stats?.sync ?? 100, max: 100, unit: '%', color: '#eab308', glow: '#eab308', icon: 'solar:wifi-bold-duotone', display: `${(stats?.sync ?? 100).toFixed(1)}` },
                      { label: 'QBER', value: stats?.qber ?? 2.5, max: 15, unit: '%', color: '#3b82f6', glow: '#3b82f6', icon: 'solar:bug-minimalistic-bold-duotone', display: `${(stats?.qber ?? 2.5).toFixed(2)}` },
                      { label: 'Entanglement Fidelity', value: stats?.fidelity ?? 95, max: 100, unit: '%', color: '#d946ef', glow: '#d946ef', icon: 'solar:hearts-bold-duotone', display: `${(stats?.fidelity ?? 95).toFixed(1)}` },
                      { label: 'Key Rate', value: stats?.keyRate ?? 2000, max: 3000, unit: 'bps', color: '#10b981', glow: '#10b981', icon: 'solar:key-bold-duotone', display: `${((stats?.keyRate ?? 2000) / 1000).toFixed(2)}k` },
                    ].map((m) => (
                      <div key={m.label} className={`${theme === 'ir' ? 'bg-white/80 border-surface-border shadow-md' : 'bg-slate-900/60 border-slate-800'} border rounded-[2.5rem] p-6 flex flex-col items-center justify-center relative overflow-hidden`}>
                        <QuantumOrbitIndicator label={m.label} value={m.value} max={m.max} unit={m.unit} color={m.color} glowColor={m.glow} icon={m.icon} displayValue={m.display} />
                      </div>
                    ))}
                 </div>

                 <div className={`${theme === 'ir' ? 'bg-white/80 border-surface-border shadow-md' : 'bg-slate-900/60 border-slate-800'} border rounded-[2.5rem] p-8 flex flex-col relative overflow-hidden`}>
                   <div className="absolute top-8 right-8 flex items-center gap-3 z-10">
                      <span className="flex h-2 w-2 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      <span className="text-[10px] font-mono text-emerald-500 font-bold tracking-widest uppercase">SECURE ENTROPY QUANTUM FLOW (D3)</span>
                   </div>
                   <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase mb-8 flex items-center gap-2">
                     <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" class="text-emerald-500"></iconify-icon>
                     Key Exchange Rate [Last 60 Seconds History]
                   </h3>
                   <div className="w-full" style={{ height: 240 }}>
                      <D3KeyExchangeChart data={keyExchangeHistory} theme={theme} />
                   </div>
                 </div>
              </motion.div>
            )}

            {activeTab === 'singles' && (
              <motion.div 
                key="singles"
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                className="grid grid-cols-12 gap-8"
              >
                <div className={`col-span-12 lg:col-span-6 ${theme === 'ir' ? 'bg-white/80 border-surface-border shadow-md' : 'bg-slate-900/60 border-slate-800'} border rounded-[2.5rem] p-8 flex flex-col`}>
                   <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase mb-4 flex items-center gap-2">
                     <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" class="text-cyan-500"></iconify-icon>
                     Singles [k] Radar
                   </h3>
                   <div style={{ height: 300 }}>
                      <ResponsiveContainer width="100%" height="100%">
                         <RadarChart cx="50%" cy="50%" outerRadius="70%" data={singlesRadarData}>
                           <PolarGrid stroke={theme === 'ir' ? '#e2e8f0' : '#1e293b'} />
                           <PolarAngleAxis dataKey="subject" tick={{ fill: theme === 'ir' ? '#475569' : '#94a3b8', fontSize: 10, fontFamily: 'monospace' }} />
                           <PolarRadiusAxis angle={30} domain={[0, 500]} tick={false} axisLine={false} />
                           <Radar name="Local" dataKey="local" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.3} />
                           <Radar name="Remote" dataKey="remote" stroke="#d946ef" fill="#d946ef" fillOpacity={0.3} />
                           <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace', textTransform: 'uppercase', color: theme === 'ir' ? '#475569' : '#94a3b8' }} iconType="circle"/>
                           <RechartsTooltip contentStyle={{ backgroundColor: theme === 'ir' ? '#fff' : '#020617', borderColor: theme === 'ir' ? '#e2e8f0' : '#1e293b', fontFamily: 'monospace' }} itemStyle={{color: theme === 'ir' ? '#0f172a' : '#fff'}} />
                         </RadarChart>
                      </ResponsiveContainer>
                   </div>
                </div>

                 <div className={`${theme === 'ir' ? 'bg-white/80 border-surface-border shadow-md' : 'bg-slate-900/60 border-slate-800'} col-span-12 lg:col-span-6 border rounded-[2.5rem] p-8 flex flex-col relative overflow-hidden`}>
                    <div className="absolute top-8 right-8 flex items-center gap-3 z-10">
                       <div className="px-3 py-1 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/50 text-[10px] font-mono shadow-[0_0_15px_rgba(6,182,212,0.3)]">
                          LIVE: {Math.round(coincidencesData?.[coincidencesData.length-1]?.value ?? 0)} pairs/s
                       </div>
                    </div>
                    <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase mb-4 flex items-center gap-2 relative z-10">
                      <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" class="text-cyan-500"></iconify-icon>
                      Photon Pair Density
                    </h3>
                    <div className="relative overflow-hidden rounded-2xl border border-slate-800/50" style={{ height: 260, background: theme === 'ir' ? '#f0f0f0' : '#020617' }}>
                       <PhotonDensityViz coincidences={coincidencesData?.[coincidencesData.length-1]?.value ?? 0} />
                    </div>
                 </div>

                 <div className={`col-span-12 lg:col-span-6 ${theme === 'ir' ? 'bg-white/80 border-surface-border shadow-md' : 'bg-slate-900/60 border-slate-800'} border rounded-[2.5rem] p-8 flex flex-col`}>
                    <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase mb-4 flex items-center gap-2">
                      <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" class="text-[#22c55e]"></iconify-icon>
                      Polarization Analysis
                    </h3>
                    <div className="flex-grow" style={{ height: 260 }}>
                       <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={polarizationData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                             <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'ir' ? '#e2e8f0' : '#1e293b'} />
                             <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: theme === 'ir' ? '#475569' : '#94a3b8', fontFamily: 'monospace' }} />
                             <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: theme === 'ir' ? '#64748b' : '#64748b', fontFamily: 'monospace' }} unit="k" />
                             <RechartsTooltip cursor={{fill: theme === 'ir' ? '#f1f5f9' : '#1e293b', opacity: 0.4}} contentStyle={{ backgroundColor: theme === 'ir' ? '#fff' : '#020617', borderColor: theme === 'ir' ? '#e2e8f0' : '#1e293b', fontFamily: 'monospace', color: theme === 'ir' ? '#0f172a' : '#fff' }} />
                             <Bar dataKey="value1" fill="#22c55e" radius={[4,4,0,0]} barSize={12} name="Set Alpha" />
                             <Bar dataKey="value2" fill="#d946ef" radius={[4,4,0,0]} barSize={12} name="Set Beta" />
                             <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace', textTransform: 'uppercase', color: theme === 'ir' ? '#475569' : '#94a3b8' }} iconType="circle"/>
                          </BarChart>
                       </ResponsiveContainer>
                    </div>
                 </div>

                 <div className={`col-span-12 lg:col-span-6 ${theme === 'ir' ? 'bg-white/80 border-surface-border shadow-md' : 'bg-slate-900/60 border-slate-800'} border rounded-[2.5rem] p-8 flex flex-col`}>
                    <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase mb-4 flex items-center gap-2">
                      <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" class="text-blue-500"></iconify-icon>
                      Coincidence Rate Ribbon
                    </h3>
                    <div className="relative rounded-2xl overflow-hidden" style={{ height: 220, background: theme === 'ir' ? '#f0f2f5' : '#020617', border: '1px solid', borderColor: theme === 'ir' ? 'rgba(249,115,22,0.15)' : '#1e293b' }}>
                       <QuantumWaveRibbon
                         data={coincidencesData.map(d => d.value)}
                         color="#06b6d4"
                         glowColor="rgba(6,182,212,0.5)"
                         height={220}
                       />
                    </div>
                 </div>

                 <div className={`col-span-12 ${theme === 'ir' ? 'bg-white/80 border-surface-border shadow-md' : 'bg-slate-900/60 border-slate-800'} border rounded-[2.5rem] p-8 flex flex-col`}>
                    <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase mb-4 flex items-center gap-2">
                      <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" class="text-purple-500"></iconify-icon>
                      Quantum Interference Oscilloscope — Heralding Efficiency
                    </h3>
                    <div className="relative rounded-2xl overflow-hidden" style={{ height: 240, background: theme === 'ir' ? '#f0f2f5' : '#020617', border: '1px solid', borderColor: theme === 'ir' ? 'rgba(249,115,22,0.15)' : '#1e293b' }}>
                       <QuantumInterferenceOscilloscope
                         localEff={heraldingData[heraldingData.length-1]?.local ?? 2}
                         remoteEff={heraldingData[heraldingData.length-1]?.remote ?? 1.5}
                         phaseShift={0.8 + Math.sin(Date.now() / 4000) * 0.3}
                       />
                    </div>
                 </div>

              </motion.div>
            )}

            {activeTab === 'protocol' && (
              <motion.div 
                key="protocol"
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                className="grid grid-cols-2 gap-8 overflow-y-auto pr-2 pb-8"
              >
                 {/* Server 1 Column */}
                 <div className="space-y-6">
                    <div className={`${theme === 'ir' ? 'bg-white border-surface-border' : 'bg-slate-950 border-slate-800'} border p-4 rounded-2xl text-center sticky top-0 z-10 shadow-lg`}>
                       <h3 className="text-xs font-mono font-black tracking-[0.3em] text-content-main uppercase">SERVER 1: DELAY DISTRIBUTION</h3>
                    </div>
                    {[{ label: 'Sync Channel', color: '#eab308', peak: 0, tag: '0.11 ns' }, // Yellow
                      { label: 'Polarization V', color: '#22c55e', peak: -5, tag: '-0.47 ns' }, // Green
                      { label: 'Polarization D', color: '#d946ef', peak: 2, tag: '0.23 ns' }, // Magenta
                      { label: 'Polarization A', color: '#ef4444', peak: 1, tag: '0.14 ns' }  // Red
                     ].map((cfg, i) => (
                       <div key={i} className={`h-48 ${theme === 'ir' ? 'bg-white/90 border-surface-border shadow' : 'bg-slate-900/40 border-slate-800/50'} border rounded-2xl p-6 relative group overflow-hidden`}>
                          <h4 className="text-[10px] font-mono text-content-sub absolute top-4 left-6 uppercase tracking-widest">{cfg.label}</h4>
                          <div className="absolute top-4 right-6 text-[10px] font-mono font-black px-2 py-1 rounded border shadow-lg z-10" style={{ borderColor: cfg.color, color: cfg.color, backgroundColor: theme === 'ir' ? '#fff' : '#020617' }}>
                            {cfg.tag}
                          </div>
                          <ResponsiveContainer width="100%" height="100%" className="-ml-4 mt-4">
                             <AreaChart data={delayDataGen(cfg.peak, 3)}>
                               <defs>
                                 <linearGradient id={`gradS1_${i}`} x1="0" y1="0" x2="0" y2="1">
                                   <stop offset="5%" stopColor={cfg.color} stopOpacity={0.4}/>
                                   <stop offset="95%" stopColor={cfg.color} stopOpacity={0}/>
                                 </linearGradient>
                               </defs>
                               <Area type="monotone" dataKey="y" stroke={cfg.color} strokeWidth={2} fill={`url(#gradS1_${i})`} />
                             </AreaChart>
                          </ResponsiveContainer>
                       </div>
                     ))}
                 </div>

                 {/* Server 2 Column */}
                 <div className="space-y-6">
                    <div className={`${theme === 'ir' ? 'bg-white border-surface-border' : 'bg-slate-950 border-slate-800'} border p-4 rounded-2xl text-center sticky top-0 z-10 shadow-lg`}>
                       <h3 className="text-xs font-mono font-black tracking-[0.3em] text-content-main uppercase">SERVER 2: DELAY DISTRIBUTION</h3>
                    </div>
                    {[{ label: 'Sync Channel', color: '#eab308', peak: 0, tag: '0.11 ns' }, // Yellow
                      { label: 'Polarization V', color: '#22c55e', peak: -3, tag: '-0.33 ns' }, // Green
                      { label: 'Polarization D', color: '#d946ef', peak: 1, tag: '0.15 ns' }, // Magenta
                      { label: 'Polarization A', color: '#ef4444', peak: 4, tag: '0.55 ns' }  // Red
                     ].map((cfg, i) => (
                       <div key={i} className={`h-48 ${theme === 'ir' ? 'bg-white/90 border-surface-border shadow' : 'bg-slate-900/40 border-slate-800/50'} border rounded-2xl p-6 relative group overflow-hidden`}>
                          <h4 className="text-[10px] font-mono text-content-sub absolute top-4 left-6 uppercase tracking-widest">{cfg.label}</h4>
                          <div className="absolute top-4 right-6 text-[10px] font-mono font-black px-2 py-1 rounded border shadow-lg z-10" style={{ borderColor: cfg.color, color: cfg.color, backgroundColor: theme === 'ir' ? '#fff' : '#020617' }}>
                            {cfg.tag}
                          </div>
                          <ResponsiveContainer width="100%" height="100%" className="-ml-4 mt-4">
                             <AreaChart data={delayDataGen(cfg.peak, 4)}>
                               <defs>
                                 <linearGradient id={`gradS2_${i}`} x1="0" y1="0" x2="0" y2="1">
                                   <stop offset="5%" stopColor={cfg.color} stopOpacity={0.4}/>
                                   <stop offset="95%" stopColor={cfg.color} stopOpacity={0}/>
                                 </linearGradient>
                               </defs>
                               <Area type="monotone" dataKey="y" stroke={cfg.color} strokeWidth={2} fill={`url(#gradS2_${i})`} />
                             </AreaChart>
                          </ResponsiveContainer>
                       </div>
                     ))}
                 </div>
              </motion.div>
            )}

            {activeTab === 'quantumlab' && (
              <motion.div
                key="quantumlab"
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                className="flex flex-col gap-8 h-full"
              >
                {/* Header */}
                <div className="flex items-center gap-4">
                  <div className="w-2 h-2 rounded-full bg-purple-500 shadow-[0_0_12px_#a855f7] animate-pulse" />
                  <h2 className="text-xs font-mono font-black tracking-[0.3em] text-purple-400 uppercase">Quantum Lab — Interactive Research Instruments</h2>
                  <div className="ml-auto px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-[9px] font-mono text-purple-400 uppercase tracking-widest">LIVE SIMULATION</div>
                </div>

                <div className="grid grid-cols-12 gap-8">
                  {/* Bloch Sphere */}
                  <div className={`col-span-12 lg:col-span-5 ${theme === 'ir' ? 'bg-white/80 border-purple-300/40 shadow-md' : 'bg-slate-900/60 border-purple-500/20'} border rounded-[2.5rem] p-8 flex flex-col relative overflow-hidden`} style={{ minHeight: 380 }}>
                    <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-500/50 to-transparent" />
                    <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase mb-2 flex items-center gap-2">
                      <iconify-icon icon="solar:atom-bold-duotone" class="text-purple-500"></iconify-icon>
                      Bloch Sphere — Live |ψ⟩ State
                    </h3>
                    <p className="text-[9px] font-mono text-content-sub mb-4">Drag to rotate · Precessing qubit state vector</p>
                    <div className="flex-grow">
                      <BlochSphere3D live={!isPaused} />
                    </div>
                  </div>

                  {/* Entanglement Network */}
                  <div className={`col-span-12 lg:col-span-7 ${theme === 'ir' ? 'bg-white/80 border-cyan-300/40 shadow-md' : 'bg-slate-900/60 border-cyan-500/20'} border rounded-[2.5rem] p-8 flex flex-col relative overflow-hidden`} style={{ minHeight: 380 }}>
                    <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent" />
                    <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase mb-2 flex items-center gap-2">
                      <iconify-icon icon="solar:share-circle-bold-duotone" class="text-cyan-500"></iconify-icon>
                      Entanglement Network Topology
                    </h3>
                    <p className="text-[9px] font-mono text-content-sub mb-4">Hover nodes for live quantum channel metrics</p>
                    <div className="flex-grow">
                      <EntanglementNetwork
                        theme={theme}
                        nodes={[
                          { id: 'node-a', label: 'IOF-Demo-01', sub: 'Local Node', fidelity: stats?.fidelity ?? 95, qber: stats?.qber ?? 2.5, loss: 0.42 },
                          { id: 'node-b', label: 'Relay-01', sub: 'Fiber Relay', fidelity: (stats?.fidelity ?? 95) * 0.98, qber: (stats?.qber ?? 2.5) * 1.04, loss: 1.8 },
                          { id: 'node-c', label: 'BSM-01', sub: 'Bell Station', fidelity: (stats?.fidelity ?? 95) * 0.96, qber: (stats?.qber ?? 2.5) * 1.1, loss: 2.3 },
                          { id: 'node-d', label: 'Relay-02', sub: 'Satellite Link', fidelity: (stats?.fidelity ?? 95) * 0.94, qber: (stats?.qber ?? 2.5) * 1.18, loss: 3.1 },
                          { id: 'node-e', label: 'IOF-Demo-02', sub: 'Remote Node', fidelity: (stats?.fidelity ?? 95) * 0.92, qber: (stats?.qber ?? 2.5) * 1.25, loss: 4.2 },
                        ]}
                      />
                    </div>
                  </div>

                  {/* Wave Ribbon showing fidelity history */}
                  <div className={`col-span-12 ${theme === 'ir' ? 'bg-white/80 border-surface-border shadow-md' : 'bg-slate-900/60 border-slate-800'} border rounded-[2.5rem] p-8 flex flex-col`} style={{ minHeight: 260 }}>
                    <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase mb-4 flex items-center gap-2">
                      <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" class="text-pink-500"></iconify-icon>
                      Entanglement Fidelity — Quantum Wave Ribbon
                      <span className="ml-auto text-[9px] font-mono text-pink-500">{(stats?.fidelity ?? 95).toFixed(2)}%</span>
                    </h3>
                    <div className="overflow-hidden rounded-2xl" style={{ height: 200, background: theme === 'ir' ? '#f0f2f5' : '#020617', border: '1px solid', borderColor: theme === 'ir' ? 'rgba(249,115,22,0.15)' : '#1e293b' }}>
                      <QuantumWaveRibbon
                        data={keyExchangeHistory.map((_, i) => 94 + Math.sin(i * 0.3) * 3 + Math.random() * 1.5)}
                        color="#d946ef"
                        glowColor="rgba(217,70,239,0.5)"
                        height={200}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'support' && (
              <motion.div 
                key="support"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="h-full flex items-center justify-center p-8"
              >
                <div className={`text-center p-20 ${theme === 'ir' ? 'bg-white/80 border-surface-border shadow-xl' : 'bg-slate-900/70 border-slate-800'} border rounded-[3rem] w-full max-w-2xl relative overflow-hidden`}>
                   <div className="absolute -top-40 -left-40 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl"></div>
                   <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-pink-500/10 rounded-full blur-3xl"></div>
                   
                   <div className={`w-32 h-32 rounded-full border flex items-center justify-center mx-auto mb-12 relative z-10 ${theme === 'ir' ? 'border-slate-300 bg-slate-50' : 'border-slate-700 bg-slate-950'}`}>
                      <iconify-icon icon="solar:shield-keyhole-bold-duotone" width="60" class="text-cyan-500"></iconify-icon>
                      <div className="absolute -inset-4 border border-cyan-500/20 rounded-full animate-spin-slow" style={{ animationDuration: '10s' }}></div>
                   </div>
                   
                   <h2 className="text-2xl font-mono font-black tracking-widest text-content-main uppercase mb-4 relative z-10">Restricted Area</h2>
                   <div className="h-px w-20 bg-cyan-500/50 mx-auto mb-8 relative z-10"></div>
                   <p className="text-content-sub font-mono text-xs tracking-widest uppercase leading-relaxed relative z-10">
                     System logs and diagnostic tools require Level 4 Authorization.<br/>
                     Please connect your physical security key or contact your Qu‑Day administrator.
                   </p>
                </div>
              </motion.div>
            )}
         </AnimatePresence>
         </ErrorBoundary>
      </main>

      {/* Theme Toggle Override (Invisible but present for structure adherence) */}
      <div className="hidden" onClick={toggleTheme}></div>
    </div>
  );
};

export default QKDDashboard;
