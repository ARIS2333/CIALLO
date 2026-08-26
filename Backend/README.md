# CIALLO Backend

## 🏗️ Architecture

```
Backend/
├── service_config.json      # Port/launch-command config for each service; sever.py reads this
├── sever.py                 # Orchestrator script - starts/stops all services with one command
├── .env                     # Local environment variables (create yourself, not committed to git)
├── venv/                    # Python virtual environment (create yourself, not committed to git)
├── collections/             # TinyDB data files, auto-created by tinydb_service on first write
├── llm_service/
│   └── main.py               # LLM service (port 8000) - agentscope + DashScope, streaming/non-streaming chat
│                              #   API: POST /chat_stream, POST /chat_unstream
├── tts_service/
│   ├── main.py                # TTS service (port 8001) - text-to-speech, concurrent multi-sentence synthesis
│   │                          #   API: POST /synthesize
│   └── main_old.py            # Old WebSocket streaming implementation, unused, kept for reference
├── tinydb_service/
│   └── main.py               # DB service (port 8002) - TinyDB-backed chat/transcript/summary storage
│                              #   API: /db/api/v1/{postMessage,getMessages,saveTranscript,
│                              #        getTranscript,saveSummary,getSummary,getAllVideoIds,delete*}
├── youtube_service/
│   └── main.py               # YouTube service (port 8003) - fetches real video transcripts
│                              #   API: GET /transcript?videoId=<id>&languages=<optional, comma-separated>
└── test/                     # Test files
```

All services are orchestrated together via `sever.py` + `service_config.json`. You can also start any single service on its own for debugging with `uvicorn <module>.main:app --reload --port <port>`.

> ⚠️ The `url`/`complete_url` fields inside the `llm_service`/`tts_service` entries in `service_config.json` (e.g. `/chat`, `/speak`, `/complete`) are legacy fields that don't correspond to any route that actually exists in the code. Treat the API list above as the source of truth.

## 🔧 Environment Setup & Configuration

### 1. Create a virtual environment

Create a venv inside `Backend/`, isolated from your system Python and other projects:

```bash
cd Backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure `.env`

Create a `.env` file in `Backend/` (already excluded via `.gitignore`, so it won't be committed):

```
DASHSCOPE_API_KEY=your_dashscope_api_key
DASHSCOPE_WORKSPACE_ID=your_dashscope_workspace_id
QWEN_MODEL=qwen3.7-max
```

- `DASHSCOPE_API_KEY`: your Alibaba Cloud DashScope / Bailian API key (shared by `llm_service` and `tts_service`).
- `DASHSCOPE_WORKSPACE_ID`: your DashScope workspace ID. `llm_service` uses it to build the workspace-specific gateway URL: `https://{DASHSCOPE_WORKSPACE_ID}.cn-beijing.maas.aliyuncs.com/compatible-mode/v1`.
- `QWEN_MODEL`: the model `llm_service` actually calls (e.g. `qwen3.7-max`, `qwen-flash`).

### 4. Start all services

```bash
python sever.py
```

This automatically clears any processes squatting on the required ports, then starts every service defined in `service_config.json`. `Ctrl+C` shuts everything down gracefully. Once running, you can verify each service via its interactive docs at `http://127.0.0.1:{8000,8001,8002,8003}/docs`.
