import { useRef, useSyncExternalStore } from 'react';
import { TelemetryMetrics } from '../types';

export interface TelemetryHistoryPoint {
  fidelity: number;
  qber: number;
}

export interface TelemetryState {
  metrics: TelemetryMetrics;
  history: TelemetryHistoryPoint[];
  lastUpdated: number;
}

const MAX_HISTORY_LENGTH = 60;
const TELEMETRY_INTERVAL_MS = 1200;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

let state: TelemetryState = {
  metrics: {
    fidelity: 98.1,
    qber: 1.1,
    secureKeyRate: 16.8,
    sync: 99.9,
    photonPairs: 5620,
    channelLoss: 6.4,
    heralding: 44.3,
  },
  history: [
    { fidelity: 98.1, qber: 1.1 },
    { fidelity: 98.0, qber: 1.2 },
    { fidelity: 98.2, qber: 1.0 },
    { fidelity: 98.3, qber: 1.0 },
  ],
  lastUpdated: Date.now(),
};

const listeners = new Set<() => void>();
let intervalId: ReturnType<typeof setInterval> | null = null;

function stepTelemetry() {
  const prev = state.metrics;
  const fidelity = clamp(prev.fidelity + (Math.random() - 0.48) * 0.40, 95.8, 98.8);
  const qber = clamp(prev.qber + (Math.random() - 0.46) * 0.18, 0.9, 2.4);
  const secureKeyRate = clamp(prev.secureKeyRate + (Math.random() - 0.5) * 1.2, 11.5, 18.8);
  const sync = clamp(prev.sync + (Math.random() - 0.5) * 0.04, 99.4, 100);
  const photonPairs = clamp(prev.photonPairs + (Math.random() - 0.5) * 220, 4400, 6100);
  const channelLoss = clamp(prev.channelLoss + (Math.random() - 0.5) * 0.25, 6.5, 8.4);
  const heralding = clamp(prev.heralding + (Math.random() - 0.5) * 0.5, 39.4, 44.9);

  const nextMetrics: TelemetryMetrics = {
    fidelity,
    qber,
    secureKeyRate,
    sync,
    photonPairs,
    channelLoss,
    heralding,
  };

  const nextHistory =
    state.history.length >= MAX_HISTORY_LENGTH
      ? [...state.history.slice(-(MAX_HISTORY_LENGTH - 1)), { fidelity, qber }]
      : [...state.history, { fidelity, qber }];

  state = {
    metrics: nextMetrics,
    history: nextHistory,
    lastUpdated: Date.now(),
  };

  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (intervalId === null) {
    intervalId = setInterval(stepTelemetry, TELEMETRY_INTERVAL_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  };
}

function getSnapshot(): TelemetryState {
  return state;
}

/**
 * Subscribe to a derived slice of telemetry state without re-rendering
 * when unrelated fields change.
 */
export function useTelemetrySelector<T>(
  selector: (s: TelemetryState) => T,
  isEqual: (a: T, b: T) => boolean = Object.is
): T {
  const cacheRef = useRef<{ hasValue: boolean; value: T }>({
    hasValue: false,
    value: undefined as unknown as T,
  });

  return useSyncExternalStore(
    subscribe,
    () => {
      const next = selector(getSnapshot());
      if (cacheRef.current.hasValue && isEqual(cacheRef.current.value, next)) {
        return cacheRef.current.value;
      }
      cacheRef.current = { hasValue: true, value: next };
      return next;
    },
    () => selector(getSnapshot())
  );
}

export function useTelemetry(): TelemetryMetrics {
  return useTelemetrySelector((s) => s.metrics);
}

export function useTelemetryHistory(): TelemetryHistoryPoint[] {
  return useTelemetrySelector((s) => s.history);
}

export function getTelemetrySnapshot(): TelemetryState {
  return state;
}
