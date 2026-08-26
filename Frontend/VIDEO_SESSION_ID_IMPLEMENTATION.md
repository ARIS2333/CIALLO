# Video Session ID Implementation

## Overview
This document summarizes the changes made to implement video-based session IDs for chat history management. The chat history is now segmented by video ID, ensuring users cannot access conversation history from different videos.

## Changes Made

### 1. YouTube Store (`src/store/useYoutubeStoreDev.ts`)
- Added `videoId` state to store the current YouTube video ID
- Added `setVideoId` action to update the video ID
- Updated initial state and reset function to include video ID management

### 2. Dev Component (`src/components/tabs/Dev.tsx`)
- Updated to use videoId from the store instead of local state
- Modified input field to update the store's videoId when user types
- Removed local videoId state since it's now managed in the store

### 3. Chat Hook (`src/hooks/useChat.ts`)
- Added dependency on YouTube store to access videoId
- Implemented dynamic ChatHistoryManager that changes based on videoId
- Updated all message objects to use videoId as the sessionId
- Modified the loadHistory effect to reload when videoId changes
- Added null checks for the chatHistoryManager since it can change

### 4. Tab Navigation (`src/components/TabNavigation.tsx`)
- Added videoId to the requirements for enabling the Alice chat tab
- The chat tab is now enabled only when there's a valid videoId, parsed transcript, and segmentation result

## Benefits
- Chat history is now properly segmented by video ID
- Users cannot access conversation history from different videos
- Maintains separate conversation contexts for different YouTube videos
- Improves user experience by keeping related conversations together

## Technical Details
- Changes made to ensure session-based chat history using videoId as the unique identifier
- ChatHistoryManager is dynamically recreated when videoId changes
- All database operations now use the videoId as the session identifier
- UI elements properly reflect the new video-based session requirements