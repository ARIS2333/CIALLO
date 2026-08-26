import { create } from 'zustand';

export type ContextType = "Quick" | "Context" | "Complete";

interface ChatStore {
  isLoading: boolean;
  contextType: ContextType;
  setIsLoading: (isLoading: boolean) => void;
  setContextType: (contextType: ContextType) => void;
}

export const useChatStore = create<ChatStore>()((set) => ({
  isLoading: false,
  contextType: "Quick", // Default to Quick as requested
  setIsLoading: (isLoading: boolean) => set({ isLoading }),
  setContextType: (contextType: ContextType) => set({ contextType }),
}));