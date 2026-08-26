// useTTS.ts - New API approach
// This hook handles the new TTS API which returns base64 encoded audio data

import { useRef, useEffect } from "react";
import { synthesizeTTS_api } from "../services/api_tts.tsx";
import type { SynthesisState } from "../types/tts";
import { useAppearanceStore, type Emotion, type Action } from '../store/useAppearanceStore';
import { useTTSStore } from "../store/useTTSStore";

interface UseTTSReturn {
  ttsState: SynthesisState;
  startTTS: (
    textSegments: string[],
    emotionSegments: string[],
    actionSegments: string[]
  ) => Promise<void>;
  stopTTS: () => Promise<any>;
  getTTSStatus: () => Promise<any>;
}

/**
 * useTTS
 * 100% pure TTS hook (no appearance or enable switch)
 * Handles playback, and cleanup only.
 */

// Type guard functions to validate emotion and action strings
function isValidEmotion(value: string): value is Emotion {
  const validEmotions: Emotion[] = ["neutral", "happy", "laugh", "curious", "surprised", "sigh", "smile", "sad", "angry", "shy"];
  return validEmotions.includes(value as Emotion);
}

function isValidAction(value: string): value is Action {
  const validActions: Action[] = ["remain still", "jump up and down", "sway left and right"];
  return validActions.includes(value as Action);
}

export default function useTTS(): UseTTSReturn {
  // TTS Control from store
  const { ttsState, setTTSState } = useTTSStore();
  // Appearance Control
  const setEmotion = useAppearanceStore((state) => state.setEmotion);
  const setAction = useAppearanceStore((state) => state.setAction);
  
  // Store timeouts to clear them if needed
  const actionTimeouts = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Store currently playing audio element to allow cancellation
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  // Store cancellation status using a ref so we can check the current value in loops
  const isCancelledRef = useRef(false);

  // Clear all pending timeouts when component unmounts or when needed
  const clearAllTimeouts = () => {
    actionTimeouts.current.forEach(timeout => clearTimeout(timeout));
    actionTimeouts.current = [];
  };

  const startTTS = async (
    textSegments: string[],
    emotionSegments: string[],
    actionSegments: string[]
  ) => {
    if (textSegments.length === 0) {
      setTTSState("idle");
      return;
    }

    try {
      setTTSState("running");
      isCancelledRef.current = false; // Reset cancellation status

      // Call the new synthesize endpoint to get base64 encoded audio data
      const response = await synthesizeTTS_api(textSegments);
      const audioDataList = response.audio_data;

      // Process each audio data sequentially with corresponding emotion/action
      for (let i = 0; i < audioDataList.length && i < textSegments.length; i++) {
        // Check if TTS was stopped during processing
        if (isCancelledRef.current) {
          break;
        }
        
        // Set emotion and action for the current segment before playing
        const emotionValue = emotionSegments[i];
        setEmotion(isValidEmotion(emotionValue) ? emotionValue : "neutral");
        const actionValue = actionSegments[i];
        const validAction = isValidAction(actionValue) ? actionValue : "remain still";
        setAction(validAction);

        // Set timeout to return to "remain still" after specific durations for certain actions
        if (validAction === "jump up and down") {
          const timeout = setTimeout(() => {
            setAction("remain still");
          }, 600); // 0.6 seconds for jump up and down
          actionTimeouts.current.push(timeout);
        } else if (validAction === "sway left and right") {
          const timeout = setTimeout(() => {
            setAction("remain still");
          }, 400); // 0.4 seconds for sway left and right
          actionTimeouts.current.push(timeout);
        }

        // Create a data URL from the base64 audio data
        const audioUrl = `data:audio/mp3;base64,${audioDataList[i]}`;
        
        // Play the audio data using HTML5 Audio
        // This will await until the audio finishes or is stopped
        await playAudioFile(audioUrl);
        
        // Check again after playing audio to see if we should stop
        if (isCancelledRef.current) {
          break;
        }
      }

      // Only set to idle if we finished naturally (not stopped by user)
      if (!isCancelledRef.current) {
        setTTSState("idle");
      }
    } catch (error) {
      console.error("startTTS error:", error);
      setTTSState("idle");
    } finally {
      isCancelledRef.current = false; // Reset cancellation status
    }
  };

  // Helper function to play an audio file
  const playAudioFile = async (url: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      // Using HTML5 Audio to play the audio data
      const audio = new Audio(url);
      
      // Store reference to current audio element so we can stop it if needed
      currentAudioRef.current = audio;
      
      // Set up event listeners for playback completion
      audio.onended = () => {
        // Clean up reference when audio finishes naturally
        if (currentAudioRef.current === audio) {
          currentAudioRef.current = null;
        }
        resolve();
      };
      
      audio.onerror = (error) => {
        // Clean up reference on error
        if (currentAudioRef.current === audio) {
          currentAudioRef.current = null;
        }
        console.error("Error playing audio file:", error);
        reject(error);
      };
      
      // Start playing
      audio.play().catch(error => {
        // Clean up reference on play error
        if (currentAudioRef.current === audio) {
          currentAudioRef.current = null;
        }
        console.error("Error starting audio playback:", error);
        reject(error);
      });
    });
  };

  const stopTTS = async () => {
    try {
      // Mark as cancelled so the startTTS loop will stop
      isCancelledRef.current = true;
      
      // Stop any currently playing audio
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null; // Clean up reference
      }
      
      // Reset the TTS state
      setTTSState("idle");
      // Clear all pending action timeouts
      clearAllTimeouts();
      // Reset action to remain still when stopping
      setAction("remain still");
      return { status: "success", message: "TTS stopped", state: "idle" };
    } catch (error) {
      console.warn("stopTTS error:", error);
      setTTSState("idle");
      return { status: "success", message: "TTS stopped", state: "idle" };
    }
  };

  const getTTSStatus = async () => {
    try {
      // Return the current state since the deprecated API is removed
      return { state: ttsState };
    } catch (error) {
      console.error("getTTSStatus error:", error);
    }
  };

  // Cleanup function to clear all timeouts when unmounting
  useEffect(() => {
    return () => {
      clearAllTimeouts();
    };
  }, []);

  return {
    ttsState,
    startTTS,
    stopTTS,
    getTTSStatus,
  };
}
