import React from 'react';
import CharacterConfig from '../../config/character.config';
import type { ZoomControlsProps } from '../../types/canvasTypes';

const ZoomControls: React.FC<ZoomControlsProps> = ({
  editingMode,
  characterScale,
  handleScaleChange
}) => {
  return (
    editingMode && (
      <div
        className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 bg-white/80 backdrop-blur-sm p-3 rounded-full shadow-md flex items-center gap-3"
      >
        <span className="text-xs font-medium text-gray-700">Zoom:</span>
        <input
          type="range"
          min={CharacterConfig.initial.minScale}
          max={CharacterConfig.initial.maxScale}
          step="0.01"
          value={characterScale}
          onChange={handleScaleChange}
          className="w-24 accent-blue-500"
        />
        <span className="text-xs font-semibold min-w-[40px] text-gray-700">
          {Math.round(characterScale * 100)}%
        </span>
      </div>
    )
  );
};

export default ZoomControls;