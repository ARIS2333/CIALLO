import threading
import time
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel
import base64
from dashscope.audio.tts_v2 import SpeechSynthesizer
import os
import dotenv
from typing import List, Dict, Any

dotenv.load_dotenv()

# Setup Dashscope API
import dashscope
dashscope.api_key = os.getenv('DASHSCOPE_API_KEY')

model = "cosyvoice-v3"
voice = "cosyvoice-v3-vertin-a76e8ffe7b2e412aa54d07545ec67ec7"

app = FastAPI(title="TTS Control API")
# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],  # 允许所有方法
    allow_headers=["*"],  # 允许所有头部
)

# Request body model for sentences
class TTSRequest(BaseModel):
    sentences: List[str]

@app.post("/synthesize")
async def synthesize_audio(request: TTSRequest):
    sentences = request.sentences
    if len(sentences) > 3:
        raise HTTPException(status_code=400, detail="Only up to 3 sentences allowed")
    
    audio_data_list = []
    threads = []
    
    # Shared list to store results with proper index
    results = [None] * len(sentences)
    
    # Synthesize function that stores result at the correct index
    def synthesize_to_list(text: str, index: int):
        start_time = time.time()
        print(f"Starting synthesis for sentence {index + 1}...")
        
        synthesizer = SpeechSynthesizer(model=model, voice=voice)
        audio = synthesizer.call(text)
        
        # Encode audio data as base64
        encoded_audio = base64.b64encode(audio).decode('utf-8')
        results[index] = encoded_audio
        
        end_time = time.time()
        print(f"Sentence {index + 1} synthesis completed, time taken: {end_time - start_time:.2f} seconds")

    # Process each sentence in a separate thread
    for idx, sentence in enumerate(sentences):
        t = threading.Thread(target=synthesize_to_list, args=(sentence, idx))
        threads.append(t)
        t.start()
    
    # Wait for all threads to complete
    for t in threads:
        t.join()
    
    # Return the list of base64 encoded audio data
    return {"audio_data": results}

