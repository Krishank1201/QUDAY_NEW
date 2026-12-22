import React from 'react';
import QKDDashboard from './QKDDashboard';
import { useTelemetry } from '../services/telemetryStore';
import type { Language, TelemetryMetrics } from '../types';

interface TelemetryDashboardProps {
  lang: Language;
  onBack: () => void;
  theme: 'uv' | 'ir';
  toggleTheme: () => void;
}

const TelemetryDashboard: React.FC<TelemetryDashboardProps> = (props) => {
  const telemetry: TelemetryMetrics = useTelemetry();
  return <QKDDashboard {...props} telemetry={telemetry} />;
};

export default TelemetryDashboard;
