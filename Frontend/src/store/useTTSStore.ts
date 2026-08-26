import { create } from 'zustand';

type SynthesisState = "idle" | "running";

interface TTSStore {
  ttsState: SynthesisState;
  setTTSState: (state: SynthesisState) => void;
}

export const useTTSStore = create<TTSStore>()((set) => ({
  ttsState: "idle",
  setTTSState: (state) => set({ ttsState: state }),
}));

// Selector to compute isTtsPlaying from ttsState
export const selectIsTtsPlaying = (state: TTSStore) => state.ttsState === 'running';