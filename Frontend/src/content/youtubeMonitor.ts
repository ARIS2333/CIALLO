// Content script to monitor YouTube video playback on the page
// This script runs in the context of YouTube pages and can access the video player directly

// Check if we're on a YouTube page and the player exists
function checkAndMonitorYouTubePlayer() {
  // Only run on YouTube pages
  if (window.location.hostname.includes('youtube.com') || window.location.hostname.includes('youtu.be')) {
    // Wait for the YouTube player to be available using MutationObserver for dynamic content
    const observer = new MutationObserver(() => {
      const videoElement = findVideoElement();
      if (videoElement) {
        observer.disconnect(); // Stop observing once we find the video
        monitorVideoPlayback(videoElement);
      }
    });
    
    // Start observing for changes to the document
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    
    // Also check immediately and periodically
    checkForVideoElement(observer);
  }
}

// Helper function to find the video element in YouTube's page structure
function findVideoElement(): HTMLVideoElement | null {
  // Try multiple selectors since YouTube's structure can vary
  const selectors = [
    'video.html5-main-video',  // Main video player
    'video',                   // General video tag
    '#movie_player video',     // Legacy movie player
    '.html5-video-container video' // Video container
  ];
  
  for (const selector of selectors) {
    const element = document.querySelector(selector) as HTMLVideoElement;
    if (element && element.currentTime !== undefined) {
      return element;
    }
  }
  
  return null;
}

// Check for video element with retries
function checkForVideoElement(observer: MutationObserver) {
  let attempts = 0;
  const maxAttempts = 20; // Try for up to 10 seconds (20 * 500ms)
  
  const checkInterval = setInterval(() => {
    const videoElement = findVideoElement();
    if (videoElement) {
      clearInterval(checkInterval);
      observer.disconnect();
      monitorVideoPlayback(videoElement);
    } else {
      attempts++;
      if (attempts >= maxAttempts) {
        clearInterval(checkInterval);
      }
    }
  }, 500);
}

// Monitor video playback and send updates
function monitorVideoPlayback(videoElement: HTMLVideoElement) {
  console.log('YouTube monitor: Found video element, starting to monitor'); // Debug log
  
  // Send initial position when the script starts
  updateAndSendTime(videoElement);
  
  // Update position when time changes
  videoElement.addEventListener('timeupdate', () => {
    updateAndSendTime(videoElement);
  });
  
  // Also send updates periodically to ensure updates
  const intervalId = setInterval(() => {
    if (!videoElement.paused) {
      updateAndSendTime(videoElement);
    } else {
      // Still send updates occasionally even when paused to maintain the latest time
      updateAndSendTime(videoElement);
    }
  }, 1000); // Update every second

  // Listen for video element changes (e.g., if the video element gets replaced)
  const elementObserver = new MutationObserver(() => {
    const newVideoElement = findVideoElement();
    if (newVideoElement && newVideoElement !== videoElement) {
      console.log('YouTube monitor: Video element changed, updating monitor'); // Debug log
      // Remove old listeners if needed and set up new monitoring
      clearInterval(intervalId); // Stop the old interval
      monitorVideoPlayback(newVideoElement); // Monitor the new element
    }
  });
  
  elementObserver.observe(document.body, {
    childList: true,
    subtree: true
  });
}

// Update and send the current time
function updateAndSendTime(videoElement: HTMLVideoElement) {
  const currentTime = Math.floor(videoElement.currentTime);
  console.log('YouTube monitor: Current time:', currentTime); // Debug log
  sendCurrentTime(currentTime);
}

// Send the current video time to the extension
function sendCurrentTime(currentTime: number) {
  // Send a message to the extension with the current time
  if ((window as any).chrome && (window as any).chrome.runtime) {
    (window as any).chrome.runtime.sendMessage({
      action: 'youtubeTimeUpdate',
      timestamp: currentTime, // Convert to integer seconds
      videoId: getVideoIdFromUrl(window.location.href)
    }).catch((error: any) => {
      console.log('YouTube monitor: Failed to send message to extension:', error); // Debug log
    });
  }
}

// Extract video ID from current URL
function getVideoIdFromUrl(url: string): string | null {
  if (!url) return null;

  // Handle various YouTube URL formats
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
    /youtube\.com\/embed\/([^"&?/ ]+)/,
    /youtube\.com\/v\/([^"&?/ ]+)/,
    /youtube\.com\/watch\?.*v=([^&\n?#]+)/,
    /youtube\.be\/([^&\n?#]+)/
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

// Start monitoring when the page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', checkAndMonitorYouTubePlayer);
} else {
  // If already loaded, run immediately
  checkAndMonitorYouTubePlayer();
}

// Also run again when the page becomes visible (after tab switches)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    setTimeout(() => {
      // Re-check for video element when tab becomes visible
      const videoElement = findVideoElement();
      if (videoElement) {
        monitorVideoPlayback(videoElement);
      } else {
        // Try to find it again with the observer approach
        checkAndMonitorYouTubePlayer();
      }
    }, 1000);
  }
});