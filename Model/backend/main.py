"""RESQ-MESH AI backend.

Two independent signals, deliberately kept separate:

* **Official alerts** from the NDMA SACHET CAP feed - what IMD/NDMA say is happening
  right now, where, and how severe. Authoritative and time-bound.
* **Flood vulnerability** from the trained model - how badly a location would suffer
  if water arrives, based on slow-moving factors like drainage and deforestation.

The model does not predict whether a disaster will occur; the official alert already
declares that. The model adds local context, and by design it can only ever raise a
risk level, never lower one. See risk.py for the reasoning.

    python -m pip install -r requirements.txt
    python -m uvicorn main:app --reload --port 8100

Swagger at http://localhost:8100/docs
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any, Dict, List, Optional

import joblib
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import risk
from cap_feed import CapFeed

log = logging.getLogger(__name__)

# Resolve relative to this file, not the working directory - the previous
# "../ai/..." only worked when uvicorn happened to be started from backend/.
AI_DIR = Path(__file__).resolve().parent.parent / "ai"

app = FastAPI(
    title="RESQ-MESH AI",
    version="1.1.0",
    description="Live NDMA CAP alerts fused with a flood vulnerability model.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

feed = CapFeed()

# A model that fails to load must not take the alert feed down with it: official
# warnings are the more important of the two signals.
try:
    model = joblib.load(AI_DIR / "resq_mesh_flood_model.pkl")
    feature_names: List[str] = list(joblib.load(AI_DIR / "feature_names.pkl"))
    model_error: Optional[str] = None
except Exception as exc:  # noqa: BLE001 - degraded mode is intentional
    model, feature_names, model_error = None, [], f"{type(exc).__name__}: {exc}"
    log.error("Flood model unavailable, serving alerts only: %s", model_error)


class FloodInput(BaseModel):
    """The 20 vulnerability scores the model was trained on (roughly 0-10 each)."""

    MonsoonIntensity: float
    TopographyDrainage: float
    RiverManagement: float
    Deforestation: float
    Urbanization: float
    ClimateChange: float
    DamsQuality: float
    Siltation: float
    AgriculturalPractices: float
    Encroachments: float
    IneffectiveDisasterPreparedness: float
    DrainageSystems: float
    CoastalVulnerability: float
    Landslides: float
    Watersheds: float
    DeterioratingInfrastructure: float
    PopulationScore: float
    WetlandLoss: float
    InadequatePlanning: float
    PoliticalFactors: float


class AssessInput(BaseModel):
    """Fuse one official alert with local vulnerability."""

    alert_id: Optional[str] = Field(None, description="CAP identifier from /alerts")
    severity: Optional[str] = Field(None, description="Used when alert_id is omitted")
    urgency: Optional[str] = None
    certainty: Optional[str] = None
    event: str = ""
    features: Optional[FloodInput] = None


class FeedAssessInput(BaseModel):
    """Rank every live alert by how much it matters at one location."""

    features: Optional[FloodInput] = None
    limit: int = Field(20, ge=1, le=50)
    district_code: Optional[str] = Field(None, description="LGD district code filter")


def predict_vulnerability(features: FloodInput) -> float:
    """Model output clamped to 0..1.

    LinearRegression is unbounded - all-10s returns 1.076 and all-zeros -0.053 -
    so the raw value cannot be handed out as a probability.
    """
    if model is None:
        raise HTTPException(503, f"Flood model unavailable: {model_error}")
    values = features.model_dump()
    row = [[values[name] for name in feature_names]]
    raw = float(model.predict(row)[0])
    return max(0.0, min(1.0, raw))


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "ok": True,
        "model_loaded": model is not None,
        "model_error": model_error,
        "feed": feed.health(),
    }


@app.post("/predict")
def predict(data: FloodInput) -> Dict[str, Any]:
    """Structural flood vulnerability for a location. No live alert involved."""
    probability = predict_vulnerability(data)
    level, action = risk.band(probability)
    return {
        "flood_probability": round(probability, 4),
        "risk_level": level,
        "recommended_action": action,
        "note": "Structural vulnerability only. Check /alerts for what is happening now.",
    }


@app.get("/alerts")
def list_alerts(limit: int = 20, district_code: Optional[str] = None) -> Dict[str, Any]:
    """Live official alerts, most recent first, each scored on CAP fields alone."""
    alerts = feed.alerts(limit=limit)
    if district_code:
        alerts = [a for a in alerts if district_code in a.district_codes]

    items = []
    for alert in alerts:
        scored = alert.to_dict()
        scored["hazard_score"] = risk.hazard_score(alert.severity, alert.urgency, alert.certainty)
        scored["official_level"], scored["recommended_action"] = risk.band(scored["hazard_score"])
        items.append(scored)

    items.sort(key=lambda a: a["hazard_score"], reverse=True)
    return {"count": len(items), "source": "NDMA SACHET CAP", "items": items}


@app.get("/alerts/index")
def alert_index(limit: int = 100) -> Dict[str, Any]:
    """Headlines only - one upstream request, no per-alert detail fetches."""
    items = feed.index()[: max(1, limit)]
    return {"count": len(items), "items": [i.__dict__ for i in items]}


@app.get("/alerts/{identifier}")
def get_alert(identifier: str) -> Dict[str, Any]:
    alert = feed.detail(identifier)
    if alert is None:
        raise HTTPException(404, "Alert not found or upstream unavailable")
    scored = alert.to_dict()
    scored["hazard_score"] = risk.hazard_score(alert.severity, alert.urgency, alert.certainty)
    scored["official_level"], scored["recommended_action"] = risk.band(scored["hazard_score"])
    return scored


@app.post("/assess")
def assess(data: AssessInput) -> Dict[str, Any]:
    """Fuse one official alert with local flood vulnerability."""
    severity, urgency, certainty, event = data.severity, data.urgency, data.certainty, data.event
    alert_payload: Optional[Dict[str, Any]] = None

    if data.alert_id:
        alert = feed.detail(data.alert_id)
        if alert is None:
            raise HTTPException(404, "Alert not found or upstream unavailable")
        severity, urgency, certainty = alert.severity, alert.urgency, alert.certainty
        event = alert.event
        alert_payload = alert.to_dict()

    if not severity:
        raise HTTPException(400, "Provide alert_id, or severity/urgency/certainty directly")

    vulnerability = predict_vulnerability(data.features) if data.features else None
    result = risk.assess(
        severity=severity,
        urgency=urgency or "Unknown",
        certainty=certainty or "Unknown",
        event=event,
        vulnerability=vulnerability,
    )
    if alert_payload:
        result["alert"] = alert_payload
    return result


@app.post("/assess/feed")
def assess_feed(data: FeedAssessInput) -> Dict[str, Any]:
    """Every live alert, ranked by how much it matters at this location.

    This is the endpoint an app screen would call: official warnings first,
    escalated where the location is structurally vulnerable to flooding.
    """
    vulnerability = predict_vulnerability(data.features) if data.features else None

    alerts = feed.alerts(limit=data.limit)
    if data.district_code:
        alerts = [a for a in alerts if data.district_code in a.district_codes]

    items = []
    for alert in alerts:
        scored = risk.assess(
            severity=alert.severity,
            urgency=alert.urgency,
            certainty=alert.certainty,
            event=alert.event,
            category=alert.category,
            vulnerability=vulnerability,
        )
        scored["alert"] = alert.to_dict()
        items.append(scored)

    items.sort(key=lambda a: a["combined_score"], reverse=True)
    return {
        "count": len(items),
        "vulnerability": vulnerability,
        "source": "NDMA SACHET CAP",
        "items": items,
    }
