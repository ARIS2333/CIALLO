import { create } from "zustand";

export type Emotion = "neutral" | "happy" | "laugh" | "curious" | "surprised" | "sigh" | "smile" | "sad" | "angry" | "shy";
export type Action = "remain still" | "jump up and down" | "sway left and right";

interface EmotionState {
  emotion: Emotion;
  action: Action;
  setEmotion: (emotion: Emotion) => void;
  setAction: (action: Action) => void;
}

export const useAppearanceStore = create<EmotionState>((set) => ({
  emotion: "neutral",
  setEmotion: (emotion) => set({ emotion }),
  action: "remain still",
  setAction: (action) => set({ action }),
}));

