import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, 
  BarChart, Bar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend, LineChart, Line, ComposedChart
} from 'recharts';
import * as d3 from 'd3';
import { Language, TelemetryMetrics } from '../types';
import type { ThemeMode } from '../types';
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
  theme: ThemeMode;
  toggleTheme: () => void;
  telemetry?: TelemetryMetrics;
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
  theme?: ThemeMode;
}

const D3KeyExchangeChart: React.FC<D3LineChartProps> = ({ data, theme: themeMode = 'night' }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dataRef = useRef(data);
  dataRef.current = data;
  const [dimensions, setDimensions] = useState({ width: 600, height: 220 });

  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setDimensions((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
        }
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  const palette = themeMode === 'day'
    ? {
        gradStart: '#ea580c',
        gradEnd: '#0891b2',
        gridStroke: '#d6d3d1',
        gridOpacity: '0.65',
        tickColor: '#57534e',
        domainStroke: '#d6d3d1',
        dotStroke: '#ffffff',
        tooltipBg: 'rgba(255,255,255,0.97)',
        tooltipBorder: 'rgba(234,88,12,0.35)',
        tooltipText: '#171717',
        areaOpacity: '0.24',
      }
    : themeMode === 'evening'
      ? {
          gradStart: '#FF7138',
          gradEnd: '#A56BFF',
          gridStroke: '#B8AEBB',
          gridOpacity: '0.20',
          tickColor: '#B8AEBB',
          domainStroke: '#443342',
          dotStroke: '#19151B',
          tooltipBg: 'rgba(36, 29, 37, 0.97)',
          tooltipBorder: 'rgba(255, 113, 56, 0.40)',
          tooltipText: '#F7F1F5',
          areaOpacity: '0.32',
        }
      : {
          gradStart: '#10b981',
          gradEnd: '#06b6d4',
          gridStroke: '#1e3a5f',
          gridOpacity: '0.35',
          tickColor: '#94a3b8',
          domainStroke: '#1e293b',
          dotStroke: '#020617',
          tooltipBg: 'rgba(2,6,23,0.95)',
          tooltipBorder: 'rgba(16,185,129,0.25)',
          tooltipText: '#e2e8f0',
          areaOpacity: '0.38',
        };

  // Build persistent SVG structure once per dimension/theme change
  useEffect(() => {
    const svg = svgRef.current;
    const container = containerRef.current;
    if (!svg || !container) return;

    const svgSel = d3.select(svg);
    svgSel.selectAll('*').remove();

    const isNarrow = dimensions.width < 420;
    const margin = { top: 16, right: isNarrow ? 14 : 24, bottom: 28, left: isNarrow ? 48 : 58 };
    const chartWidth = dimensions.width - margin.left - margin.right;
    const chartHeight = dimensions.height - margin.top - margin.bottom;
    if (chartWidth <= 0 || chartHeight <= 0) return;

    svgSel.attr('width', dimensions.width).attr('height', dimensions.height);

    const defs = svgSel.append('defs');
    const areaGrad = defs.append('linearGradient').attr('id', 'd3-area-grad').attr('x1', '0%').attr('y1', '0%').attr('x2', '0%').attr('y2', '100%');
    areaGrad.append('stop').attr('offset', '0%').attr('stop-color', palette.gradStart).attr('stop-opacity', palette.areaOpacity);
    areaGrad.append('stop').attr('offset', '65%').attr('stop-color', palette.gradEnd).attr('stop-opacity', '0.06');
    areaGrad.append('stop').attr('offset', '100%').attr('stop-color', palette.gradEnd).attr('stop-opacity', '0');

    const lineGrad = defs.append('linearGradient').attr('id', 'd3-line-grad').attr('x1', '0%').attr('y1', '0%').attr('x2', '100%').attr('y2', '0%');
    lineGrad.append('stop').attr('offset', '0%').attr('stop-color', palette.gradEnd);
    lineGrad.append('stop').attr('offset', '50%').attr('stop-color', palette.gradStart);
    lineGrad.append('stop').attr('offset', '100%').attr('stop-color', palette.gradEnd);

    const g = svgSel.append('g').attr('class', 'chart-root').attr('transform', `translate(${margin.left},${margin.top})`);
    g.append('g').attr('class', 'grid');
    g.append('g').attr('class', 'x-axis').attr('transform', `translate(0,${chartHeight})`);
    g.append('g').attr('class', 'y-axis');
    g.append('path').attr('class', 'area-path').attr('fill', 'url(#d3-area-grad)');
    g.append('path').attr('class', 'glow-path').attr('fill', 'none').attr('stroke', palette.gradStart).attr('stroke-width', 6).attr('opacity', 0.12).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
    g.append('path').attr('class', 'line-path').attr('fill', 'none').attr('stroke', 'url(#d3-line-grad)').attr('stroke-width', 2.2).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');

    const focus = g.append('g').attr('class', 'focus-group').style('display', 'none');
    focus.append('circle').attr('r', 5).attr('fill', palette.gradStart).attr('stroke', palette.dotStroke).attr('stroke-width', 2);
    focus.append('line').attr('class', 'v-line').attr('y1', 0).attr('y2', chartHeight).attr('stroke', palette.gradStart).attr('stroke-width', 1).attr('stroke-dasharray', '4,3').attr('opacity', 0.5);
    focus.append('line').attr('class', 'h-line').attr('x1', 0).attr('x2', chartWidth).attr('stroke', palette.gradStart).attr('stroke-width', 1).attr('stroke-dasharray', '4,3').attr('opacity', 0.3);

    const tooltipDiv = d3.select(container).append('div')
      .style('position', 'absolute').style('pointer-events', 'none').style('opacity', '0')
      .style('transition', 'opacity 0.15s').style('z-index', '50')
      .style('font-family', 'JetBrains Mono, monospace').style('font-size', '10px')
      .style('padding', '8px 12px').style('border-radius', '12px')
      .style('border', `1px solid ${palette.tooltipBorder}`)
      .style('background', palette.tooltipBg)
      .style('color', palette.tooltipText)
      .style('box-shadow', '0 8px 24px rgba(0,0,0,0.2)');

    g.append('rect').attr('width', chartWidth).attr('height', chartHeight).attr('fill', 'none').attr('pointer-events', 'all')
      .on('mouseover', () => { focus.style('display', null); tooltipDiv.style('opacity', '1'); })
      .on('mouseout', () => { focus.style('display', 'none'); tooltipDiv.style('opacity', '0'); })
      .on('mousemove', (event) => {
        const curData = dataRef.current;
        if (!curData.length) return;
        const xScale = d3.scaleLinear()
          .domain([d3.min(curData, (d) => d.time) ?? 0, d3.max(curData, (d) => d.time) ?? 60])
          .range([0, chartWidth]);
        const yScale = d3.scaleLinear().domain([1400, 2500]).range([chartHeight, 0]);
        const [mouseX] = d3.pointer(event);
        const xValue = xScale.invert(mouseX);
        const bisect = d3.bisector<{ time: number; rate: number }, number>((d) => d.time).center;
        const d = curData[bisect(curData, xValue)];
        if (d) {
          const px = xScale(d.time);
          const py = yScale(d.rate);
          focus.attr('transform', `translate(${px},${py})`);
          focus.select('.v-line').attr('transform', `translate(0,${-py})`);
          focus.select('.h-line').attr('transform', `translate(${-px},0)`);
          const secAgo = Math.max(0, (curData[curData.length - 1]?.time ?? 0) - d.time);
          tooltipDiv
            .html(`<div style="color:${palette.gradStart};font-weight:800;margin-bottom:2px;font-size:11px">${Math.round(d.rate)} bps</div><div style="opacity:0.7;font-size:9px">${secAgo === 0 ? 'Simulated · Now' : `-${secAgo}s`}</div>`)
            .style('right', chartWidth - px > 120 ? 'auto' : '12px')
            .style('left', chartWidth - px > 120 ? `${px + margin.left + 12}px` : 'auto')
            .style('top', `${Math.max(4, py - 12)}px`);
        }
      });

    return () => {
      tooltipDiv.remove();
    };
  }, [dimensions, themeMode]);

  // Update paths and axes in place when data changes
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !data.length) return;

    const isNarrow = dimensions.width < 420;
    const margin = { top: 16, right: isNarrow ? 14 : 24, bottom: 28, left: isNarrow ? 48 : 58 };
    const chartWidth = dimensions.width - margin.left - margin.right;
    const chartHeight = dimensions.height - margin.top - margin.bottom;
    if (chartWidth <= 0 || chartHeight <= 0) return;

    const x = d3.scaleLinear()
      .domain([d3.min(data, (d) => d.time) ?? 0, d3.max(data, (d) => d.time) ?? 60])
      .range([0, chartWidth]);
    const y = d3.scaleLinear().domain([1400, 2500]).range([chartHeight, 0]);

    const g = d3.select(svg).select<SVGGElement>('.chart-root');
    if (g.empty()) return;

    g.select<SVGGElement>('.grid')
      .call(d3.axisLeft(y).ticks(4).tickSize(-chartWidth).tickFormat(() => ''))
      .call((gg) => gg.select('.domain').remove())
      .selectAll('.tick line')
      .attr('stroke', palette.gridStroke)
      .attr('stroke-opacity', palette.gridOpacity)
      .attr('stroke-dasharray', '4,5');

    g.select<SVGGElement>('.x-axis')
      .call(d3.axisBottom(x).ticks(isNarrow ? 4 : Math.max(4, Math.floor(chartWidth / 90)))
        .tickFormat((d) => {
          const last = data[data.length - 1];
          if (!last) return '';
          const diff = last.time - (d as number);
          return diff === 0 ? 'Now' : `-${diff}s`;
        }))
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-size', isNarrow ? '9px' : '10px')
      .attr('color', palette.tickColor)
      .call((gg) => gg.select('.domain').attr('stroke', palette.domainStroke))
      .call((gg) => gg.selectAll('.tick line').attr('stroke', 'none'));

    g.select<SVGGElement>('.y-axis')
      .call(d3.axisLeft(y).ticks(4).tickFormat((d) => `${d}`))
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-size', isNarrow ? '9px' : '10px')
      .attr('color', palette.tickColor)
      .call((gg) => gg.select('.domain').attr('stroke', palette.domainStroke))
      .call((gg) => gg.selectAll('.tick line').attr('stroke', 'none'));

    const area = d3.area<{ time: number; rate: number }>().x((d) => x(d.time)).y0(chartHeight).y1((d) => y(d.rate)).curve(d3.curveMonotoneX);
    const line = d3.line<{ time: number; rate: number }>().x((d) => x(d.time)).y((d) => y(d.rate)).curve(d3.curveMonotoneX);

    g.select<SVGPathElement>('.area-path').datum(data).attr('d', area);
    g.select<SVGPathElement>('.glow-path').datum(data).attr('d', line);
    g.select<SVGPathElement>('.line-path').datum(data).attr('d', line);
  }, [data, dimensions, themeMode]);

  return (
    <div ref={containerRef} className="w-full relative h-[220px]">
      <svg ref={svgRef} className="w-full h-full overflow-visible"></svg>
    </div>
  );
};

// Helper for theme-adaptive card classes
const card = (theme: string, extra = '') =>
  `${theme === 'ir'
    ? 'bg-white border-slate-200/65 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.08),0_0_0_1px_rgba(249,115,22,0.06)] text-slate-900'
    : 'bg-gradient-to-b from-slate-900/80 to-slate-900/40 backdrop-blur-xl border-slate-700/40 text-slate-200'
  } border rounded-[2.5rem] ${extra}`;

const QKDDashboard: React.FC<QKDDashboardProps> = ({ lang, onBack, theme: themeMode, toggleTheme, telemetry }) => {
  const theme = themeMode === 'day' ? 'ir' : 'uv';
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [tick, setTick] = useState(0);
  const [interfaceReady, setInterfaceReady] = useState(false);

  // Non-blocking progressive interface reveal (respects prefers-reduced-motion)
  useEffect(() => {
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setInterfaceReady(true);
      return;
    }
    const timer = window.setTimeout(() => setInterfaceReady(true), 450);
    return () => window.clearTimeout(timer);
  }, []);

  const surfaceCard = themeMode === 'day'
    ? 'bg-white border-stone-200/80 shadow-[0_4px_24px_-4px_rgba(23,23,23,0.08)]'
    : themeMode === 'evening'
      ? 'bg-[#241D25]/92 border-[#443342] shadow-[0_8px_28px_-8px_rgba(10,6,12,0.5)]'
      : 'bg-gradient-to-b from-slate-900/80 to-slate-900/40 backdrop-blur-xl border-slate-700/60';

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

  const [stats, setStats] = useState({
    sync: telemetry?.sync ?? 99.8,
    qber: telemetry?.qber ?? 1.42,
    fidelity: telemetry?.fidelity ?? 97.2,
    keyRate: telemetry?.secureKeyRate ? telemetry.secureKeyRate * 1000 : 16800
  });

  useEffect(() => {
    if (telemetry) {
      setStats({
        sync: telemetry.sync,
        qber: telemetry.qber,
        fidelity: telemetry.fidelity,
        keyRate: telemetry.secureKeyRate * 1000,
      });
    }
  }, [telemetry]);

  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      setTick(t => t + 1);

      if (!telemetry) {
        // Each metric walks independently within realistic simulated QKD bounds
        setStats(prev => {
          // Fidelity: 95.5–99.2 % — drifts slowly
          const nextFidelity = Math.min(99.2, Math.max(95.5,
            prev.fidelity + (Math.random() - 0.48) * 0.6
          ));
          // QBER: 0.8–3.8 % — independent random walk, NOT derived from fidelity
          const nextQber = Math.min(3.8, Math.max(0.8,
            prev.qber + (Math.random() - 0.46) * 0.22
          ));
          const newKeyRate = Math.min(20000, Math.max(11000,
            prev.keyRate + (Math.random() - 0.5) * 800
          ));
          return {
            sync: Math.min(100, Math.max(99.1, prev.sync + (Math.random() - 0.5) * 0.04)),
            qber: nextQber,
            fidelity: nextFidelity,
            keyRate: newKeyRate,
          };
        });
      }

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
          rate: Math.min(2400, Math.max(1500,
            (prev[prev.length-1]?.rate ?? 2000) + (Math.random() - 0.5) * 120))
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
         style={{ backgroundImage: theme === 'ir' ? 'linear-gradient(180deg, #ffffff 0%, #f7f7f5 100%)' : themeMode === 'evening' ? 'radial-gradient(circle at 18% 0%, rgba(255,113,56,0.10), transparent 45%), radial-gradient(circle at 82% 100%, rgba(165,107,255,0.10), transparent 45%), linear-gradient(180deg, #211A22 0%, #19151B 100%)' : 'radial-gradient(circle at center, #0f172a 0%, #020617 100%)' }}>

      {/* Blueprint Grid Background overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03]" 
           style={{ backgroundImage: `linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)`, backgroundSize: '40px 40px' }} />

      {/* Sidebar */}
      <aside className={`w-full lg:w-80 border-b lg:border-b-0 lg:border-r flex flex-col p-6 lg:p-8 relative z-10 flex-shrink-0 lg:sticky lg:top-28 lg:h-[calc(100vh-140px)] rounded-2xl lg:rounded-none lg:overflow-visible mx-4 lg:mx-0 ${
        theme === 'ir'
          ? 'bg-white/95 backdrop-blur-xl border-slate-200/90 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.08)]'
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

        <div className="mt-auto pt-8 border-t border-slate-800/20 relative z-10 space-y-3">
           <button 
             onClick={() => setIsPaused(prev => !prev)}
             className={`w-full py-4 rounded-full border shadow-sm transition-all group flex items-center justify-center gap-3 relative overflow-hidden ${
               isPaused 
                 ? theme === 'ir'
                   ? 'bg-amber-500/10 border-amber-500/40 text-amber-800 hover:bg-amber-500/20'
                   : 'bg-amber-950/40 border-amber-500/50 text-slate-300 hover:bg-amber-900/40' 
                 : theme === 'ir'
                   ? 'bg-slate-100 border-slate-300/80 text-slate-800 hover:bg-red-50 hover:border-red-300 hover:text-red-600'
                   : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-red-950/40 hover:border-red-500/50'
             }`}
           >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-red-500/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
              <div className={`w-2.5 h-2.5 rounded-full ${isPaused ? 'bg-amber-500 shadow-[0_0_10px_#f59e0b]' : 'bg-red-500 group-hover:shadow-[0_0_10px_#ef4444]'} transition-shadow`}></div>
              <span className={`text-[10px] font-black tracking-[0.2em] font-mono transition-colors ${
                theme === 'ir' ? 'text-slate-800 group-hover:text-red-600' : 'text-slate-400 group-hover:text-red-400'
              }`}>
                {isPaused ? 'RESUME SIMULATION' : 'PAUSE SYSTEM'}
              </span>
           </button>

           <button 
             onClick={onBack}
             className={`w-full py-3 rounded-full border transition-all group flex items-center justify-center gap-2 relative overflow-hidden ${
               theme === 'ir'
                 ? 'border-slate-300/80 bg-white hover:bg-slate-50 hover:border-orange-300 shadow-sm text-slate-700'
                 : 'border-slate-800 bg-slate-950 hover:bg-slate-900 hover:border-cyan-500/40 text-slate-400'
             }`}
           >
              <iconify-icon icon="solar:alt-arrow-left-linear" width="14" className={theme === 'ir' ? 'text-slate-600 group-hover:text-orange-600' : 'text-slate-400 group-hover:text-cyan-400'}></iconify-icon>
              <p className={`text-[9px] font-bold uppercase tracking-widest ${theme === 'ir' ? 'text-slate-500' : 'text-slate-600'}`}>DEVELOPED BY</p>
              <div className="flex items-center gap-2">
                <iconify-icon icon="solar:q-circle-bold-duotone" width="16" className={theme === 'ir' ? 'text-orange-600' : 'text-slate-400'}></iconify-icon>
                <h2 className={`text-[10px] font-black tracking-[0.2em] ${theme === 'ir' ? 'text-slate-900' : 'text-slate-300'}`}>Qu‑Day</h2>
              </div>
           </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-grow p-4 lg:p-8 relative z-10 min-w-0">
        {/* Non-blocking Progressive Interface Status Strip */}
        <div className={`mb-5 px-4 py-2.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.2em] transition-colors ${surfaceCard}`}>
          <div className="flex items-center gap-2.5">
            <span className={`w-2 h-2 rounded-full ${interfaceReady ? 'bg-emerald-500' : 'bg-quantum-500 animate-pulse'}`} />
            <span className="font-bold text-content-main">
              {interfaceReady ? 'Simulated Interface Ready' : 'Initializing Simulated Telemetry'}
            </span>
          </div>
          <span className="text-[9px] text-content-sub">
            Demo Telemetry · No Hardware Link
          </span>
        </div>
        <ErrorBoundary title="Quantum Telemetry Engine">
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div 
                key="overview"
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                className="flex flex-col gap-8"
              >
                 <div className={`${surfaceCard} border rounded-3xl sm:rounded-[2.5rem] relative overflow-hidden flex-shrink-0`} style={{ minHeight: 320 }}>
                   <div className="px-5 sm:px-7 pt-5 pb-2 flex flex-wrap items-center justify-between gap-2 relative z-10">
                     <div className="flex items-center gap-2">
                       <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
                       <span className="text-[10px] font-mono text-content-sub uppercase tracking-[0.25em] sm:tracking-[0.35em]">Simulated Entanglement Network</span>
                     </div>
                     <div className="flex items-center gap-3">
                       <span className="text-[9px] font-mono text-content-sub">SIMULATED LINK</span>
                       <span className="text-[9px] font-mono text-quantum-500 font-bold">{((stats?.keyRate ?? 16800) / 1000).toFixed(1)} kbps</span>
                     </div>
                   </div>
                   <div className="w-full h-full" style={{ minHeight: 320 }}>
                     <EntanglementNetwork
                       theme={themeMode}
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

                 <div className={`${surfaceCard} border rounded-2xl px-5 sm:px-8 py-5 shadow-sm`}>
                   <div className="flex items-center gap-3 mb-4">
                     <div className="w-1.5 h-1.5 rounded-full bg-purple-500 shadow-[0_0_8px_#a855f7] animate-pulse" />
                     <span className="text-[9px] font-mono uppercase tracking-[0.3em] text-content-sub">Simulated QKD Protocol Cycle</span>
                   </div>
                   <QuantumStateLifecycle />
                 </div>

                 <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                    {[
                      { label: 'Sync Level', value: stats?.sync ?? 100, max: 100, unit: '%', color: '#eab308', glow: '#eab308', icon: 'solar:wifi-bold-duotone', display: `${(stats?.sync ?? 100).toFixed(1)}` },
                      { label: 'QBER', value: stats?.qber ?? 2.5, max: 15, unit: '%', color: '#3b82f6', glow: '#3b82f6', icon: 'solar:bug-minimalistic-bold-duotone', display: `${(stats?.qber ?? 2.5).toFixed(2)}` },
                      { label: 'Entanglement Fidelity', value: stats?.fidelity ?? 95, max: 100, unit: '%', color: '#d946ef', glow: '#d946ef', icon: 'solar:hearts-bold-duotone', display: `${(stats?.fidelity ?? 95).toFixed(1)}` },
                      { label: 'Key Rate', value: stats?.keyRate ?? 16800, max: 25000, unit: 'bps', color: '#10b981', glow: '#10b981', icon: 'solar:key-bold-duotone', display: `${((stats?.keyRate ?? 16800) / 1000).toFixed(2)}k` },
                    ].map((m) => (
                      <div key={m.label} className={`${surfaceCard} border rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-6 flex flex-col items-center justify-center relative overflow-hidden`}>
                        {/* Ambient glow ring */}
                        {themeMode !== 'day' && <div className="absolute inset-0 rounded-[2.5rem] opacity-20" style={{ background: `radial-gradient(circle at 50% 110%, ${m.color}55 0%, transparent 65%)` }} />}
                        {/* Top accent line */}
                        <div className="absolute top-0 left-8 right-8 h-px" style={{ background: `linear-gradient(90deg, transparent, ${m.color}88, transparent)` }} />
                        <QuantumOrbitIndicator label={m.label} value={m.value} max={m.max} unit={m.unit} color={m.color} glowColor={m.glow} icon={m.icon} displayValue={m.display} glow={themeMode !== 'day'} isDark={themeMode !== 'day'} />
                      </div>
                    ))}
                 </div>

                 <div className={`${surfaceCard} border rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-6 lg:p-8 flex flex-col relative overflow-hidden`}>
                   {/* Top accent stripe */}
                   <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: themeMode === 'day' ? 'linear-gradient(90deg, transparent 0%, #ea580c 40%, #0891b2 60%, transparent 100%)' : themeMode === 'evening' ? 'linear-gradient(90deg, transparent 0%, #FF7138 40%, #A56BFF 60%, transparent 100%)' : 'linear-gradient(90deg, transparent 0%, #10b981 40%, #06b6d4 60%, transparent 100%)' }} />
                   <div className="flex flex-wrap items-center justify-between gap-2 mb-4 relative z-10">
                     <div className="flex flex-wrap items-baseline gap-2">
                       <h3 className="text-[10px] font-mono tracking-[0.25em] sm:tracking-[0.3em] text-content-sub uppercase flex items-center gap-2">
                         <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" className="text-quantum-500"></iconify-icon>
                         Key Exchange Rate
                       </h3>
                       <span className="text-[9px] font-mono text-content-dim opacity-70">Last 60s · Simulated (bps)</span>
                     </div>
                     <div className="flex items-center gap-2">
                       <span className="flex h-2 w-2 relative">
                         <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                         <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                       </span>
                       <span className="text-[9px] sm:text-[10px] font-mono text-emerald-500 font-bold tracking-widest uppercase">SIMULATED · D3 ENGINE</span>
                     </div>
                   </div>
                   <div className="w-full" style={{ height: 240 }}>
                      <D3KeyExchangeChart data={keyExchangeHistory} theme={themeMode} />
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
                <div className={`col-span-12 lg:col-span-6 ${surfaceCard} border rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-6 lg:p-8 flex flex-col relative overflow-hidden`}>
                  {/* Cyan top accent stripe */}
                  <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, #06b6d4cc, #d946efcc, transparent)' }} />
                  <div className="flex items-center gap-2 mb-1">
                    <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" className="text-cyan-500"></iconify-icon>
                    <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase">Singles [k] Radar</h3>
                    <span className="ml-auto text-[9px] font-mono text-content-dim opacity-40">H · V · D · A polarization</span>
                  </div>
                   <div style={{ height: 300 }}>
                      <ResponsiveContainer width="100%" height="100%">
                         <RadarChart cx="50%" cy="50%" outerRadius="72%" data={singlesRadarData}>
                           <PolarGrid stroke={theme === 'ir' ? '#94a3b8' : '#1e3a5f'} strokeOpacity={theme === 'ir' ? 0.6 : 0.5} />
                           <PolarAngleAxis dataKey="subject" tick={{ fill: theme === 'ir' ? '#334155' : '#94a3b8', fontSize: 11, fontFamily: 'monospace', fontWeight: 700 }} />
                           <PolarRadiusAxis angle={30} domain={[0, 500]} tick={false} axisLine={false} />
                           <Radar name="Local" dataKey="local" stroke="#06b6d4" strokeWidth={2} fill="#06b6d4" fillOpacity={0.35} />
                           <Radar name="Remote" dataKey="remote" stroke="#d946ef" strokeWidth={2} fill="#d946ef" fillOpacity={0.25} />
                           <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace', textTransform: 'uppercase', color: theme === 'ir' ? '#334155' : '#94a3b8', letterSpacing: '0.1em' }} iconType="circle" />
                           <RechartsTooltip contentStyle={{ backgroundColor: theme === 'ir' ? 'rgba(255,255,255,0.97)' : 'rgba(2,6,23,0.95)', borderColor: theme === 'ir' ? '#cbd5e1' : '#1e3a5f', fontFamily: 'monospace', borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.2)', backdropFilter: 'blur(12px)' }} itemStyle={{ color: theme === 'ir' ? '#0f172a' : '#e2e8f0' }} />
                         </RadarChart>
                      </ResponsiveContainer>
                   </div>
                </div>

                 <div className={`col-span-12 lg:col-span-6 ${surfaceCard} border rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-6 lg:p-8 flex flex-col relative overflow-hidden`}>
                    {/* Cyan top accent stripe */}
                    <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, #06b6d4cc, transparent)' }} />
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4 relative z-10">
                      <div className="flex items-center gap-2">
                        <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" className="text-cyan-500"></iconify-icon>
                        <h3 className="text-[10px] font-mono tracking-[0.25em] sm:tracking-[0.3em] text-content-sub uppercase">Photon Pair Density</h3>
                      </div>
                      <div className="px-3 py-1 rounded-full flex items-center gap-2" style={{ background: theme === 'ir' ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.12)', border: '1px solid rgba(6,182,212,0.4)' }}>
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                        <span className="text-[9px] font-mono text-cyan-500 font-bold">SIMULATED: {Math.round(coincidencesData?.[coincidencesData.length-1]?.value ?? 0)} pairs/s</span>
                      </div>
                    </div>
                    <div className="relative overflow-hidden rounded-2xl" style={{ height: 260, background: theme === 'ir' ? 'linear-gradient(135deg, #f1f5f9, #e8f4fd)' : themeMode === 'evening' ? 'linear-gradient(135deg, #211A22, #19151B)' : 'linear-gradient(135deg, #020617, #0a1628)', border: '1px solid', borderColor: theme === 'ir' ? '#bae6fd' : themeMode === 'evening' ? '#443342' : 'rgba(6,182,212,0.12)' }}>
                       <PhotonDensityViz coincidences={coincidencesData?.[coincidencesData.length-1]?.value ?? 0} />
                    </div>
                 </div>

                 <div className={`col-span-12 lg:col-span-6 ${surfaceCard} border rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-6 lg:p-8 flex flex-col relative overflow-hidden`}>
                    {/* Green top accent stripe */}
                    <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, #22c55ecc, #d946efcc, transparent)' }} />
                    <div className="flex items-center gap-2 mb-1">
                      <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" className="text-[#22c55e]"></iconify-icon>
                      <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase">Polarization Analysis</h3>
                      <span className="ml-auto text-[9px] font-mono text-content-dim opacity-40">HH · VV · DD · AA</span>
                    </div>
                    <div className="flex-grow mt-3" style={{ height: 280 }}>
                       <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={polarizationData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                            <defs>
                              <linearGradient id="barGradAlpha" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#22c55e" stopOpacity={1} />
                                <stop offset="100%" stopColor="#16a34a" stopOpacity={0.6} />
                              </linearGradient>
                              <linearGradient id="barGradBeta" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#d946ef" stopOpacity={1} />
                                <stop offset="100%" stopColor="#a21caf" stopOpacity={0.6} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={theme === 'ir' ? '#e2e8f0' : '#1e3a5f'} strokeOpacity={theme === 'ir' ? 0.8 : 0.5} />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: theme === 'ir' ? '#334155' : '#94a3b8', fontFamily: 'monospace', fontWeight: 700 }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: theme === 'ir' ? '#475569' : '#64748b', fontFamily: 'monospace' }} unit="k" />
                            <RechartsTooltip cursor={{ fill: theme === 'ir' ? '#f1f5f9' : '#0f172a', opacity: 0.6, radius: 6 }} contentStyle={{ backgroundColor: theme === 'ir' ? 'rgba(255,255,255,0.97)' : 'rgba(2,6,23,0.95)', borderColor: theme === 'ir' ? '#cbd5e1' : '#1e3a5f', fontFamily: 'monospace', borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.2)', backdropFilter: 'blur(12px)' }} itemStyle={{ color: theme === 'ir' ? '#0f172a' : '#e2e8f0' }} />
                            <Bar dataKey="value1" fill="url(#barGradAlpha)" radius={[5,5,0,0]} barSize={10} name="Set Alpha" />
                            <Bar dataKey="value2" fill="url(#barGradBeta)" radius={[5,5,0,0]} barSize={10} name="Set Beta" />
                            <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace', textTransform: 'uppercase', color: theme === 'ir' ? '#334155' : '#94a3b8', letterSpacing: '0.1em' }} iconType="circle" />
                          </BarChart>
                       </ResponsiveContainer>
                    </div>
                 </div>

                 <div className={`col-span-12 lg:col-span-6 ${surfaceCard} border rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-6 lg:p-8 flex flex-col relative overflow-hidden`}>
                    {/* Blue top accent stripe */}
                    <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, #3b82f6cc, #06b6d4cc, transparent)' }} />
                    <div className="flex items-center gap-2 mb-4">
                      <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" className="text-blue-500"></iconify-icon>
                      <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase">Coincidence Rate Ribbon</h3>
                      <span className="ml-auto text-[9px] font-mono" style={{ color: '#06b6d4', opacity: 0.7 }}>{Math.round(coincidencesData?.[coincidencesData.length-1]?.value ?? 0)} c/s</span>
                    </div>
                    <div className="relative rounded-2xl overflow-hidden" style={{ height: 220, background: theme === 'ir' ? 'linear-gradient(180deg, #eff6ff 0%, #f0f9ff 100%)' : themeMode === 'evening' ? 'linear-gradient(180deg, #2c231e 0%, #1c1512 100%)' : 'linear-gradient(180deg, #020617 0%, #0a1628 100%)', border: '1px solid', borderColor: theme === 'ir' ? '#bfdbfe' : 'rgba(59,130,246,0.12)' }}>
                       <QuantumWaveRibbon
                         data={coincidencesData.map(d => d.value)}
                         color="#06b6d4"
                         glowColor="rgba(6,182,212,0.5)"
                         height={220}
                       />
                    </div>
                 </div>

                 <div className={`col-span-12 ${
                   theme === 'ir'
                     ? 'bg-white border-slate-200/65 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.08)]'
                     : 'bg-gradient-to-b from-slate-900/80 to-slate-900/40 backdrop-blur-xl border-slate-700/40'
                 } border rounded-[2.5rem] p-8 flex flex-col relative overflow-hidden`}>
                    {/* Purple top accent stripe */}
                    <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, #a855f7cc, #d946efcc, transparent)' }} />
                    <div className="flex items-center gap-2 mb-4">
                      <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" className="text-purple-500"></iconify-icon>
                      <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase">Quantum Interference Oscilloscope</h3>
                      <span className="ml-auto text-[9px] font-mono text-purple-400 opacity-80">Heralding Efficiency</span>
                    </div>
                    <div className="relative rounded-2xl overflow-hidden" style={{ height: 240, background: theme === 'ir' ? 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)' : themeMode === 'evening' ? 'linear-gradient(135deg, #30251f 0%, #201615 100%)' : 'linear-gradient(135deg, #020617 0%, #0d0520 100%)', border: '1px solid', borderColor: theme === 'ir' ? '#e9d5ff' : 'rgba(168,85,247,0.12)' }}>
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
                className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 overflow-y-auto pr-1 sm:pr-2 pb-8"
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
                       <div key={i} className={`h-56 ${
                         theme === 'ir'
                           ? 'bg-white border-slate-200/65 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.08)]'
                           : 'bg-gradient-to-b from-slate-900/90 to-slate-900/60 border-slate-700/35'
                       } border rounded-2xl relative group overflow-hidden`}>
                          {/* Colored left accent bar */}
                          <div className="absolute left-0 top-3 bottom-3 w-[3px] rounded-full" style={{ background: `linear-gradient(180deg, ${cfg.color}, ${cfg.color}55)` }} />
                          <div className="absolute top-0 left-0 right-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${cfg.color}66, transparent)` }} />
                          <h4 className="text-[9px] font-mono text-content-sub absolute top-3 left-5 uppercase tracking-widest z-10">{cfg.label}</h4>
                          <div className="absolute top-3 right-4 text-[10px] font-mono font-black px-2.5 py-1 rounded-full z-10" style={{ border: `1px solid ${cfg.color}80`, color: cfg.color, background: theme === 'ir' ? `${cfg.color}12` : `${cfg.color}18` }}>
                            {cfg.tag}
                          </div>
                          <ResponsiveContainer width="100%" height="100%" className="-ml-1 mt-2">
                             <AreaChart data={delayDataGen(cfg.peak, 3)} margin={{ top: 24, right: 8, left: -28, bottom: 4 }}>
                               <defs>
                                 <linearGradient id={`gradS1_${i}`} x1="0" y1="0" x2="0" y2="1">
                                   <stop offset="0%" stopColor={cfg.color} stopOpacity={theme === 'ir' ? 0.5 : 0.45}/>
                                   <stop offset="100%" stopColor={cfg.color} stopOpacity={0}/>
                                 </linearGradient>
                               </defs>
                               <CartesianGrid strokeDasharray="3 4" vertical={false} stroke={theme === 'ir' ? '#e2e8f0' : '#1e293b'} strokeOpacity={theme === 'ir' ? 0.7 : 0.4} />
                               <Area type="monotone" dataKey="y" stroke={cfg.color} strokeWidth={2} fill={`url(#gradS1_${i})`} style={{ filter: `drop-shadow(0 0 6px ${cfg.color}66)` }} />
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
                       <div key={i} className={`h-56 ${
                         theme === 'ir'
                           ? 'bg-white border-slate-200/65 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.08)]'
                           : 'bg-gradient-to-b from-slate-900/90 to-slate-900/60 border-slate-700/35'
                       } border rounded-2xl relative group overflow-hidden`}>
                          {/* Colored left accent bar */}
                          <div className="absolute left-0 top-3 bottom-3 w-[3px] rounded-full" style={{ background: `linear-gradient(180deg, ${cfg.color}, ${cfg.color}55)` }} />
                          <div className="absolute top-0 left-0 right-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${cfg.color}66, transparent)` }} />
                          <h4 className="text-[9px] font-mono text-content-sub absolute top-3 left-5 uppercase tracking-widest z-10">{cfg.label}</h4>
                          <div className="absolute top-3 right-4 text-[10px] font-mono font-black px-2.5 py-1 rounded-full z-10" style={{ border: `1px solid ${cfg.color}80`, color: cfg.color, background: theme === 'ir' ? `${cfg.color}12` : `${cfg.color}18` }}>
                            {cfg.tag}
                          </div>
                          <ResponsiveContainer width="100%" height="100%" className="-ml-1 mt-2">
                             <AreaChart data={delayDataGen(cfg.peak, 4)} margin={{ top: 24, right: 8, left: -28, bottom: 4 }}>
                               <defs>
                                 <linearGradient id={`gradS2_${i}`} x1="0" y1="0" x2="0" y2="1">
                                   <stop offset="0%" stopColor={cfg.color} stopOpacity={theme === 'ir' ? 0.5 : 0.45}/>
                                   <stop offset="100%" stopColor={cfg.color} stopOpacity={0}/>
                                 </linearGradient>
                               </defs>
                               <CartesianGrid strokeDasharray="3 4" vertical={false} stroke={theme === 'ir' ? '#e2e8f0' : '#1e293b'} strokeOpacity={theme === 'ir' ? 0.7 : 0.4} />
                               <Area type="monotone" dataKey="y" stroke={cfg.color} strokeWidth={2} fill={`url(#gradS2_${i})`} style={{ filter: `drop-shadow(0 0 6px ${cfg.color}66)` }} />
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
                <div className="flex flex-wrap items-center gap-4">
                  <div className="w-2 h-2 rounded-full bg-purple-500 shadow-[0_0_12px_#a855f7] animate-pulse" />
                  <h2 className="text-xs font-mono font-black tracking-[0.3em] text-purple-400 uppercase">Quantum Lab — Interactive Research Instruments</h2>
                  <div className="ml-auto px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-[9px] font-mono text-purple-400 uppercase tracking-widest">DEMO DATA</div>
                </div>

                <div className="grid grid-cols-12 gap-8">
                  {/* Bloch Sphere */}
                  <div className={`col-span-12 lg:col-span-5 ${
                    theme === 'ir'
                      ? 'bg-white border-purple-200/45 shadow-[0_4px_24px_-4px_rgba(168,85,247,0.12)]'
                      : 'bg-gradient-to-b from-slate-900/90 to-[#120a1f]/80 backdrop-blur-xl border-purple-500/15'
                  } border rounded-[2.5rem] p-8 flex flex-col relative overflow-hidden`} style={{ minHeight: 380 }}>
                    <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, #a855f7cc, #d946efcc, transparent)' }} />
                    <div className="absolute bottom-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg, transparent, #a855f720, transparent)' }} />
                    <div className="flex items-center gap-2 mb-1">
                      <iconify-icon icon="solar:atom-bold-duotone" className="text-purple-500"></iconify-icon>
                      <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase">Bloch Sphere — Simulated |ψ⟩ State</h3>
                    </div>
                    <p className="text-[9px] font-mono mb-4" style={{ color: theme === 'ir' ? '#94a3b8' : '#64748b' }}>Drag to rotate · Precessing qubit state vector</p>
                    <div className="flex-grow">
                      <BlochSphere3D live={!isPaused} />
                    </div>
                  </div>

                  {/* Entanglement Network */}
                  <div className={`col-span-12 lg:col-span-7 ${
                    theme === 'ir'
                      ? 'bg-white border-cyan-200/45 shadow-[0_4px_24px_-4px_rgba(6,182,212,0.12)]'
                      : 'bg-gradient-to-b from-slate-900/90 to-[#041018]/80 backdrop-blur-xl border-cyan-500/15'
                  } border rounded-[2.5rem] p-8 flex flex-col relative overflow-hidden`} style={{ minHeight: 380 }}>
                    <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, #06b6d4cc, #22d3eecc, transparent)' }} />
                    <div className="flex items-center gap-2 mb-1">
                      <iconify-icon icon="solar:share-circle-bold-duotone" className="text-cyan-500"></iconify-icon>
                      <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase">Entanglement Network Topology</h3>
                      <div className="ml-auto px-2.5 py-1 rounded-full flex items-center gap-1.5" style={{ background: theme === 'ir' ? 'rgba(6,182,212,0.08)' : 'rgba(6,182,212,0.12)', border: '1px solid rgba(6,182,212,0.3)' }}>
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                        <span className="text-[8px] font-mono text-cyan-400">5 DEMO NODES</span>
                      </div>
                    </div>
                    <p className="text-[9px] font-mono mb-4" style={{ color: theme === 'ir' ? '#94a3b8' : '#64748b' }}>Hover nodes to explore demo channel metrics</p>
                    <div className="flex-grow">
                      <EntanglementNetwork
                        theme={themeMode}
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
                  <div className={`col-span-12 ${
                    theme === 'ir'
                      ? 'bg-white border-pink-200/45 shadow-[0_4px_24px_-4px_rgba(217,70,239,0.1)]'
                      : 'bg-gradient-to-b from-slate-900/80 to-slate-900/40 backdrop-blur-xl border-pink-500/15'
                  } border rounded-[2.5rem] p-8 flex flex-col relative overflow-hidden`} style={{ minHeight: 260 }}>
                    {/* Pink/fuchsia accent stripe */}
                    <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, #d946efcc, #ec4899cc, transparent)' }} />
                    <div className="flex items-center gap-2 mb-4">
                      <iconify-icon icon="solar:round-alt-arrow-right-line-duotone" className="text-pink-500"></iconify-icon>
                      <h3 className="text-[10px] font-mono tracking-[0.3em] text-content-sub uppercase">Entanglement Fidelity — Quantum Wave Ribbon</h3>
                      <div className="ml-auto px-3 py-1 rounded-full" style={{ background: theme === 'ir' ? 'rgba(217,70,239,0.08)' : 'rgba(217,70,239,0.12)', border: '1px solid rgba(217,70,239,0.3)' }}>
                        <span className="text-[10px] font-mono font-bold" style={{ color: '#d946ef' }}>{(stats?.fidelity ?? 95).toFixed(2)}%</span>
                      </div>
                    </div>
                    <div className="overflow-hidden rounded-2xl" style={{ height: 200, background: theme === 'ir' ? 'linear-gradient(135deg, #fdf4ff 0%, #fce7f3 100%)' : themeMode === 'evening' ? 'linear-gradient(135deg, #2e221e 0%, #211817 100%)' : 'linear-gradient(135deg, #020617 0%, #150520 100%)', border: '1px solid', borderColor: theme === 'ir' ? '#f5d0fe' : 'rgba(217,70,239,0.12)' }}>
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
                <div className={`text-center p-8 sm:p-14 lg:p-20 ${surfaceCard} border rounded-3xl sm:rounded-[3rem] w-full max-w-2xl relative overflow-hidden`}>
                   <div className="absolute -top-40 -left-40 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl"></div>
                   <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-pink-500/10 rounded-full blur-3xl"></div>
                   
                   <div className={`w-32 h-32 rounded-full border flex items-center justify-center mx-auto mb-12 relative z-10 ${theme === 'ir' ? 'border-slate-300 bg-slate-50' : 'border-slate-700 bg-slate-950'}`}>
                      <iconify-icon icon="solar:shield-keyhole-bold-duotone" width="60" className="text-cyan-500"></iconify-icon>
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
