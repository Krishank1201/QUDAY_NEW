import { useSyncExternalStore } from 'react';
import type { TelemetryMetrics } from '../types';

const initialTelemetry: TelemetryMetrics = {
  fidelity: 98.1,
  qber: 1.1,
  secureKeyRate: 16.8,
  sync: 99.9,
  photonPairs: 5620,
  channelLoss: 6.4,
  heralding: 44.3,
};

let telemetry = initialTelemetry;
let intervalId: number | null = null;
const listeners = new Set<() => void>();

const updateTelemetry = () => {
  telemetry = {
    fidelity: Math.min(98.8, Math.max(95.8, telemetry.fidelity + (Math.random() - 0.48) * 0.40)),
    qber: Math.min(2.4, Math.max(0.9, telemetry.qber + (Math.random() - 0.46) * 0.18)),
    secureKeyRate: Math.min(18.8, Math.max(11.5, telemetry.secureKeyRate + (Math.random() - 0.5) * 1.2)),
    sync: Math.min(100, Math.max(99.4, telemetry.sync + (Math.random() - 0.5) * 0.04)),
    photonPairs: Math.min(6100, Math.max(4400, telemetry.photonPairs + (Math.random() - 0.5) * 220)),
    channelLoss: Math.min(8.4, Math.max(6.5, telemetry.channelLoss + (Math.random() - 0.5) * 0.25)),
    heralding: Math.min(44.9, Math.max(39.4, telemetry.heralding + (Math.random() - 0.5) * 0.5)),
  };
  listeners.forEach(listener => listener());
};

const stopUpdates = () => {
  if (intervalId !== null) {
    window.clearInterval(intervalId);
    intervalId = null;
  }
};

const startUpdates = () => {
  if (intervalId === null && document.visibilityState === 'visible') {
    intervalId = window.setInterval(updateTelemetry, 1200);
  }
};

const handleVisibilityChange = () => {
  stopUpdates();
  if (document.visibilityState === 'visible') {
    updateTelemetry();
    startUpdates();
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  if (listeners.size === 1) {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    startUpdates();
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopUpdates();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
  };
};

const getSnapshot = () => telemetry;

export const useTelemetry = () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
