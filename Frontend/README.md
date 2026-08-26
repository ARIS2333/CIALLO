# CIALLO Frontend

## 🏗️ Architecture

```
Frontend/
├── public/
│   ├── manifest.json          # Chrome Extension (Manifest V3) config
│   ├── background.js          # Background service worker
│   └── ...                    # Icons, character artwork, and other static assets
├── src/
│   ├── content/
│   │   └── youtubeMonitor.ts  # Content script injected into YouTube pages; detects video ID/playback time
│   ├── components/
│   │   ├── CanvasContainer.tsx    # Character display and interaction
│   │   ├── ChatTabs.tsx           # Tab navigation
│   │   └── tabs/                  # UI for each tab (Alice Chat / Tutor Chat / Overview / Dev)
│   ├── config/                # character.config.ts / app.config.ts / prompts.ts, etc.
│   ├── hooks/                 # useChat.ts (chat logic), useTTS.ts, etc.
│   ├── store/                 # Zustand state management (useChatStore / useYouTubeStore / ...)
│   ├── services/              # API calls to each backend service (see "Backend API Configuration" below)
│   ├── options/                # Standalone React app for the extension's options page
│   └── types/                  # TypeScript type definitions
└── dist/                      # npm run build output; this is what you load into Chrome
```

The side panel, content script, background service worker, and options page are the four independent entry points of a Manifest V3 extension, provided by `index.html`, `src/content/youtubeMonitor.ts`, `public/background.js`, and `options.html` respectively.

## 🔧 Environment Setup & Configuration

### Prerequisites

- Node.js 18+
- Backend services running — see [`../Backend/README.md`](../Backend/README.md). The extension depends on four local services: `8000` (LLM), `8001` (TTS), `8002` (DB), `8003` (YouTube transcripts); without them, chat/TTS/video-processing will fail with network errors.

### Install dependencies

```bash
cd Frontend
npm install
```

### Development mode

```bash
npm run dev
```

`http://localhost:5173` is a plain web page — extension-only APIs like `chrome.runtime` and `sidePanel` aren't available here, so anything depending on the background/content scripts (YouTube detection, the side panel itself) won't work. Use the "Dev" tab to manually type in a video ID and exercise the chat/transcript flow in this mode.

### Build + load into Chrome (full functionality)

```bash
npm run build      # output goes to dist/
```

Then open Chrome at `chrome://extensions` → enable "Developer mode" → "Load unpacked" → select the `dist` folder. After any code change, re-run `npm run build` and click the refresh icon on the extension's card in `chrome://extensions` for it to take effect.

Other scripts: `npm run lint`, `npm run preview`.

### Backend API Configuration

Each service's base URL is hardcoded as a constant in its corresponding `src/services/*.ts(x)` file (no `.env`/build-time config):

| Service | File | Base URL |
|---|---|---|
| LLM | `src/services/api_llm.tsx` | `http://127.0.0.1:8000` |
| Database | `src/services/api_mongoDB.tsx`, `api_db.ts`, `api_transcript.tsx` | `http://127.0.0.1:8002/db/api/v1` |
| TTS | `src/services/api_tts.tsx` | `http://127.0.0.1:8001` |
| YouTube transcripts | `src/services/api_youtube.tsx` | `http://127.0.0.1:8003` |

To point the extension at a different backend (e.g. a deployed one instead of localhost), update the `API_BASE_URL` constant in each of those files, and add the new origin to `host_permissions` in `public/manifest.json`.

### Character Configuration

The character's initial position, scale, and animations are configured in `src/config/character.config.ts`.
