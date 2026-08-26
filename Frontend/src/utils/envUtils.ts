/**
 * Utility functions for environment detection
 */

/**
 * Checks if the application is running in a Chrome Extension environment
 * @returns true if running in extension environment, false otherwise
 */
export const isExtensionEnv = (): boolean => {
  // Check if chrome object exists and has the runtime API
  return typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id !== undefined;
};