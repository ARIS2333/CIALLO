from fastapi import FastAPI, APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from tinydb import TinyDB, Query as TinyDBQuery
import os
from fastapi.middleware.cors import CORSMiddleware
import uuid
import traceback


# Configuration
DATABASE_FILE = "db.json"  # TinyDB database file
DATABASE_NAME = "ArisuProject"

# Initialize main app and router
app = FastAPI()
db_router = APIRouter(prefix="/db/api/v1")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500","http://127.0.0.1:5173", "http://localhost:5173"],  # 允许前端地址
    allow_credentials=True,
    allow_methods=["*"],  # 允许所有方法
    allow_headers=["*"],  # 允许所有头部
)


class ChatMessage(BaseModel):
    sessionId: str
    role: str
    content: str
    timestamp: Optional[datetime] = None


class ChatMessageInDB(ChatMessage):
    id: str


class TranscriptData(BaseModel):
    videoId: str
    transcript: str
    timestamp: Optional[datetime] = None


class SummaryData(BaseModel):
    videoId: str
    summary: Dict[str, Any]  # The segmentation result
    timestamp: Optional[datetime] = None


class TranscriptDataInDB(TranscriptData):
    id: str


class SummaryDataInDB(SummaryData):
    id: str


def get_collection_db(collection_name: str):
    """Get a TinyDB instance for a specific collection"""
    db_path = f"collections/{collection_name}.json"
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    return TinyDB(db_path)


@app.post("/db/api/v1/postMessage", response_model=ChatMessageInDB)
async def create_message(
    message: ChatMessage,
    collection: str = Query(default="chatmessages", description="Collection name to store the message")
):
    try:
        message_dict = message.model_dump()
        if message_dict.get("timestamp") is None:
            message_dict["timestamp"] = datetime.now(timezone.utc)

        # Convert datetime to ISO string format for TinyDB
        if isinstance(message_dict["timestamp"], datetime):
            message_dict["timestamp"] = message_dict["timestamp"].isoformat()

        # Generate a unique ID for the document
        doc_id = str(uuid.uuid4())
        message_dict["id"] = doc_id

        # Save to the specified collection
        db = get_collection_db(collection)
        db.insert(message_dict)
        
        # Create and return a ChatMessageInDB object with the string timestamp
        return ChatMessageInDB(**message_dict)
    except Exception as e:
        print(f"Error in create_message: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error creating message: {str(e)}")


@app.get("/db/api/v1/getMessages", response_model=List[ChatMessageInDB])
async def get_messages(
    sessionId: str,
    collection: str = Query(default="chatmessages", description="Collection name to retrieve messages from")
):
    try:
        # Query from the specified collection
        db = get_collection_db(collection)
        query = TinyDBQuery()
        
        # Find all documents with the given sessionId, sort by timestamp
        documents = db.search(query.sessionId == sessionId)
        # Sort by timestamp manually since TinyDB doesn't have built-in sorting
        documents.sort(key=lambda x: x.get('timestamp', ''))
        
        # Convert to the expected response format
        result = []
        for doc in documents:
            doc_copy = doc.copy()
            # Convert datetime string back to datetime object if needed
            if 'timestamp' in doc_copy and isinstance(doc_copy['timestamp'], str):
                try:
                    # Handle different datetime string formats
                    timestamp_str = doc_copy['timestamp'].replace('Z', '+00:00')
                    if timestamp_str.endswith('+00:00'):
                        doc_copy['timestamp'] = datetime.fromisoformat(timestamp_str)
                    else:
                        doc_copy['timestamp'] = datetime.fromisoformat(timestamp_str)
                except ValueError:
                    # Keep original format if parsing fails
                    pass
            
            # Create ChatMessageInDB object - make sure all required fields are included
            result.append(ChatMessageInDB(**doc_copy))
        
        return result
    except Exception as e:
        print(f"Error in get_messages: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error getting messages: {str(e)}")


@app.post("/db/api/v1/saveTranscript", response_model=TranscriptDataInDB)
async def save_transcript(
    transcript_data: TranscriptData,
    collection: str = Query(default="transcripts", description="Collection name to store the transcript")
):
    try:
        transcript_dict = transcript_data.model_dump()
        if transcript_dict.get("timestamp") is None:
            transcript_dict["timestamp"] = datetime.now(timezone.utc)

        # Convert datetime to ISO string format for TinyDB
        if isinstance(transcript_dict["timestamp"], datetime):
            transcript_dict["timestamp"] = transcript_dict["timestamp"].isoformat()

        # Generate a unique ID for the document
        doc_id = str(uuid.uuid4())
        transcript_dict["id"] = doc_id

        # Save to the specified collection
        db = get_collection_db(collection)
        db.insert(transcript_dict)
        
        # Create and return a TranscriptDataInDB object with the string timestamp
        return TranscriptDataInDB(**transcript_dict)
    except Exception as e:
        print(f"Error in save_transcript: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error saving transcript: {str(e)}")


@app.get("/db/api/v1/getTranscript", response_model=Optional[TranscriptDataInDB])
async def get_transcript(
    videoId: str,
    collection: str = Query(default="transcripts", description="Collection name to retrieve transcript from")
):
    try:
        # Query from the specified collection
        db = get_collection_db(collection)
        query = TinyDBQuery()
        
        # Find the document with the given videoId
        documents = db.search(query.videoId == videoId)
        
        if documents:
            doc = documents[0]  # Take the first match
            doc_copy = doc.copy()
            # Convert datetime string back to datetime object if needed
            if 'timestamp' in doc_copy and isinstance(doc_copy['timestamp'], str):
                try:
                    # Handle different datetime string formats
                    timestamp_str = doc_copy['timestamp'].replace('Z', '+00:00')
                    if timestamp_str.endswith('+00:00'):
                        doc_copy['timestamp'] = datetime.fromisoformat(timestamp_str)
                    else:
                        doc_copy['timestamp'] = datetime.fromisoformat(timestamp_str)
                except ValueError:
                    # Keep original format if parsing fails
                    pass
            
            # Create TranscriptDataInDB object - make sure all required fields are included
            return TranscriptDataInDB(**doc_copy)
        
        return None
    except Exception as e:
        print(f"Error in get_transcript: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error getting transcript: {str(e)}")


@app.post("/db/api/v1/saveSummary", response_model=SummaryDataInDB)
async def save_summary(
    summary_data: SummaryData,
    collection: str = Query(default="summaries", description="Collection name to store the summary")
):
    try:
        summary_dict = summary_data.model_dump()
        if summary_dict.get("timestamp") is None:
            summary_dict["timestamp"] = datetime.now(timezone.utc)

        # Convert datetime to ISO string format for TinyDB
        if isinstance(summary_dict["timestamp"], datetime):
            summary_dict["timestamp"] = summary_dict["timestamp"].isoformat()

        # Generate a unique ID for the document
        doc_id = str(uuid.uuid4())
        summary_dict["id"] = doc_id

        # Save to the specified collection
        db = get_collection_db(collection)
        db.insert(summary_dict)
        
        # Create and return a SummaryDataInDB object with the string timestamp
        return SummaryDataInDB(**summary_dict)
    except Exception as e:
        print(f"Error in save_summary: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error saving summary: {str(e)}")


@app.get("/db/api/v1/getSummary", response_model=Optional[SummaryDataInDB])
async def get_summary(
    videoId: str,
    collection: str = Query(default="summaries", description="Collection name to retrieve summary from")
):
    try:
        # Query from the specified collection
        db = get_collection_db(collection)
        query = TinyDBQuery()
        
        # Find the document with the given videoId
        documents = db.search(query.videoId == videoId)
        
        if documents:
            doc = documents[0]  # Take the first match
            doc_copy = doc.copy()
            # Convert datetime string back to datetime object if needed
            if 'timestamp' in doc_copy and isinstance(doc_copy['timestamp'], str):
                try:
                    # Handle different datetime string formats
                    timestamp_str = doc_copy['timestamp'].replace('Z', '+00:00')
                    if timestamp_str.endswith('+00:00'):
                        doc_copy['timestamp'] = datetime.fromisoformat(timestamp_str)
                    else:
                        doc_copy['timestamp'] = datetime.fromisoformat(timestamp_str)
                except ValueError:
                    # Keep original format if parsing fails
                    pass
            
            # Create SummaryDataInDB object - make sure all required fields are included
            return SummaryDataInDB(**doc_copy)
        
        return None
    except Exception as e:
        print(f"Error in get_summary: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error getting summary: {str(e)}")


# Additional endpoints for database management
@app.get("/db/api/v1/getAllVideoIds")
async def get_all_video_ids():
    """Get all unique video/session IDs from all collections"""
    try:
        all_video_ids = set()
        
        # Get all video IDs from chat messages
        chat_db = get_collection_db("chatmessages")
        chat_docs = chat_db.all()
        for doc in chat_docs:
            all_video_ids.add(doc.get("sessionId", ""))
        
        # Get all video IDs from transcripts
        transcript_db = get_collection_db("transcripts")
        transcript_docs = transcript_db.all()
        for doc in transcript_docs:
            all_video_ids.add(doc.get("videoId", ""))
        
        # Get all video IDs from summaries
        summary_db = get_collection_db("summaries")
        summary_docs = summary_db.all()
        for doc in summary_docs:
            all_video_ids.add(doc.get("videoId", ""))
        
        # Remove empty strings if any
        all_video_ids.discard("")
        
        return {"videoIds": list(all_video_ids)}
    except Exception as e:
        print(f"Error in get_all_video_ids: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error getting all video IDs: {str(e)}")


@app.delete("/db/api/v1/deleteMessagesBySessionId")
async def delete_messages_by_session_id(
    sessionId: str,
    collection: str = Query(default="chatmessages", description="Collection name to delete messages from")
):
    """Delete all messages for a specific session ID"""
    try:
        db = get_collection_db(collection)
        query = TinyDBQuery()
        
        # Remove all documents with the given sessionId
        removed = db.remove(query.sessionId == sessionId)
        
        return {"deleted_count": len(removed)}
    except Exception as e:
        print(f"Error in delete_messages_by_session_id: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error deleting messages: {str(e)}")


@app.delete("/db/api/v1/deleteMessageById")
async def delete_message_by_id(
    messageId: str,
    collection: str = Query(default="chatmessages", description="Collection name to delete message from")
):
    """Delete a specific message by its ID"""
    try:
        db = get_collection_db(collection)
        query = TinyDBQuery()
        
        # Remove document with the specific ID
        removed = db.remove(query.id == messageId)
        
        return {"deleted": bool(removed), "count": len(removed)}
    except Exception as e:
        print(f"Error in delete_message_by_id: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error deleting message: {str(e)}")


@app.delete("/db/api/v1/deleteTranscriptByVideoId")
async def delete_transcript_by_video_id(
    videoId: str,
    collection: str = Query(default="transcripts", description="Collection name to delete transcript from")
):
    """Delete transcript for a specific video ID"""
    try:
        db = get_collection_db(collection)
        query = TinyDBQuery()
        
        # Remove document with the specific video ID
        removed = db.remove(query.videoId == videoId)
        
        return {"deleted": bool(removed), "count": len(removed)}
    except Exception as e:
        print(f"Error in delete_transcript_by_video_id: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error deleting transcript: {str(e)}")


@app.delete("/db/api/v1/deleteSummaryByVideoId")
async def delete_summary_by_video_id(
    videoId: str,
    collection: str = Query(default="summaries", description="Collection name to delete summary from")
):
    """Delete summary for a specific video ID"""
    try:
        db = get_collection_db(collection)
        query = TinyDBQuery()
        
        # Remove document with the specific video ID
        removed = db.remove(query.videoId == videoId)
        
        return {"deleted": bool(removed), "count": len(removed)}
    except Exception as e:
        print(f"Error in delete_summary_by_video_id: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error deleting summary: {str(e)}")


@app.delete("/db/api/v1/deleteDataByVideoId")
async def delete_all_data_by_video_id(videoId: str):
    """Delete all data (chat messages, transcript, summary) for a specific video ID"""
    try:
        total_deleted = 0
        
        # Delete chat messages for this videoId (which is sessionId)
        chat_db = get_collection_db("chatmessages")
        chat_query = TinyDBQuery()
        removed_chat = chat_db.remove(chat_query.sessionId == videoId)
        total_deleted += len(removed_chat)
        
        # Delete transcript for this videoId
        transcript_db = get_collection_db("transcripts")
        transcript_query = TinyDBQuery()
        removed_transcript = transcript_db.remove(transcript_query.videoId == videoId)
        total_deleted += len(removed_transcript)
        
        # Delete summary for this videoId
        summary_db = get_collection_db("summaries")
        summary_query = TinyDBQuery()
        removed_summary = summary_db.remove(summary_query.videoId == videoId)
        total_deleted += len(removed_summary)
        
        return {"deleted_count": total_deleted, "videoId": videoId}
    except Exception as e:
        print(f"Error in delete_all_data_by_video_id: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error deleting all data: {str(e)}")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8002)