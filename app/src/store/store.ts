import { create } from "zustand";
import { Bus, Stop } from "./types";

interface StoreState {
  ws: WebSocket | null;
  setWs: (ws: WebSocket | null) => void;
  buses: Bus[];
  stops: Stop[];
  setBuses: (buses: Bus[]) => void;
  setStops: (stops: Stop[]) => void;
  tramLines: string[];
  setTramLines: (lines: string[]) => void;
  infoOpen: boolean;
  setInfoOpen: (open: boolean) => void;
}

export const useStore = create<StoreState>((set) => ({
  ws: null,
  setWs: (ws) => set({ ws }),
  buses: [],
  stops: [],
  setBuses: (buses) => set({ buses }),
  setStops: (stops) => set({ stops }),
  tramLines: [],
  setTramLines: (lines) => set({ tramLines: lines }),
  infoOpen: false,
  setInfoOpen: (open) => set({ infoOpen: open }),
}));
