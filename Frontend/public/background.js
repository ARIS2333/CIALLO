// Service worker for Chrome extension with API proxy functionality

// Store the current YouTube video state
let currentYouTubeData = {
  videoId: null,
  timestamp: null
};

// Keep track of which tabs are YouTube tabs
const youtubeTabs = new Set();

// Listen for messages from the extension
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'apiCall') {
    // Create fetch options
    const fetchOptions = {
      method: request.method || 'GET',
      headers: request.headers || {},
    };

    // Add body if present
    if (request.body) {
      fetchOptions.body = typeof request.body === 'string' 
        ? request.body 
        : JSON.stringify(request.body);
      fetchOptions.headers['Content-Type'] = 'application/json';
    }

    // Make the API call
    fetch(request.url, fetchOptions)
      .then(response => response.json())
      .then(data => {
        sendResponse({ success: true, data: data });
      })
      .catch(error => {
        console.error('API call failed:', error);
        sendResponse({ success: false, error: error.message });
      });

    // Return true to indicate we will send a response asynchronously
    return true;
  }
  
  // Handle YouTube time updates from content script
  if (request.action === 'youtubeTimeUpdate') {
    currentYouTubeData = {
      videoId: request.videoId,
      timestamp: request.timestamp
    };
    
    // Mark this tab as a YouTube tab
    if (sender.tab && sender.tab.id) {
      youtubeTabs.add(sender.tab.id);
    }
    
    // Optionally broadcast this update to other parts of the extension
    chrome.runtime.sendMessage({
      action: 'youtubeDataUpdate',
      videoId: request.videoId,
      timestamp: request.timestamp
    }).catch(() => {
      // Ignore errors if no listeners
    });
    
    sendResponse({ success: true });
    return true;
  }
  
  // Handle requests for current YouTube data
  if (request.action === 'getCurrentYouTubeData') {
    sendResponse(currentYouTubeData);
    return true;
  }
});

// Open side panel when action is clicked
chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId });
});

// Listen for tab updates to detect YouTube videos
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url) {
    const isYouTubeUrl = changeInfo.url.includes('youtube.com') || changeInfo.url.includes('youtu.be');
    
    if (isYouTubeUrl) {
      // Mark this as a YouTube tab
      youtubeTabs.add(tabId);
    } else {
      // Not a YouTube URL, remove from YouTube tabs set
      if (youtubeTabs.has(tabId)) {
        youtubeTabs.delete(tabId);
        
        // If the active tab is no longer YouTube, clear the data
        chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
          if (tabs.length > 0 && tabs[0].id === tabId) {
            // This was the active tab and it's no longer YouTube
            currentYouTubeData = {
              videoId: null,
              timestamp: null
            };
            
            // Broadcast the reset to extension UI
            chrome.runtime.sendMessage({
              action: 'youtubeDataUpdate',
              videoId: null,
              timestamp: null
            }).catch(() => {
              // Ignore errors if no listeners
            });
          }
        });
      }
    }
    
    // Optionally, we can send a message to the content script or side panel
    // to notify about the URL change
    chrome.tabs.sendMessage(tabId, {
      action: 'urlChanged',
      url: changeInfo.url
    }).catch(() => {
      // Ignore errors if the tab doesn't have a content script
    });
  }
});

// Listen for tab activation to handle switching between tabs
chrome.tabs.onActivated.addListener((activeInfo) => {
  // Check if the newly activated tab is a YouTube tab
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    if (chrome.runtime.lastError) {
      // Tab was closed or otherwise unavailable
      return;
    }
    
    const isYouTubeTab = tab.url && (tab.url.includes('youtube.com') || tab.url.includes('youtu.be'));
    
    if (!isYouTubeTab) {
      // If newly activated tab is not YouTube, clear the data
      currentYouTubeData = {
        videoId: null,
        timestamp: null
      };
      
      // Broadcast the reset to extension UI
      chrome.runtime.sendMessage({
        action: 'youtubeDataUpdate',
        videoId: null,
        timestamp: null
      }).catch(() => {
        // Ignore errors if no listeners
      });
    }
  });
});

// Listen for tab removal to clean up the YouTube tabs set
chrome.tabs.onRemoved.addListener((tabId) => {
  if (youtubeTabs.has(tabId)) {
    youtubeTabs.delete(tabId);
    
    // If this was the currently active YouTube tab, clear the data
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
      if (tabs.length > 0 && tabs[0].id === tabId) {
        // The active YouTube tab was closed
        currentYouTubeData = {
          videoId: null,
          timestamp: null
        };
        
        // Broadcast the reset to extension UI
        chrome.runtime.sendMessage({
          action: 'youtubeDataUpdate',
          videoId: null,
          timestamp: null
        }).catch(() => {
          // Ignore errors if no listeners
        });
      }
    });
  }
});
