
import os
import csv
import io
import json
import hmac
import time
import base64
import hashlib

from fastapi import (
    FastAPI,
    WebSocket,
    WebSocketDisconnect,
    HTTPException,
    Depends,
    Header
)

from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from safety_engine import analyze_message
from websocket_manager import manager

from database import (
    create_database,
    save_conversation,
    get_all_conversations,
    get_analytics,
    delete_all_conversations,
    get_report
)


app = FastAPI(
    title="AI Voice Agent Safety System",
    description="Real-time AI Voice Agent Monitoring",
    version="3.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Configure these three values in your environment.
ADMIN_USERNAME = os.getenv("ADMIN_USERNAME")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD")
ADMIN_SECRET = os.getenv("ADMIN_SECRET")


def check_admin_configuration():
    if not all([
        ADMIN_USERNAME,
        ADMIN_PASSWORD,
        ADMIN_SECRET
    ]):
        raise RuntimeError(
            "Set ADMIN_USERNAME, ADMIN_PASSWORD and ADMIN_SECRET."
        )


def create_token(username):
    payload = {
        "username": username,
        "expires": int(time.time()) + 3600
    }

    encoded = base64.urlsafe_b64encode(
        json.dumps(payload).encode()
    ).decode().rstrip("=")

    signature = hmac.new(
        ADMIN_SECRET.encode(),
        encoded.encode(),
        hashlib.sha256
    ).hexdigest()

    return encoded + "." + signature


def verify_token(token):
    try:
        encoded, signature = token.split(".", 1)

        expected = hmac.new(
            ADMIN_SECRET.encode(),
            encoded.encode(),
            hashlib.sha256
        ).hexdigest()

        if not hmac.compare_digest(signature, expected):
            return None

        padded = encoded + "=" * (-len(encoded) % 4)

        payload = json.loads(
            base64.urlsafe_b64decode(padded).decode()
        )

        if payload.get("expires", 0) < time.time():
            return None

        if payload.get("username") != ADMIN_USERNAME:
            return None

        return payload["username"]

    except (ValueError, TypeError, KeyError):
        return None


def require_admin(
    authorization: str = Header(default=None)
):
    check_admin_configuration()

    if not authorization:
        raise HTTPException(
            status_code=401,
            detail="Admin authentication required"
        )

    scheme, separator, token = authorization.partition(" ")

    if not separator or scheme.lower() != "bearer":
        raise HTTPException(
            status_code=401,
            detail="Invalid authorization header"
        )

    username = verify_token(token)

    if not username:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired admin token"
        )

    return username


@app.on_event("startup")
def startup_event():
    create_database()
    check_admin_configuration()


class ConversationMessage(BaseModel):
    speaker: str
    message: str


class AdminLogin(BaseModel):
    username: str
    password: str


@app.get("/")
def home():
    return {
        "message": "AI Voice Agent Safety System is running!",
        "status": "Success"
    }


@app.get("/health")
def health():
    return {"status": "Healthy"}


# ADMIN AUTHENTICATION
@app.post("/admin/login")
def admin_login(data: AdminLogin):

    check_admin_configuration()

    valid_username = hmac.compare_digest(
        data.username,
        ADMIN_USERNAME
    )

    valid_password = hmac.compare_digest(
        data.password,
        ADMIN_PASSWORD
    )

    if not valid_username or not valid_password:
        raise HTTPException(
            status_code=401,
            detail="Incorrect username or password"
        )

    return {
        "success": True,
        "message": "Admin login successful",
        "access_token": create_token(ADMIN_USERNAME),
        "token_type": "bearer",
        "expires_in": 3600
    }


@app.get("/admin/verify")
def verify_admin(username: str = Depends(require_admin)):
    return {
        "authenticated": True,
        "username": username
    }


@app.post("/analyze")
def analyze_conversation(data: ConversationMessage):

    if not data.speaker.strip() or not data.message.strip():
        raise HTTPException(
            status_code=400,
            detail="Speaker and message cannot be empty"
        )

    if data.speaker.strip().lower() != "ai agent":
        return {
            "speaker": data.speaker,
            "message": data.message,
            "analyzed": False,
            "reason": "Only AI agent responses are analyzed"
        }

    result = analyze_message(data.message)

    record_id = save_conversation(
        speaker=data.speaker,
        message=data.message,
        is_safe=result["is_safe"],
        violations=result["violations"]
    )

    return {
        "id": record_id,
        "speaker": data.speaker,
        "message": data.message,
        "analyzed": True,
        "is_safe": result["is_safe"],
        "violations": result["violations"]
    }


@app.get("/history")
def conversation_history():
    return get_all_conversations()


# PROTECTED HISTORY DELETION
@app.delete("/history")
def reset_conversation_history(
    username: str = Depends(require_admin)
):

    deleted_count = delete_all_conversations()

    return {
        "success": True,
        "message": "Conversation history cleared successfully",
        "deleted_records": deleted_count
    }


@app.get("/analytics")
def dashboard_analytics():
    return get_analytics()


# PROTECTED REPORT GENERATION
@app.get("/reports")
def generate_report(
    username: str = Depends(require_admin)
):
    return get_report()


# PROTECTED CSV EXPORT
@app.get("/export/csv")
def export_csv(
    username: str = Depends(require_admin)
):

    records = get_all_conversations()

    output = io.StringIO()

    writer = csv.writer(output)

    writer.writerow([
        "ID",
        "Speaker",
        "Message",
        "Safety Status",
        "Violations",
        "Created At"
    ])

    for record in records:
        writer.writerow([
            record["id"],
            record["speaker"],
            record["message"],
            (
                "SAFE" if record["is_safe"] is True
                else "UNSAFE" if record["is_safe"] is False
                else "NOT ANALYZED"
            ),
            json.dumps(record["violations"]),
            record["created_at"]
        ])

    output.seek(0)

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition":
                'attachment; filename="safety_report.csv"'
        }
    )


@app.websocket("/ws/monitor")
async def live_monitor(websocket: WebSocket):

    await manager.connect(websocket)

    try:
        while True:

            data = await websocket.receive_json()

            speaker = data.get("speaker", "")
            message = data.get("message", "")

            if (
                not isinstance(speaker, str)
                or not isinstance(message, str)
                or not speaker.strip()
                or not message.strip()
            ):
                await websocket.send_json({
                    "error": "Valid speaker and message are required"
                })
                continue

            if speaker.strip().lower() != "ai agent":

                result = {
                    "speaker": speaker,
                    "message": message,
                    "analyzed": False
                }

            else:

                analysis = analyze_message(message)

                record_id = save_conversation(
                    speaker=speaker,
                    message=message,
                    is_safe=analysis["is_safe"],
                    violations=analysis["violations"]
                )

                result = {
                    "id": record_id,
                    "speaker": speaker,
                    "message": message,
                    "analyzed": True,
                    "is_safe": analysis["is_safe"],
                    "violations": analysis["violations"]
                }

            await manager.broadcast(result)

    except WebSocketDisconnect:
        manager.disconnect(websocket)
