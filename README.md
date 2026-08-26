# CIALLO: Chrome-based Interactive Agent for LLM-powered Learning Online

<div align="center">
  <p>A full-stack application featuring a Chrome extension that provides an interactive desktop pet companion to enhance online learning experiences, featuring AI-powered chat, text-to-speech, and video session management.</p>

  [![React](https://img.shields.io/badge/React-v19-blue)](https://reactjs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-v5-blue)](https://www.typescriptlang.org/)
  [![Python](https://img.shields.io/badge/Python-3.11-blue)](https://python.org/)
  [![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-orange)](https://developer.chrome.com/docs/extensions/)
</div>

---

## 🎥 Demo

[![Watch the demo](https://img.youtube.com/vi/ge4P8xVxEg4/maxresdefault.jpg)](https://www.youtube.com/watch?v=ge4P8xVxEg4&list=PLv49Q2iWxK1C84kHVkCdvci2hhtHORQpU)

▶️ [Watch the demo on YouTube](https://www.youtube.com/watch?v=ge4P8xVxEg4&list=PLv49Q2iWxK1C84kHVkCdvci2hhtHORQpU)

## 🚀 Overview

CIALLO is a full-stack application that combines a Chrome extension frontend with a comprehensive backend service to create a companion-based learning environment for online lectures and educational content. The system features an interactive anime character companion that stays visible alongside your browser, providing AI-powered assistance for studying and learning. The system is designed to simulate a classroom experience by offering personalized study companions and academic tutoring directly within your browser.

The frontend Chrome extension integrates seamlessly with YouTube, automatically pulling the video's real transcript and turning it into AI-generated chapters, then keeping a separate, focused chat session for each video. The backend services provide AI processing (via an [agentscope](https://github.com/agentscope-ai/agentscope)-based LLM layer that can swap providers without touching the app), speech synthesis, and data storage.

## ✨ Features

### 🧸 Interactive Desktop Pet
- **Persistent Sidebar**: Chrome sidebar that stays visible while browsing
- **Customizable Character**: Drag, zoom, and position your anime character companion
- **Animated Emotions**: Character reacts with emotions and animations during conversations
- **Responsive Design**: Automatically adapts to sidebar dimensions on different pages

### 💬 AI-Powered Chat System
- **Multi-Tab Interface**: Separate tabs for casual chat, academic tutoring, and video overview
- **Video-Based Sessions**: Chat history segmented by video, so each lecture keeps its own context
- **Streaming Responses**: Real-time message streaming from the LLM
- **Stop Generation**: Ability to interrupt ongoing AI responses
- **Markdown Support**: Rich text formatting in chat bubbles

### 🎬 Automatic YouTube Chaptering
- **Real Transcript Fetching**: Pulls the actual captions for the video you're watching
- **LLM-Generated Chapters**: Segments the transcript into titled chapters with summaries
- **Cached per Video**: Processed transcripts/summaries are stored so re-visiting a video is instant

### 🎤 Text-to-Speech
- **Multi-Sentence Synthesis**: Concurrent synthesis for natural, low-latency playback
- **Character Sync**: Emotions and actions synchronized with speech output

### 💡 Provider-Agnostic LLM Layer
- **agentscope-Backed**: All LLM calls go through a single abstraction, so swapping model providers (DashScope/Qwen today, others tomorrow) doesn't require touching the app logic
- **Streaming & Non-Streaming**: Supports both real-time chat streaming and one-shot completions

## 🏗️ Project Structure

```
Ciallo/
├── Frontend/     # Chrome extension (React + TypeScript + Vite) — see Frontend/README.md
└── Backend/      # FastAPI services: LLM, TTS, DB, YouTube transcripts — see Backend/README.md
```

Setup and run instructions for each half of the stack live in their own README:
- [`Frontend/README.md`](Frontend/README.md)
- [`Backend/README.md`](Backend/README.md)

## 🤝 Contributing

We welcome contributions to improve CIALLO! Here's how you can help:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Commit your changes (`git commit -m 'Add amazing feature'`)
5. Push to the branch (`git push origin feature/amazing-feature`)
6. Open a Pull Request

## 🐛 Issues and Support

If you encounter any issues or have questions, please file an issue in the repository with:
- Detailed description of the problem
- Steps to reproduce
- Expected vs actual behavior
- Environment information (OS, browser version, etc.)

---

<div align="center">
  <p>Made with ❤️ for better online learning experiences</p>
  <p><em>CIALLO: Enhancing your digital learning journey</em></p>
</div>
