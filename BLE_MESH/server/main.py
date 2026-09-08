"""RESQ-MESH gateway.

Accepts the 24-byte SOS packets that phones upload once they regain internet,
decodes them, and keeps the most recent ones in memory for inspection.

    python -m pip install -r requirements.txt
    python -m uvicorn main:app --host 0.0.0.0 --port 8000

Open http://localhost:8000/docs for Swagger.
"""

from __future__ import annotations

import base64
import time
from collections import OrderedDict
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

PACKET_SIZE = 24
MAGIC = b"RM"
VERSION = 1
TYPE_SOS = 1

# Bounded so a long-running gateway cannot be pushed out of memory.
MAX_STORED = 1000

app = FastAPI(
    title="RESQ-MESH Gateway",
    version="1.0.0",
    description="Ingest point for SOS packets relayed off the BLE mesh.",
)

# The web frontend is served from a different origin during development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# message_id -> stored record, oldest first.
received: "OrderedDict[str, Dict[str, Any]]" = OrderedDict()


class SosIn(BaseModel):
    message_id: str = Field(..., min_length=1, max_length=128)
    packet_b64: str = Field(..., min_length=1, max_length=256)


def _i24(raw: bytes) -> int:
    """Big-endian signed 24-bit, matching ResqPacket.kt."""
    value = int.from_bytes(raw, "big")
    return value - 0x1000000 if value & 0x800000 else value


def decode_packet(packet: bytes) -> Dict[str, Any]:
    """Mirror of ResqPacket.decode. Raises HTTPException on anything malformed."""
    if len(packet) != PACKET_SIZE:
        raise HTTPException(400, f"packet must be exactly {PACKET_SIZE} bytes, got {len(packet)}")
    if packet[0:2] != MAGIC:
        raise HTTPException(400, "invalid magic, expected 'RM'")
    if packet[2] != VERSION:
        raise HTTPException(400, f"unsupported version {packet[2]}")
    if packet[3] != TYPE_SOS:
        raise HTTPException(400, f"unsupported packet type {packet[3]}")

    return {
        "message_id_field": int.from_bytes(packet[4:8], "big"),
        "source_node_id": int.from_bytes(packet[8:12], "big"),
        "lat": _i24(packet[12:15]) / 10000.0,
        "lon": _i24(packet[15:18]) / 10000.0,
        "timestamp": int.from_bytes(packet[18:21], "big"),
        "ttl": packet[21],
        "priority": packet[22],
        "flags": packet[23],
    }


@app.get("/health")
def health() -> Dict[str, Any]:
    return {"ok": True, "stored": len(received)}


@app.post("/api/v1/sos")
def ingest_sos(body: SosIn) -> Dict[str, Any]:
    try:
        packet = base64.b64decode(body.packet_b64, validate=True)
    except Exception:
        raise HTTPException(400, "invalid base64")

    decoded = decode_packet(packet)

    duplicate = body.message_id in received
    if duplicate:
        # A relayed SOS legitimately arrives from several phones; count the copies.
        received[body.message_id]["copies"] += 1
        # Keep the lowest TTL seen, which is the longest path it travelled.
        received[body.message_id]["min_ttl"] = min(
            received[body.message_id]["min_ttl"], decoded["ttl"]
        )
    else:
        received[body.message_id] = {
            "message_id": body.message_id,
            "received_at": int(time.time()),
            "copies": 1,
            "min_ttl": decoded["ttl"],
            **decoded,
        }
        while len(received) > MAX_STORED:
            received.popitem(last=False)

    return {
        "accepted": True,
        "duplicate": duplicate,
        "message_id": body.message_id,
        "received_at": int(time.time()),
        "decoded": decoded,
    }


@app.get("/api/v1/sos")
def list_sos(limit: int = 50) -> Dict[str, Any]:
    """Most recent SOS packets first - handy for confirming a phone reached the gateway."""
    items: List[Dict[str, Any]] = list(received.values())[::-1][: max(1, min(limit, MAX_STORED))]
    return {"count": len(received), "items": items}


@app.get("/api/v1/sos/{message_id}")
def get_sos(message_id: str) -> Dict[str, Any]:
    record: Optional[Dict[str, Any]] = received.get(message_id)
    if record is None:
        raise HTTPException(404, "unknown message_id")
    return record


@app.delete("/api/v1/sos")
def clear_sos() -> Dict[str, Any]:
    count = len(received)
    received.clear()
    return {"cleared": count}
