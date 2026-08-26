import React from 'react';
import type { EditingControlsProps } from '../../types/canvasTypes';

const EditingControls: React.FC<EditingControlsProps> = ({
  editingMode,
  setEditingMode,
  resetCharacter
}) => {
  return (
    <div
      className="editing-controls absolute top-3 right-3 z-30 flex items-center gap-2"
    >
      <label
        className="flex items-center gap-2 bg-white/80 backdrop-blur-sm px-3 py-2 rounded-full shadow-md text-sm font-medium"
      >
        <input
          type="checkbox"
          checked={editingMode}
          onChange={(e) => setEditingMode(e.target.checked)}
          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
        />
        Edit Mode
      </label>
      {editingMode && (
        <button
          onClick={resetCharacter}
          className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white border-0 py-2 px-3 rounded-full text-sm font-medium shadow-md hover:shadow-lg transition-all"
        >
          Reset
        </button>
      )}
    </div>
  );
};

export default EditingControls;