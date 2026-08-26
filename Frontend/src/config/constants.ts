/**
 * Application-wide constants
 */

// Default character configuration
export const DEFAULT_CHARACTER_CONFIG = {
  initial: {
    scale: 1.0,
    x: 0,
    y: 0,
    maxScale: 3.0,
    minScale: 0.5,
  }
};

// Background image configuration
export const BACKGROUND_IMAGE_CONFIG = {
  path: '/resource/backgrounds/default-background.jpg'
};

// Timeout configurations
export const TIMEOUT_CONFIG = {
  ACTION_TIMEOUT: 5000, // 5 seconds
  API_REQUEST_TIMEOUT: 30000, // 30 seconds
  DEFAULT_DEBOUNCE_TIME: 300, // 300ms
};

// Animation configurations
export const ANIMATION_CONFIG = {
  CHARACTER_MOVE_DURATION: 0.2,
  FADE_IN_DURATION: 0.3,
  BOUNCE_DURATION: 0.6,
  SWAY_DURATION: 0.4,
};

// API configurations
export const API_CONFIG = {
  BASE_URL: 'http://localhost:3000/api',
  REQUEST_TIMEOUT: 30000, // 30 seconds
};

// UI configurations
export const UI_CONFIG = {
  MAX_CANVAS_HEIGHT_RATIO: 0.4, // 40% of available space
  MIN_MESSAGE_REFRESH_INTERVAL: 100, // ms
};

export default {
  DEFAULT_CHARACTER_CONFIG,
  BACKGROUND_IMAGE_CONFIG,
  TIMEOUT_CONFIG,
  ANIMATION_CONFIG,
  API_CONFIG,
  UI_CONFIG
};