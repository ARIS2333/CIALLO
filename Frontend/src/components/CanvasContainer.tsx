import React, { useState, useEffect, useRef } from 'react';
import { useMotionValue } from 'framer-motion';
import AppConfig from '../config/app.config';
import CharacterConfig from '../config/character.config';
import { CharacterComponent, EditingControls, ZoomControls } from './canvas';
import type { CanvasContainerProps as CanvasContainerType } from '../types/canvasTypes';

const CanvasContainer: React.FC<CanvasContainerType> = ({ maxWidth, maxHeight }) => {
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [editingMode, setEditingMode] = useState(false); // Toggle for editing mode
  const [characterScale, setCharacterScale] = useState(CharacterConfig.initial.scale);
  const [resetKey, setResetKey] = useState(0); // Key to force remount on reset
  
  const x = useMotionValue(CharacterConfig.initial.x);
  const y = useMotionValue(CharacterConfig.initial.y);
  
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // When the background image loads, get its natural dimensions to calculate aspect ratio
    const img = new Image();
    img.src = AppConfig.backgroundImage.path;
    
    img.onload = () => {
      const naturalWidth = img.naturalWidth;
      const naturalHeight = img.naturalHeight;
      const imageAspectRatio = naturalWidth / naturalHeight;
      
      // Calculate container size based on the image's natural aspect ratio
      let width = maxWidth;
      let height = width / imageAspectRatio;

      // If height exceeds max height, calculate based on height instead
      if (height > maxHeight) {
        height = maxHeight;
        width = height * imageAspectRatio;
      }

      setContainerSize({ width, height });
    };
  }, [maxWidth, maxHeight]);

  // Reset character to initial position and scale
  const resetCharacter = () => {
    // Stop any ongoing animations on the motion values
    x.stop();
    y.stop();
    
    // Reset motion values to initial state
    x.set(CharacterConfig.initial.x);
    y.set(CharacterConfig.initial.y);
    setCharacterScale(CharacterConfig.initial.scale);
    
    // Force a remount of the character component to clear any drag state
    setResetKey(prev => prev + 1);
  };

  // Handle character scale change from slider
  const handleScaleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newScale = parseFloat(e.target.value);
    setCharacterScale(newScale);
  };

  return (
    <div 
      ref={containerRef}
      className="canvas-container rounded-2xl shadow-xl bg-gradient-to-br from-slate-100 to-slate-200 overflow-hidden relative flex justify-center items-center border border-slate-200/50"
      style={{
        width: `${containerSize.width}px`,
        height: `${containerSize.height}px`,
      }}
    >
      {containerSize.width > 0 && containerSize.height > 0 ? (
        <img 
          src={AppConfig.backgroundImage.path} 
          alt="Desktop Pet Background" 
          style={{
            maxWidth: '100%',
            maxHeight: '100%',
            objectFit: 'contain', // This maintains the original aspect ratio
            display: 'block'
          }}
        />
      ) : (
        <div>Loading...</div>
      )}
      
      {/* Anime character positioned in the center */}
      {containerSize.width > 0 && containerSize.height > 0 ? (
        <CharacterComponent 
          x={x}
          y={y}
          scale={characterScale}
          resetKey={resetKey}
          editingMode={editingMode}
        />
      ) : null}
        
      {/* Editing controls positioned absolutely */}
      <EditingControls
        editingMode={editingMode}
        setEditingMode={setEditingMode}
        resetCharacter={resetCharacter}
      />
      
      {/* Zoom slider when in editing mode */}
      <ZoomControls
        editingMode={editingMode}
        characterScale={characterScale}
        handleScaleChange={handleScaleChange}
      />
    </div>
  );
};

export default CanvasContainer;