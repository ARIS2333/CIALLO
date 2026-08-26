// Dev.tsx
import React, { useState, useEffect } from 'react';
import { isExtensionEnv } from '../../utils/envUtils';
import { useAppearanceStore } from '../../store/useAppearanceStore';
import { useYouTubeStore, type Chapter } from '../../store/useYouTubeStore';
import { getTranscript, getSummary, saveTranscript, saveSummary } from '../../services/api_transcript';
import { getYouTubeTranscript_api } from '../../services/api_youtube';
import { getLLMResponse } from '../../services/api_llm';
import { youtubeSegPrompt } from '../../config/prompts';
import type { ChatRequest } from '../../types/chat';
import { extractJsonFromLLMResponse } from '../../utils/llmJsonExtractor';

const Dev: React.FC = () => {
  const emotion = useAppearanceStore((state) => state.emotion);
  const action = useAppearanceStore((state) => state.action);
  const setEmotion = useAppearanceStore((state) => state.setEmotion);
  const setAction = useAppearanceStore((state) => state.setAction);

  // YouTube transcript functionality
  const { 
    parsedTranscript, 
    segmentationResult, 
    isLoading, 
    error, 
    isFetchingTranscript,
    isProcessingSummary,
    processedVideoId,
    currentVideoId,
    currentTimestamp,
    setParsedTranscript, 
    setSegmentationResult, 
    setIsLoading, 
    setError,
    setIsFetchingTranscript,
    setIsProcessingSummary,
    setProcessedVideoId,
    setCurrentVideoId,
    setCurrentTimestamp
  } = useYouTubeStore();
  
  const [inputVideoId, setInputVideoId] = useState(processedVideoId || currentVideoId || '');
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [timerInterval, setTimerInterval] = useState<number | null>(null);

  // Timer functionality to simulate timestamp progression
  useEffect(() => {
    if (isTimerActive && inputVideoId) {
      const intervalId = window.setInterval(() => {
        setCurrentTimestamp(currentTimestamp !== null ? currentTimestamp + 1 : 1);
      }, 1000); // Update every second

      setTimerInterval(intervalId);

      return () => {
        if (timerInterval !== null) {
          window.clearInterval(timerInterval);
          setTimerInterval(null);
        }
      };
    } else if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      setTimerInterval(null);
    }
  }, [isTimerActive, inputVideoId, currentTimestamp, setCurrentTimestamp]);

  // Function to start the timer
  const startTimer = () => {
    if (inputVideoId.trim()) {
      setCurrentVideoId(inputVideoId);
      if (currentTimestamp === null) {
        setCurrentTimestamp(0);
      }
      setIsTimerActive(true);
    }
  };

  // Function to stop the timer
  const stopTimer = () => {
    setIsTimerActive(false);
    if (timerInterval) {
      clearInterval(timerInterval);
      setTimerInterval(null);
    }
  };

  // Function to reset the timer
  const resetTimer = () => {
    setIsTimerActive(false);
    setCurrentTimestamp(0);
    if (timerInterval) {
      clearInterval(timerInterval);
      setTimerInterval(null);
    }
  };

  // Function to handle video ID change and reset timestamp
  const handleVideoIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputVideoId(e.target.value);
    if (isTimerActive) {
      stopTimer();
    }
    setCurrentTimestamp(null);
  };

  const emotions: Array<"neutral" | "happy" | "laugh" | "curious" | "surprised" | "sigh" | "smile" | "sad" | "angry" | "shy"> = 
    ["neutral", "happy", "laugh", "curious", "surprised", "sigh", "smile", "sad", "angry", "shy"];
  const actions: Array<"remain still" | "jump up and down" | "sway left and right"> = 
    ["remain still", "jump up and down", "sway left and right"];

  // Function to check database for existing video data
  const checkDatabaseForVideo = async (videoId: string) => {
    try {
      // Check if transcript and summary already exist in database
      const transcriptData = await getTranscript(videoId);
      const summaryData = await getSummary(videoId);
      
      if (transcriptData && summaryData) {
        // Both transcript and summary exist in database, load them directly
        setParsedTranscript(transcriptData.transcript);
        setSegmentationResult(summaryData.summary);
        setProcessedVideoId(videoId);
        return true; // Indicate that data was loaded from database
      }
      return false; // No existing data in database
    } catch (error) {
      console.error('Error checking database for video data:', error);
      // If there's an error checking the database, continue with normal flow
      return false;
    }
  };

  // Handler for fetching YouTube transcript
  const handleFetchTranscript = async () => {
    if (!inputVideoId.trim()) {
      setError('Please enter a YouTube video ID');
      return;
    }

    try {
      // Check database for existing video data first
      const hasExistingData = await checkDatabaseForVideo(inputVideoId);
      
      if (hasExistingData) {
        // If data exists in database, no need to fetch again
        setError(null);
        return;
      }

      setIsLoading(true);
      setError(null);

      // Update the store with the entered video ID
      setCurrentVideoId(inputVideoId);

      // Start fetching transcript
      setIsFetchingTranscript(true);

      // Fetch the real transcript from the backend youtube_service
      const transcriptResponse = await getYouTubeTranscript_api(inputVideoId);

      // Combine the transcript into a single string
      const combinedTranscript = transcriptResponse.transcript
        .map(item => `${formatTime(item.start)}: ${item.text}`)
        .join('\n');

      // Set the parsed transcript
      setParsedTranscript(combinedTranscript);

      // Save transcript to database
      await saveTranscript({
        videoId: inputVideoId,
        transcript: combinedTranscript
      });

      // Finish fetching transcript and start processing summary
      setIsFetchingTranscript(false);
      setIsProcessingSummary(true);

      // Perform chapter segmentation using the LLM
      const segmentationRequest: ChatRequest = {
        content: [
          { role: 'system', content: youtubeSegPrompt },
          { role: 'user', content: combinedTranscript }
        ]
      };

      const segmentationResponse = await getLLMResponse(segmentationRequest);
      console.log('Raw LLM segmentation response:', segmentationResponse);

      const parsedResult = extractJsonFromLLMResponse<{ chapters: Chapter[] }>(segmentationResponse);
      setSegmentationResult(parsedResult);

      // Save summary to database
      await saveSummary({
        videoId: inputVideoId,
        summary: parsedResult
      });

      // Mark this video as processed
      setProcessedVideoId(inputVideoId);
    } catch (err) {
      console.error('Error fetching or processing transcript:', err);
      setError('Error fetching or processing transcript: ' + (err instanceof Error ? err.message : 'Unknown error'));
      // Make sure to reset processing states in case of error
      setIsFetchingTranscript(false);
      setIsProcessingSummary(false);
    } finally {
      // Always clean up the processing states and main loading state
      setIsProcessingSummary(false);
      setIsLoading(false);
    }
  };

  // Helper function to format seconds to HH:MM:SS
  const formatTime = (seconds: number): string => {
    const date = new Date(0);
    date.setSeconds(seconds);
    return date.toISOString().substring(11, 19);
  };
  console.log(parsedTranscript);
  console.log('---------------');
  if (segmentationResult) {
    console.log(segmentationResult?.chapters);
  }

  
  return (
    <div className="min-h-full overflow-y-auto p-6 bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header Section */}
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-800">Development Mode</h2>
          </div>
          <p className="text-slate-600 leading-relaxed">
            You are currently in development mode. Extension-specific features are disabled.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg">
            <span className="text-sm font-medium text-slate-700">Environment:</span>
            <span className="text-sm font-semibold text-indigo-600">
              {isExtensionEnv() ? 'Extension' : 'Web (Development)'}
            </span>
          </div>
        </div>

        {/* Character Controls Section */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            Character Controls
          </h3>
          
          {/* Emotions */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-base font-semibold text-slate-700">Emotions</h4>
              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                {emotions.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              {emotions.map((e) => (
                <button
                  key={e}
                  onClick={() => setEmotion(e)}
                  className={`px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 transform hover:scale-105 ${
                    emotion === e
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  {e.charAt(0).toUpperCase() + e.slice(1)}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-lg border border-blue-100">
              <span className="text-sm font-medium text-slate-600">Current:</span>
              <span className="text-sm font-bold text-blue-600">{emotion}</span>
            </div>
          </div>
          
          {/* Actions */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-base font-semibold text-slate-700">Actions</h4>
              <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                {actions.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              {actions.map((a) => (
                <button
                  key={a}
                  onClick={() => setAction(a)}
                  className={`px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 transform hover:scale-105 ${
                    action === a
                      ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-md'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-green-50 rounded-lg border border-green-100">
              <span className="text-sm font-medium text-slate-600">Current:</span>
              <span className="text-sm font-bold text-green-600">{action}</span>
            </div>
          </div>
        </div>

        {/* YouTube Transcript Section */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-pink-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z" />
              </svg>
            </div>
            YouTube Transcript Segmentation
          </h3>
          
          <div className="space-y-4">
            {/* Video ID and Timestamp Section */}
            <div className="flex flex-col gap-3">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={inputVideoId}
                  onChange={handleVideoIdChange}
                  placeholder="Enter YouTube video ID (e.g. dQw4w9WgXcQ)"
                  className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  onClick={handleFetchTranscript}
                  disabled={isLoading}
                  className="px-6 py-2 bg-gradient-to-r from-red-500 to-pink-600 text-white rounded-lg font-medium hover:from-red-600 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {isLoading ? 'Processing...' : 'Get Transcript'}
                </button>
              </div>
              
              {/* Timer Controls */}
              <div className="flex gap-2">
                <button
                  onClick={startTimer}
                  disabled={isTimerActive || !inputVideoId.trim()}
                  className={`px-4 py-2 rounded-lg font-medium ${
                    isTimerActive || !inputVideoId.trim()
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-green-500 text-white hover:bg-green-600'
                  }`}
                >
                  Start Timer
                </button>
                <button
                  onClick={stopTimer}
                  disabled={!isTimerActive}
                  className={`px-4 py-2 rounded-lg font-medium ${
                    !isTimerActive
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-yellow-500 text-white hover:bg-yellow-600'
                  }`}
                >
                  Stop Timer
                </button>
                <button
                  onClick={resetTimer}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600"
                >
                  Reset Timer
                </button>
              </div>
              
              {/* Video Information Display */}
              <div className="flex flex-wrap gap-4">
                {inputVideoId && (
                  <div className="flex-1 min-w-[200px] p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <p className="text-sm font-medium text-slate-700">Current Video ID:</p>
                    <p className="font-mono text-slate-900 break-all">{inputVideoId}</p>
                  </div>
                )}
                <div className="flex-1 min-w-[200px] p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-sm font-medium text-slate-700">Current Time:</p>
                  <p className="font-mono text-slate-900">
                    {currentTimestamp !== null ? formatTime(currentTimestamp) : '00:00:00'}
                  </p>
                </div>
              </div>
            </div>

            {/* Progress indicators */}
            <div className="space-y-3">
              {/* Transcript fetching progress */}
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center gap-2">
                  {isFetchingTranscript ? (
                    <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  ) : parsedTranscript ? (
                    <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  ) : (
                    <div className="w-5 h-5 border border-gray-300 rounded-full"></div>
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700">Fetching Transcript</p>
                  <p className="text-xs text-slate-500">Retrieving YouTube video transcript</p>
                </div>
              </div>

              {/* Summary processing progress */}
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center gap-2">
                  {isProcessingSummary ? (
                    <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  ) : segmentationResult && segmentationResult.chapters && segmentationResult.chapters.length > 0 ? (
                    <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  ) : (
                    <div className="w-5 h-5 border border-gray-300 rounded-full"></div>
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700">Processing Summary</p>
                  <p className="text-xs text-slate-500">Generating video segment summary</p>
                </div>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            {parsedTranscript && (
              <div className="mt-4">
                <h4 className="font-semibold text-slate-700 mb-2">Parsed Transcript:</h4>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 max-h-40 overflow-y-auto">
                  <pre className="text-sm text-slate-600 whitespace-pre-wrap">{parsedTranscript.substring(0, 500)}{parsedTranscript.length > 500 ? '...' : ''}</pre>
                </div>
              </div>
            )}

            {segmentationResult && segmentationResult.chapters && (
              <div className="mt-4">
                <h4 className="font-semibold text-slate-700 mb-2">Segmentation Result:</h4>
                <div className="space-y-3">
                  {segmentationResult.chapters.map((chapter, index) => (
                    <div key={index} className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex justify-between items-start">
                        <h5 className="font-bold text-slate-800">{chapter.title}</h5>
                        <span className="text-sm font-mono bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {chapter.start} - {chapter.end}
                        </span>
                      </div>
                      <p className="mt-2 text-slate-600">{chapter.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Development Notes Section */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl shadow-sm border border-blue-200 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Development Notes
          </h3>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3 text-slate-700">
              <svg className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm leading-relaxed">Chrome extension APIs are not available in this environment</span>
            </li>
            <li className="flex items-start gap-3 text-slate-700">
              <svg className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm leading-relaxed">Overview tab functionality is disabled to prevent errors</span>
            </li>
            <li className="flex items-start gap-3 text-slate-700">
              <svg className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm leading-relaxed">Switch to extension mode to access full functionality</span>
            </li>
            <li className="flex items-start gap-3 text-slate-700">
              <svg className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm leading-relaxed">Use this environment for UI development and testing</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Dev;