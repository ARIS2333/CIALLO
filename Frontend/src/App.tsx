import React, { useState, useEffect } from 'react';
import CanvasContainer from './components/CanvasContainer';
import ChatTabs from './components/ChatTabs';

const App: React.FC = () => {
  // For Chrome extension sidebar, we'll focus on the canvas container
  // The resizing is handled by the browser sidebar, so we just need to make
  // our content responsive to the available space
  const [dimensions, setDimensions] = useState({ 
    width: window.innerWidth, 
    height: window.innerHeight 
  });

  useEffect(() => {
    const handleResize = () => {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };

    window.addEventListener('resize', handleResize);
    
    // Clean up the event listener
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="extension-sidebar">
      <div className="app-content" style={{
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 60px)', // Account for header height
        padding: '10px'
      }}>
        <div className="canvas-container-wrapper" style={{
          flex: '0 0 auto', // Don't grow or shrink, just take required space
          marginBottom: '10px',
          maxHeight: `${dimensions.height * 0.4}px`, // Limit canvas to maximum 40% of available space
          overflow: 'hidden'
        }}>
          <CanvasContainer 
            maxWidth={dimensions.width - 40} 
            maxHeight={dimensions.height * 0.4} 
          />
        </div>
        
        <div style={{ 
          flex: 1, // Take remaining space for chat
          minHeight: 0 // Allow content to be scrollable
        }}>
          <ChatTabs />
        </div>
      </div>
    </div>
  );
};

export default App;