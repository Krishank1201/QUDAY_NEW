import React from 'react';
import SystemHUD from './SystemHUD';
import { useTelemetry } from '../services/telemetryStore';

export const LiveSystemHUD: React.FC = () => {
  const telemetry = useTelemetry();
  return <SystemHUD telemetry={telemetry} />;
};

export const TelemetryTicker: React.FC = () => {
  const telemetry = useTelemetry();
  const items = [
    `// SIMULATED TELEMETRY`,
    `// ENTANGLEMENT FIDELITY: ${telemetry.fidelity.toFixed(2)}%`,
    '// NODE: JENA_HUB_01',
    '// PROTOCOL: BBM92 | BB84 | E91 | RI-QKD',
    `// SIMULATED KEY RATE: ${telemetry.secureKeyRate.toFixed(1)} kbps`,
    `// QBER: ${telemetry.qber.toFixed(2)}%`,
    '// ORIGIN: JENA_GER',
  ];

  return (
    <div className="flex gap-20 animate-marquee whitespace-nowrap text-[9px] font-mono text-quantum-500/60 uppercase tracking-[0.3em] font-bold">
      {[...items, ...items].map((item, index) => (
        <span key={index} className="flex items-center gap-3">
          <iconify-icon icon="solar:star-bold"></iconify-icon> {item}
        </span>
      ))}
    </div>
  );
};
