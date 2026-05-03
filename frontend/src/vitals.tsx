import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { useAuth } from "./auth";

export type Vital = {
  bpm: number;
  spo2: number;
  temperature: number;
  steps: number;
  recorded_at: string;
};

type AlertCreated = {
  id: string;
  alert_type: string;
  message: string;
  bpm?: number;
  spo2?: number;
  temperature?: number;
  created_at: string;
};

type VitalsCtx = {
  latest: Vital | null;
  history: Vital[];
  isStreaming: boolean;
  startStream: () => void;
  stopStream: () => void;
  lastAutoAlert: AlertCreated | null;
  clearAutoAlert: () => void;
  simulateAnomaly: () => void;
};

const Ctx = createContext<VitalsCtx | null>(null);

// Gentle random walk around a center value
function walk(current: number, center: number, step: number, min: number, max: number) {
  const pull = (center - current) * 0.08;
  const noise = (Math.random() - 0.5) * 2 * step;
  return Math.max(min, Math.min(max, current + pull + noise));
}

export function VitalsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [latest, setLatest] = useState<Vital | null>(null);
  const [history, setHistory] = useState<Vital[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [lastAutoAlert, setLastAutoAlert] = useState<AlertCreated | null>(null);

  const stateRef = useRef({ bpm: 76, spo2: 98, temp: 36.7, steps: 2840, anomaly: 0 });
  const intervalRef = useRef<any>(null);

  const tick = async () => {
    const s = stateRef.current;
    // anomaly mode biases metrics to critical values for ~16 ticks (~40s total)
    if (s.anomaly > 0) {
      s.bpm = walk(s.bpm, 185, 10, 40, 210);
      s.spo2 = walk(s.spo2, 82, 3, 70, 100);
      s.temp = walk(s.temp, 39.8, 0.3, 35, 41);
      s.anomaly -= 1;
    } else {
      s.bpm = walk(s.bpm, 76, 2, 55, 110);
      s.spo2 = walk(s.spo2, 98, 0.3, 94, 100);
      s.temp = walk(s.temp, 36.7, 0.05, 36.2, 37.3);
    }
    s.steps += Math.floor(Math.random() * 3);

    const reading: Vital = {
      bpm: Math.round(s.bpm),
      spo2: Math.round(s.spo2),
      temperature: Math.round(s.temp * 10) / 10,
      steps: s.steps,
      recorded_at: new Date().toISOString(),
    };

    setLatest(reading);
    setHistory((h) => [...h.slice(-99), reading]);

    try {
      const { data } = await api.post("/vitals", reading);
      if (data?.alert) {
        setLastAutoAlert(data.alert);
      }
    } catch {
      // ignore network blips
    }
  };

  const startStream = () => {
    if (intervalRef.current) return;
    setIsStreaming(true);
    tick();
    intervalRef.current = setInterval(tick, 2500);
  };

  const stopStream = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsStreaming(false);
  };

  const simulateAnomaly = () => {
    stateRef.current.anomaly = 8;
  };

  useEffect(() => {
    if (!user) {
      stopStream();
      setLatest(null);
      setHistory([]);
      return;
    }
    // auto-start once logged in
    startStream();
    return () => stopStream();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  return (
    <Ctx.Provider
      value={{
        latest,
        history,
        isStreaming,
        startStream,
        stopStream,
        lastAutoAlert,
        clearAutoAlert: () => setLastAutoAlert(null),
        simulateAnomaly,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useVitals() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useVitals must be used within VitalsProvider");
  return v;
}
