import os
import time
import dotenv
import pyaudio
from datetime import datetime
from typing import List, Optional
import threading

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
from contextlib import asynccontextmanager
from fastapi.middleware.cors import CORSMiddleware
import asyncio
import websockets
import json
from enum import Enum
import uuid

import dashscope
from dashscope.audio.tts_v2 import SpeechSynthesizer, AudioFormat, ResultCallback
from websocket import WebSocketConnectionClosedException

dotenv.load_dotenv()

dotenv.load_dotenv()
DASHSCOPE_API_KEY = os.getenv('DASHSCOPE_API_KEY')
WEBSOCKET_URL = "wss://dashscope.aliyuncs.com/api-ws/v1/inference"
model = "cosyvoice-v3-plus"
voice = "cosyvoice-v3-plus-vertin-9467823602eb4983bbf49f903f4a83d5"


app = FastAPI(title="TTS Control API")
# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500","http://127.0.0.1:5173", "http://localhost:5173"],  # 允许前端地址
    allow_credentials=True,
    allow_methods=["*"],  # 允许所有方法
    allow_headers=["*"],  # 允许所有头部
)

# Store active WebSocket connections
active_connections: List[WebSocket] = []

class SynthesisState(Enum):
    IDLE = "idle"
    RUNNING = "running"
    STOPPED = "stopped"


class TTSRequest(BaseModel):
    text_segments: List[str]
    model: Optional[str] = model
    voice: Optional[str] = voice


class TTSService:
    def __init__(self):
        self.state = SynthesisState.IDLE # 实用lock来确保state线程安全，避免多个线程同时改变state导致状态不一致
        self.synthesis_thread: Optional[threading.Thread] = None
        self._lock = threading.Lock()
        self._stop_event = threading.Event()
        self.websocket = None
        self.stream = None

    async def _synthesis_worker(self, text_segments: List[str], model: str, voice: str, client_websocket: WebSocket):
        """
        Worker function to run synthesis with direct WebSocket control
        
        This method establishes a WebSocket connection with DashScope TTS service,
        sends text segments for speech synthesis, and streams the resulting audio
        to the client via WebSocket.
        
        Args:
            text_segments (List[str]): A list of text segments to synthesize into speech
            model (str): The TTS model to use for synthesis
            voice (str): The voice identifier to use for synthesis
            client_websocket (WebSocket): The WebSocket connection to the client
            
        Returns:
            None: This function doesn't return anything, but streams synthesized audio
                  directly to the client WebSocket
        """
        try:
            # Connect to WebSocket
            headers = {
                "Authorization": f"bearer {DASHSCOPE_API_KEY}",
            }
            
            async with websockets.connect(WEBSOCKET_URL, additional_headers=headers) as websocket:
                self.websocket = websocket
                
                print(f"WebSocket 连接已建立")
                
                # Generate task ID
                task_id = str(uuid.uuid4())
                
                # Send run-task command
                run_task = {
                    "header": {
                        "action": "run-task",
                        "task_id": task_id,
                        "streaming": "duplex"
                    },
                    "payload": {
                        "task_group": "audio",
                        "task": "tts",
                        "function": "SpeechSynthesizer",
                        "model": model,
                        "parameters": {
                            "text_type": "PlainText",
                            "voice": voice,
                            "format": "pcm",
                            "sample_rate": 22050,
                            "volume": 50,
                            "rate": 1.0,
                            "pitch": 1.0
                        },
                        "input": {}
                    }
                }
                
                await websocket.send(json.dumps(run_task))
                print("已发送 run-task 指令")
                
                # Wait for task-started event
                task_started = False
                while not task_started and not self._stop_event.is_set():
                    try:
                        response = await asyncio.wait_for(websocket.recv(), timeout=0.1)
                        if isinstance(response, str):
                            event = json.loads(response)
                            if event.get("header", {}).get("event") == "task-started":
                                task_started = True
                                print("收到 task-started 事件")
                    except asyncio.TimeoutError:
                        continue
                
                if self._stop_event.is_set():
                    print("在任务启动前收到停止信号")
                    await websocket.close()
                    # Notify client that synthesis was stopped
                    try:
                        await client_websocket.send_text(json.dumps({"event": "synthesis_stopped"}))
                    except:
                        pass
                    return
                
                # Create task to receive audio data
                async def receive_audio():
                    try:
                        while not self._stop_event.is_set():
                            try:
                                response = await asyncio.wait_for(websocket.recv(), timeout=0.1)
                                
                                if isinstance(response, bytes):
                                    # Binary audio data - send to client
                                    if not self._stop_event.is_set():
                                        try:
                                            await client_websocket.send_bytes(response)
                                            print(f"发送音频数据到客户端: {len(response)} 字节")
                                        except Exception as e:
                                            print(f"发送音频数据到客户端时出错: {e}")
                                            break
                                elif isinstance(response, str):
                                    # JSON event
                                    event = json.loads(response)
                                    event_type = event.get("header", {}).get("event")
                                    
                                    if event_type == "task-finished":
                                        print("收到 task-finished 事件，合成完成")
                                        # Notify client that synthesis is finished
                                        try:
                                            await client_websocket.send_text(json.dumps({"event": "synthesis_finished"}))
                                        except:
                                            pass
                                        break
                                    elif event_type == "task-failed":
                                        error_msg = event.get("header", {}).get("error_message", "Unknown error")
                                        print(f"任务失败: {error_msg}")
                                        # Notify client about the error
                                        try:
                                            await client_websocket.send_text(json.dumps({"event": "synthesis_error", "message": error_msg}))
                                        except:
                                            pass
                                        break
                                    elif event_type == "result-generated":
                                        print("收到 result-generated 事件")
                                        
                            except asyncio.TimeoutError:
                                continue
                                
                    except Exception as e:
                        print(f"接收音频时出错: {e}")
                        # Notify client about the error
                        try:
                            await client_websocket.send_text(json.dumps({"event": "synthesis_error", "message": str(e)}))
                        except:
                            pass
                
                # Start receiving audio in background
                receive_task = asyncio.create_task(receive_audio())
                
                # Send text segments
                for i, text in enumerate(text_segments):
                    if self._stop_event.is_set():
                        print(f"在发送第 {i+1}/{len(text_segments)} 段时收到停止信号")
                        break
                    
                    continue_task = {
                        "header": {
                            "action": "continue-task",
                            "task_id": task_id,
                            "streaming": "duplex"
                        },
                        "payload": {
                            "input": {
                                "text": text
                            }
                        }
                    }
                    
                    await websocket.send(json.dumps(continue_task))
                    print(f"已发送文本段 {i+1}/{len(text_segments)}: {text}")
                    
                    # Small delay between segments, with stop check
                    for _ in range(10):
                        if self._stop_event.is_set():
                            break
                        await asyncio.sleep(0.01)
                    
                    if self._stop_event.is_set():
                        break
                
                # Send finish-task if not stopped
                if not self._stop_event.is_set():
                    finish_task = {
                        "header": {
                            "action": "finish-task",
                            "task_id": task_id,
                            "streaming": "duplex"
                        },
                        "payload": {
                            "input": {}
                        }
                    }
                    await websocket.send(json.dumps(finish_task))
                    print("已发送 finish-task 指令")
                    
                    # Wait for receive task to complete
                    await receive_task
                else:
                    print("跳过 finish-task，因为已停止")
                    receive_task.cancel()
                    # Notify client that synthesis was stopped
                    try:
                        await client_websocket.send_text(json.dumps({"event": "synthesis_stopped"}))
                    except:
                        pass
                    
        except Exception as e:
            print(f"合成错误: {e}")
            # Notify client about the error
            try:
                await client_websocket.send_text(json.dumps({"event": "synthesis_error", "message": str(e)}))
            except:
                pass
        finally:
            # Clean up
            if self.websocket:
                try:
                    await self.websocket.close()
                except:
                    pass
                self.websocket = None
                
            with self._lock:
                self.state = SynthesisState.IDLE
                print("合成工作线程已结束，资源已清理")

    def _run_async_synthesis(self, text_segments: List[str], model: str, voice: str, client_websocket: WebSocket):
        """
        在线程中运行异步合成工作器

        _synthesis_worker 是一个 async 协程。
        但 threading.Thread 要求传进去的是 普通函数，不能是协程。
        所以 _run_async_synthesis 的作用就是：
        👉 把 异步协程 _synthesis_worker 包装成 可以在线程里直接跑的同步函数。
        
        Args:
            text_segments (List[str]): 需要合成的文本片段列表
            model (str): 使用的合成模型名称
            voice (str): 使用的语音音色名称
            client_websocket (WebSocket): 客户端WebSocket连接
            
        Returns:
            None: 该函数不返回任何值，直接运行异步合成任务
        """
        asyncio.run(self._synthesis_worker(text_segments, model, voice, client_websocket))

    def start(self, text_segments: List[str], model: str, voice: str, client_websocket: WebSocket):
        """
        Start TTS synthesis
        
        为什么不直接在 start 里 asyncio.run(...)?
        因为：
        FastAPI 已经有自己的 event loop,不能在同一个线程再 asyncio.run()。
        就算强行 await _synthesis_worker,也会卡住整个 API 调用，无法异步响应 /tts/stop。
        所以必须拆成两层：
        线程解决和 FastAPI 主 loop 的隔离
        asyncio.run解决 async 协程执行
        
        """
        with self._lock:
            if self.state == SynthesisState.RUNNING:
                raise HTTPException(status_code=400, detail="Synthesis already running")

            self.state = SynthesisState.RUNNING
            self._stop_event.clear()

        # Start synthesis in a separate thread
        self.synthesis_thread = threading.Thread(
            target=self._run_async_synthesis,
            args=(text_segments, model, voice, client_websocket),
            daemon=True
        )
        self.synthesis_thread.start()

    def stop(self):
        """Stop TTS synthesis immediately"""
        with self._lock:
            if self.state != SynthesisState.RUNNING:
                raise HTTPException(status_code=400, detail="No synthesis running")

            print("发送停止信号...")
            self.state = SynthesisState.STOPPED
            self._stop_event.set()
            
        print("停止命令已执行")
        
        with self._lock:
            self.state = SynthesisState.IDLE
            print("TTS 服务状态已重置为 IDLE")

    def get_state(self) -> str:
        with self._lock:
            return self.state.value


# Global TTS service instance
tts_service = TTSService()


@app.websocket("/tts/stream")
async def tts_stream(websocket: WebSocket):
    """WebSocket endpoint for streaming TTS audio to client"""
    await websocket.accept()
    active_connections.append(websocket)
    try:
        # Receive the initial request with text segments
        data = await websocket.receive_text()
        request = json.loads(data)
        
        # Extract text segments and optional parameters
        text_segments = request.get("text_segments", [])
        model = request.get("model", "cosyvoice-v3-plus")
        voice = request.get("voice", "cosyvoice-v3-plus-vertin-9467823602eb4983bbf49f903f4a83d5")

        
        # Start TTS synthesis
        tts_service.start(
            text_segments=text_segments,
            model=model,
            voice=voice,
            client_websocket=websocket
        )
        
        # Keep connection alive
        while True:
            await websocket.receive_text()  # Keep the connection open
            
    except WebSocketDisconnect:
        if websocket in active_connections:
            active_connections.remove(websocket)
        print("客户端断开连接")
    except Exception as e:
        print(f"WebSocket 错误: {e}")
        if websocket in active_connections:
            active_connections.remove(websocket)


@app.post("/tts/stop")
async def stop_synthesis():
    """Stop the currently running TTS synthesis"""
    try:
        tts_service.stop()
        # Notify all active connections that synthesis has stopped
        for connection in active_connections[:]:  # Create a copy to avoid modification during iteration
            try:
                await connection.send_text(json.dumps({"event": "synthesis_stopped"}))
            except:
                # Remove broken connections
                if connection in active_connections:
                    active_connections.remove(connection)
        return {
            "status": "success",
            "message": "TTS synthesis stopped",
            "state": tts_service.get_state()
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/tts/status")
async def get_status():
    """Get current TTS synthesis status"""
    return {
        "state": tts_service.get_state()
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8001)