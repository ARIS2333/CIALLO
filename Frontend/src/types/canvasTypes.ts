// Canvas component types

import { MotionValue } from 'framer-motion';

export interface CanvasContainerProps {
  maxWidth: number;
  maxHeight: number;
}

export interface CharacterComponentProps {
  x: MotionValue<number>;
  y: MotionValue<number>;
  scale: number;
  resetKey: number;
  editingMode: boolean;
}

export interface EditingControlsProps {
  editingMode: boolean;
  setEditingMode: (mode: boolean) => void;
  resetCharacter: () => void;
}

export interface ZoomControlsProps {
  editingMode: boolean;
  characterScale: number;
  handleScaleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export interface ContainerSize {
  width: number;
  height: number;
}

export interface CharacterConfig {
  initial: {
    scale: number;
    x: number;
    y: number;
    maxScale: number;
    minScale: number;
  };
}

export interface AppConfig {
  backgroundImage: {
    path: string;
  };
}