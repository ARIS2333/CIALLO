import { create } from 'zustand';

// Define the types for our data
interface YouTubeTranscript {
  text: string;
  start: number;
  duration: number;
}

interface YouTubeTranscriptResponse {
  transcript: YouTubeTranscript[];
}

export interface Chapter {
  start: string;
  end: string;
  title: string;
  summary: string;
}

// Define the store state interface
interface YouTubeStore {
  // Original states
  currentVideoId: string | null; // Current video ID the user is watching
  currentTimestamp: number | null;
  setCurrentVideoId: (videoId: string | null) => void;
  setCurrentTimestamp: (timestamp: number | null) => void;
  
  // New states for processed video (different from current video)
  processedVideoId: string; // Video ID that has been processed
  setProcessedVideoId: (videoId: string) => void;
  
  // States from useYoutubeStoreDev.ts
  // State for storing the raw transcript
  rawTranscript: YouTubeTranscriptResponse | null;
  // State for storing the parsed transcript
  parsedTranscript: string;
  // State for storing the segmentation result
  segmentationResult: { chapters: Chapter[] } | null;
  // Loading state
  isLoading: boolean;
  // Error state
  error: string | null;
  // Progress states for individual processes
  isFetchingTranscript: boolean;
  isProcessingSummary: boolean;
  // Function to set raw transcript
  setRawTranscript: (transcript: YouTubeTranscriptResponse) => void;
  // Function to set parsed transcript
  setParsedTranscript: (transcript: string) => void;
  // Function to set segmentation result
  setSegmentationResult: (result: { chapters: Chapter[] } | null) => void;
  // Function to set loading state
  setIsLoading: (loading: boolean) => void;
  // Function to set error
  setError: (error: string | null) => void;
  // Function to set individual progress states
  setIsFetchingTranscript: (fetching: boolean) => void;
  setIsProcessingSummary: (processing: boolean) => void;
  // Function to reset all states
  reset: () => void;
}

// Create the store
export const useYouTubeStore = create<YouTubeStore>((set) => ({
  // Original states
  currentVideoId: null,
  currentTimestamp: null,
  
  // New state for processed video
  processedVideoId: '',
  
  // States from useYoutubeStoreDev.ts
  rawTranscript: null,
  parsedTranscript: '',
  segmentationResult: null,
  isLoading: false,
  error: null,
  isFetchingTranscript: false,
  isProcessingSummary: false,
  
  // Actions
  setCurrentVideoId: (videoId) => set({ currentVideoId: videoId }),
  setCurrentTimestamp: (timestamp) => set({ currentTimestamp: timestamp }),
  setProcessedVideoId: (videoId) => set({ processedVideoId: videoId }),
  setRawTranscript: (transcript) => set({ rawTranscript: transcript }),
  setParsedTranscript: (transcript) => set({ parsedTranscript: transcript }),
  setSegmentationResult: (result) => set({ segmentationResult: result }),
  setIsLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  setIsFetchingTranscript: (fetching) => set({ isFetchingTranscript: fetching }),
  setIsProcessingSummary: (processing) => set({ isProcessingSummary: processing }),
  reset: () => set({ 
    currentVideoId: null, 
    currentTimestamp: null,
    processedVideoId: '',
    rawTranscript: null, 
    parsedTranscript: '', 
    segmentationResult: null, 
    isLoading: false, 
    error: null,
    isFetchingTranscript: false,
    isProcessingSummary: false
  }),
}));