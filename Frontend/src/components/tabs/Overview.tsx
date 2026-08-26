import React, { useEffect, useState } from 'react';
import { useYouTubeStore, type Chapter } from '../../store/useYouTubeStore';
import { getTranscript, getSummary, saveTranscript, saveSummary } from '../../services/api_transcript';
import { getYouTubeTranscript_api } from '../../services/api_youtube';
import { getLLMResponse } from '../../services/api_llm';
import { youtubeSegPrompt } from '../../config/prompts';
import type { ChatRequest } from '../../types/chat';
import { extractJsonFromLLMResponse } from '../../utils/llmJsonExtractor';

const Overview: React.FC = () => {
  const {
    currentVideoId,
    currentTimestamp,
    processedVideoId,
    setCurrentVideoId,
    setCurrentTimestamp,
    setProcessedVideoId,
    parsedTranscript,
    segmentationResult,
    isLoading,
    error,
    isFetchingTranscript,
    isProcessingSummary,
    setParsedTranscript,
    setSegmentationResult,
    setIsLoading,
    setError,
    setIsFetchingTranscript,
    setIsProcessingSummary
  } = useYouTubeStore();

  // State for showing the popup
  const [showPopup, setShowPopup] = useState(false);
  // State to track whether we're still checking the database for existing processed data
  const [isCheckingDatabase, setIsCheckingDatabase] = useState(false);
  // State to track videos the user has declined to process
  const [declinedVideos, setDeclinedVideos] = useState<Set<string>>(new Set());
  // State to track when to start processing (to ensure popup closes first)
  const [videoToProcess, setVideoToProcess] = useState<string | null>(null);
  // State to track videos the user has explicitly selected to process (to prevent repeated popups)
  const [userSelectedVideos, setUserSelectedVideos] = useState<Set<string>>(new Set());
  
  // Determine if current video has been processed based on global store state
  const isVideoProcessed = processedVideoId === currentVideoId && processedVideoId !== '';

  // Function to check database for existing video data
  const checkDatabaseForVideo = async (videoId: string) => {
    try {
      // Indicate that we're checking the database
      setIsCheckingDatabase(true);
      
      // Check if transcript and summary already exist in database
      const transcriptData = await getTranscript(videoId);
      const summaryData = await getSummary(videoId);
      
      if (transcriptData && summaryData) {
        // Both transcript and summary exist in database, load them directly
        setParsedTranscript(transcriptData.transcript);
        setSegmentationResult(summaryData.summary);
        setProcessedVideoId(videoId);
        setIsCheckingDatabase(false);
        return true; // Indicate that data was loaded from database
      }
      setIsCheckingDatabase(false);
      return false; // No existing data in database
    } catch (error) {
      console.error('Error checking database for video data:', error);
      // If there's an error checking the database, continue with normal flow
      setIsCheckingDatabase(false);
      return false;
    }
  };

  useEffect(() => {
    // Function to get current YouTube data from background script
    const getCurrentYouTubeData = async () => {
      try {
        // Ask background script for current YouTube data
        const response = await chrome.runtime.sendMessage({
          action: 'getCurrentYouTubeData'
        });

        if (response && response.videoId) {
          // Check if video ID has changed before checking database
          if (response.videoId !== currentVideoId) {
            // Check database for existing video data first
            const hasExistingData = await checkDatabaseForVideo(response.videoId);

            if (hasExistingData) {
              // If data exists in database, the video is processed and don't show popup
              // The processedVideoId is already set in checkDatabaseForVideo
            } else {
              // Check if this is a new video (different from currently displayed processed video)
              if (response.videoId !== processedVideoId && !declinedVideosRef.current.has(response.videoId) && !userSelectedVideosRef.current.has(response.videoId) && response.videoId !== videoToProcess) {
                // Show popup if we haven't processed this video yet and user hasn't declined
                setShowPopup(true);
              } else if (response.videoId === processedVideoId) {
                // Video is already processed, no need to set state
              }
            }
          }
          
          setCurrentVideoId(response.videoId);
          setCurrentTimestamp(response.timestamp);
        } else {
          setCurrentVideoId(null);
          setCurrentTimestamp(null);
        }
      } catch (error) {
        console.error('Error getting YouTube data from background:', error);
        setCurrentVideoId(null);
        setCurrentTimestamp(null);
      }
    };

    // Initial data fetch
    getCurrentYouTubeData();

    // Listen for updates from content script via background
    const messageListener = (request: any, _sender: chrome.runtime.MessageSender, _sendResponse: (response?: any) => void) => {
      if (request.action === 'youtubeDataUpdate' && request.videoId) {
        // Check if video ID has changed before checking database
        if (request.videoId !== currentVideoId) {
          // Check database for existing video data first
          checkDatabaseForVideo(request.videoId).then((hasExistingData) => {
            if (hasExistingData) {
              // If data exists in database, the video is processed and don't show popup
              // The processedVideoId is already set in checkDatabaseForVideo
            } else {
              // Check if this is a new video (different from currently displayed processed video)
              if (request.videoId !== processedVideoId && !declinedVideosRef.current.has(request.videoId) && !userSelectedVideosRef.current.has(request.videoId) && request.videoId !== videoToProcess) {
                // Show popup if we haven't processed this video yet and user hasn't declined
                setShowPopup(true);
              } else if (request.videoId === processedVideoId) {
                // Video is already processed, no need to set state
              }
            }

            setCurrentVideoId(request.videoId);
            setCurrentTimestamp(request.timestamp);
          }).catch(error => {
            console.error('Error checking database in message listener:', error);

            // If there's an error checking the database, continue with normal flow
            if (request.videoId !== processedVideoId && !declinedVideosRef.current.has(request.videoId) && !userSelectedVideosRef.current.has(request.videoId) && request.videoId !== videoToProcess) {
              setShowPopup(true);
            } else if (request.videoId === processedVideoId) {
              // Video is already processed, no need to set state
            }

            setCurrentVideoId(request.videoId);
            setCurrentTimestamp(request.timestamp);
          });
        } else {
          // Video ID hasn't changed, just update timestamp
          setCurrentVideoId(request.videoId);
          setCurrentTimestamp(request.timestamp);
        }
      }
    };

    chrome.runtime.onMessage.addListener(messageListener);

    // Refresh periodically to ensure we have current data, but only check database if video ID changed
    let lastVideoId: string | null = null;
    const interval = setInterval(async () => {
      try {
        // Ask background script for current YouTube data
        const response = await chrome.runtime.sendMessage({
          action: 'getCurrentYouTubeData'
        });

        if (response && response.videoId) {
          // Only check database if video ID has changed
          if (response.videoId !== lastVideoId) {
            lastVideoId = response.videoId;

            // Check database for existing video data first
            const hasExistingData = await checkDatabaseForVideo(response.videoId);

            if (hasExistingData) {
              // If data exists in database, the video is processed and don't show popup
              // The processedVideoId is already set in checkDatabaseForVideo
            } else {
              // Check if this is a new video (different from currently displayed processed video)
              if (response.videoId !== processedVideoId && !declinedVideosRef.current.has(response.videoId) && !userSelectedVideosRef.current.has(response.videoId) && response.videoId !== videoToProcess) {
                // Show popup if we haven't processed this video yet and user hasn't declined
                setShowPopup(true);
              } else if (response.videoId === processedVideoId) {
                // Video is already processed, no need to set state
              }
            }
          }

          setCurrentVideoId(response.videoId);
          setCurrentTimestamp(response.timestamp);
        } else {
          setCurrentVideoId(null);
          setCurrentTimestamp(null);
        }
      } catch (error) {
        console.error('Error getting YouTube data from background:', error);
        setCurrentVideoId(null);
        setCurrentTimestamp(null);
      }
    }, 2000); // Every 2 seconds

    return () => {
      chrome.runtime.onMessage.removeListener(messageListener);
      clearInterval(interval);
    };
  }, [processedVideoId, setCurrentVideoId, setCurrentTimestamp, declinedVideos, userSelectedVideos, videoToProcess, currentVideoId]);

  // Handler for fetching YouTube transcript
  const handleFetchTranscript = async (videoId: string) => {
    if (!videoId) {
      setError('No video ID provided');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Start fetching transcript
      setIsFetchingTranscript(true);

      // Fetch the real transcript from the backend youtube_service
      const transcriptResponse = await getYouTubeTranscript_api(videoId);

      // Combine the transcript into a single string
      const combinedTranscript = transcriptResponse.transcript
        .map(item => `${formatTime(item.start)}: ${item.text}`)
        .join('\n');

      // Set the parsed transcript
      setParsedTranscript(combinedTranscript);

      // Save transcript to database
      await saveTranscript({
        videoId: videoId,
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
        videoId: videoId,
        summary: parsedResult
      });

      // Mark this video as processed
      setProcessedVideoId(videoId);
      setShowPopup(false); // Close the popup after processing starts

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

  // Handler for popup when user chooses "Yes"
  const handleProcessVideo = () => {
    if (currentVideoId) {
      // Remove from declined set in case user changed their mind
      setDeclinedVideos(prev => {
        const newSet = new Set(prev);
        newSet.delete(currentVideoId);
        return newSet;
      });
      // Add to user selected videos to prevent future popups for this video
      setUserSelectedVideos(prev => new Set(prev).add(currentVideoId));
      // Store the video ID to process and close popup immediately
      setVideoToProcess(currentVideoId);
      setShowPopup(false); // Close popup immediately for better UX
    }
  };

  // Handler for popup when user chooses "No"
  const handleSkipProcessing = () => {
    if (currentVideoId) {
      setDeclinedVideos(prev => new Set(prev).add(currentVideoId));
    }
    setShowPopup(false);
  };

  // Handler for manual process button
  const handleManualProcess = () => {
    if (currentVideoId) {
      // Remove from declined set since user wants to process it now
      setDeclinedVideos(prev => {
        const newSet = new Set(prev);
        newSet.delete(currentVideoId);
        return newSet;
      });
      // Add to user selected videos to prevent future popups for this video
      setUserSelectedVideos(prev => new Set(prev).add(currentVideoId));
      // Store the video ID to process
      setVideoToProcess(currentVideoId);
    }
  };

  // Helper function to convert time string (HH:MM:SS) to seconds
  const timeToSeconds = (timeStr: string): number => {
    const [hours, minutes, seconds] = timeStr.split(':').map(Number);
    return hours * 3600 + minutes * 60 + seconds;
  };

  // Helper function to format seconds to HH:MM:SS
  const formatTime = (seconds: number): string => {
    const date = new Date(0);
    date.setSeconds(seconds);
    return date.toISOString().substring(11, 19);
  };

  // Helper function to determine which chapter is currently playing based on timestamp
  const getCurrentChapterIndex = (): number => {
    if (!segmentationResult?.chapters || currentTimestamp === null) {
      return -1;
    }

    for (let i = 0; i < segmentationResult.chapters.length; i++) {
      const chapter = segmentationResult.chapters[i];
      const start = timeToSeconds(chapter.start);
      const end = timeToSeconds(chapter.end);

      if (currentTimestamp >= start && currentTimestamp < end) {
        return i;
      }
    }

    // Check if timestamp matches the exact end of the last chapter
    if (segmentationResult.chapters.length > 0) {
      const lastChapter = segmentationResult.chapters[segmentationResult.chapters.length - 1];
      if (currentTimestamp === timeToSeconds(lastChapter.end)) {
        return segmentationResult.chapters.length - 1;
      }
    }

    return -1;
  };

  // Effect to handle transcript processing when videoToProcess is set
  useEffect(() => {
    if (videoToProcess) {
      handleFetchTranscript(videoToProcess);
      setVideoToProcess(null); // Reset after processing starts
    }
  }, [videoToProcess, handleFetchTranscript]);

  const openOptionsPage = () => {
    // Check if we're in a Chrome extension context
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      // In extension context, open options page
      chrome.runtime.openOptionsPage();
    } else {
      // In development, open in new window
      window.open('/options.html', '_blank');
    }
  };

  // Use ref to access current declinedVideos in callbacks without re-running effects
  const declinedVideosRef = React.useRef(declinedVideos);
  declinedVideosRef.current = declinedVideos;
  const userSelectedVideosRef = React.useRef(userSelectedVideos);
  userSelectedVideosRef.current = userSelectedVideos;

  return (
    <div className="overview-section flex flex-col h-full w-full p-5 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100 relative overflow-auto">
      {/* Popup for asking to process video */}
      {showPopup && (
        <div 
          className="popup-overlay fixed top-0 left-0 right-0 bottom-0 bg-black/50 flex items-center justify-center z-50"
        >
          <div className="popup-content bg-white p-6 rounded-2xl max-w-sm w-[90%] shadow-2xl">
            <h3 className="text-xl font-bold text-slate-800 mb-3">Process Current Video?</h3>
            <p className="text-slate-600 mb-6">
              Would you like to process the current video to generate a transcript and summary?
            </p>
            <div className="flex justify-between">
              <button
                onClick={handleSkipProcessing}
                className="py-2 px-4 bg-slate-100 text-slate-700 border-0 rounded-lg cursor-pointer text-sm font-medium hover:bg-slate-200 transition-colors"
              >
                No
              </button>
              <button
                onClick={handleProcessVideo}
                className="py-2 px-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white border-0 rounded-lg cursor-pointer text-sm font-medium hover:from-blue-600 hover:to-indigo-700 transition-all"
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mb-6">
        <h4 className="text-lg font-semibold text-slate-700 mb-3">Current Video</h4>
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-4">
            {/* Video Info */}
            {currentVideoId ? (
              <div className="flex items-center gap-4 flex-1 min-w-0">
                {/* Video Icon */}
                <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-red-500 to-pink-600 rounded-xl flex items-center justify-center shadow-md">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M10 8.64L15.27 12 10 15.36V8.64M8 5v14l11-7L8 5z"/>
                  </svg>
                </div>
                
                {/* Video ID and Time */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-slate-500">VIDEO ID</span>
                    <div className="flex-1 h-px bg-slate-200"></div>
                  </div>
                  <p className="font-mono text-sm font-semibold text-slate-800 truncate">{currentVideoId}</p>
                  {currentTimestamp !== null && (
                    <div className="flex items-center gap-2 mt-2">
                      <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="font-mono text-sm font-medium text-blue-600">{formatTime(currentTimestamp)}</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="flex-shrink-0 w-10 h-10 bg-slate-200 rounded-xl flex items-center justify-center">
                  <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-slate-500">NO VIDEO</span>
                    <div className="flex-1 h-px bg-slate-200"></div>
                  </div>
                  <p className="text-sm font-medium text-slate-600">No YouTube video detected</p>
                </div>
              </div>
            )}

            {/* Settings Button */}
            <button
              onClick={openOptionsPage}
              className="flex-shrink-0 w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center justify-center transition-all duration-200 hover:shadow-md group cursor-pointer"
              title="Open Settings"
            >
              <svg className="w-5 h-5 text-slate-600 group-hover:text-slate-800 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Video info section for process button */}
      <div className="video-info-section w-full mb-4">
        {currentVideoId && (
          <div>
            {/* Process button for unprocessed videos */}
            {!isCheckingDatabase && !isVideoProcessed && currentVideoId && (
              <div className="text-center">
                <button
                  onClick={handleManualProcess}
                  disabled={isLoading}
                  className={`py-3 px-6 rounded-xl border-0 text-white font-medium transition-all ${
                    isLoading 
                      ? 'bg-slate-400 cursor-not-allowed' 
                      : 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 shadow-md hover:shadow-lg'
                  }`}
                >
                  {isLoading ? 'Processing...' : 'Process Video'}
                </button>
              </div>
            )}
            {/* Show loading text while checking database */}
            {isCheckingDatabase && currentVideoId && (
              <p className="text-center text-slate-500 italic">Checking database for existing processed video...</p>
            )}
          </div>
        )}
      </div>

      {/* Progress indicators - only show when processing */}
      {(isFetchingTranscript || isProcessingSummary) && (
        <div className="progress-indicators mb-5 w-full flex-shrink-0">
          <h4 className="text-lg font-semibold text-slate-800 mb-3">Processing Progress</h4>
          <div className="space-y-3">
            {/* Transcript fetching progress */}
            <div className="flex items-center gap-3 p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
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
            <div className="flex items-center gap-3 p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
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
        </div>
      )}

      {/* Chapters Section - only show when available and processed video matches current video */}
      {segmentationResult && processedVideoId === currentVideoId && (
        <div className="chapters-section w-full mt-5 flex flex-col">
          <h4 className="text-lg font-semibold text-slate-700 mb-3">Chapters</h4>
          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
            {segmentationResult.chapters.map((chapter, index) => {
              const isCurrentChapter = index === getCurrentChapterIndex();
              return (
                <details key={index} className={`group ${index !== 0 ? 'border-t border-slate-100' : ''}`}>
                  <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 transition-colors list-none">
                    <div className="flex items-center gap-4 flex-1">
                      <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center shadow-md ${
                        isCurrentChapter 
                          ? 'bg-gradient-to-br from-red-500 to-pink-600' 
                          : 'bg-gradient-to-br from-blue-500 to-indigo-600'
                      }`}>
                        <span className="text-white font-bold text-sm">{index + 1}</span>
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-slate-800">{chapter.title}</h4>
                        <span className="font-mono text-xs text-slate-500">{chapter.start} - {chapter.end}</span>
                      </div>
                    </div>
                    <svg className="w-5 h-5 text-slate-400 group-open:rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </summary>
                  <div className="px-4 pb-4 pl-[4.5rem]">
                    <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg">
                      {chapter.summary}
                    </p>
                  </div>
                </details>
              );
            })}
          </div>
        </div>
      )}

      {/* Error display */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl mt-3 w-full flex-shrink-0 shadow-sm">
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}
    </div>
  );
};

export default Overview;