/**
 * Error handling utilities for the application
 * Provides centralized error handling and logging capabilities
 */

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

/**
 * Creates a standardized application error
 * @param message - Error message
 * @param statusCode - HTTP status code if applicable
 * @param isOperational - Whether this is an operational error (vs. programming bug)
 * @returns Standardized error object
 */
export const createError = (message: string, statusCode?: number, isOperational: boolean = true): AppError => {
  const error = new Error(message) as AppError;
  error.statusCode = statusCode;
  error.isOperational = isOperational;
  return error;
};

/**
 * Checks if an error is an operational error (vs. programming bug)
 * @param error - Error object to check
 * @returns True if error is operational, false otherwise
 */
export const isOperationalError = (error: unknown): boolean => {
  if (error && typeof error === 'object' && 'isOperational' in error) {
    return (error as AppError).isOperational === true;
  }
  return false;
};

/**
 * Logs an error with appropriate level based on severity
 * @param error - Error to log
 * @param context - Context where error occurred
 */
export const logError = (error: unknown, context: string = 'General'): void => {
  if (error instanceof Error) {
    console.error(`[${context}] Error: ${error.message}`);
    if (error.stack) {
      console.error(`[${context}] Stack trace:`, error.stack);
    }
  } else {
    console.error(`[${context}] Unknown error:`, error);
  }
};

/**
 * Safely executes a function with error handling
 * @param fn - Function to execute
 * @param fallback - Fallback value to return if error occurs
 * @param context - Context for error logging
 * @returns Promise with result or fallback value
 */
export const safeExecute = async <T>(
  fn: () => Promise<T>, 
  fallback: T, 
  context: string = 'safeExecute'
): Promise<T> => {
  try {
    return await fn();
  } catch (error) {
    logError(error, context);
    return fallback;
  }
};

/**
 * Type guard to check if an object is an error
 * @param obj - Object to check
 * @returns True if object is an error, false otherwise
 */
export const isError = (obj: unknown): obj is Error => {
  return obj instanceof Error;
};