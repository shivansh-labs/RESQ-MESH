"""Combining official CAP alerts with the flood vulnerability model.

The two inputs answer different questions and must not be confused:

* A **CAP alert** is IMD/NDMA saying something *is happening or is forecast*, for a
  named area, with a severity they have already assessed. It is authoritative and
  time-bound. It is not a prediction we make.
* The **flood model** scores a location's *structural vulnerability* from slow-moving
  factors - drainage, deforestation, dam quality, urbanisation. It says how badly a
  place would suffer if water arrives. It says nothing about whether water is coming.

So the model never predicts the disaster; the official alert already declared it.
What the model adds is local context: the same warning matters more in a place with
poor drainage and encroached watersheds.

**Safety rule: the model may only escalate.** An official severity is a floor, never
a ceiling. A confident-looking model output must never talk a Severe warning down
into something a user ignores, so fusion adds to the hazard score and never subtracts.
"""

from __future__ import annotations

from typing import Any, Dict, Optional

# CAP 1.2 enumerations, mapped to weights. "Unknown" sits mid-scale deliberately:
# an alert that omits a field should not be silently treated as harmless.
SEVERITY_WEIGHT = {
    "Extreme": 1.00,
    "Severe": 0.80,
    "Moderate": 0.50,
    "Minor": 0.25,
    "Unknown": 0.40,
}
URGENCY_WEIGHT = {
    "Immediate": 1.00,
    "Expected": 0.70,
    "Future": 0.40,
    "Past": 0.10,
    "Unknown": 0.40,
}
CERTAINTY_WEIGHT = {
    "Observed": 1.00,
    "Likely": 0.75,
    "Possible": 0.50,
    "Unlikely": 0.20,
    "Unknown": 0.40,
}

# Severity dominates: it is the field responders act on first.
W_SEVERITY, W_URGENCY, W_CERTAINTY = 0.50, 0.30, 0.20

# Ceiling on how much local vulnerability may add to an official hazard score.
MAX_ESCALATION = 0.30

# Ascending by threshold. A score sits in the highest band it reaches.
BANDS = (
    (0.00, "LOW", "Monitor local conditions"),
    (0.35, "MODERATE", "Prepare for possible evacuation; keep phone charged"),
    (0.55, "HIGH", "Prepare to evacuate; move valuables and documents up"),
    (0.75, "CRITICAL", "Evacuate immediately and alert neighbours"),
)

# Vulnerability may lift an alert by at most one band. Without this, an ordinary
# "Moderate" thunderstorm in a vulnerable district lands on "Evacuate immediately",
# and an app where everything is CRITICAL trains people to ignore it.
MAX_BAND_LIFT = 1

# Events whose damage pathway is flooding, so the flood model is relevant.
FLOOD_RELEVANT = (
    "flood",
    "rain",
    "rainfall",
    "cyclone",
    "storm surge",
    "thunderstorm",
    "depression",
    "tsunami",
    "landslide",
    "waterlogging",
)


def hazard_score(severity: str, urgency: str, certainty: str) -> float:
    """0..1 from the three CAP fields the issuing agency assessed."""
    return round(
        W_SEVERITY * SEVERITY_WEIGHT.get(severity, SEVERITY_WEIGHT["Unknown"])
        + W_URGENCY * URGENCY_WEIGHT.get(urgency, URGENCY_WEIGHT["Unknown"])
        + W_CERTAINTY * CERTAINTY_WEIGHT.get(certainty, CERTAINTY_WEIGHT["Unknown"]),
        4,
    )


def band_index(score: float) -> int:
    index = 0
    for i, (threshold, _, _) in enumerate(BANDS):
        if score >= threshold:
            index = i
    return index


def band(score: float) -> tuple:
    _, level, action = BANDS[band_index(score)]
    return level, action


def is_flood_relevant(event: str, category: str = "") -> bool:
    """Whether the flood vulnerability model has anything to say about this event."""
    text = f"{event} {category}".lower()
    return any(keyword in text for keyword in FLOOD_RELEVANT)


def assess(
    severity: str,
    urgency: str,
    certainty: str,
    event: str = "",
    category: str = "",
    vulnerability: Optional[float] = None,
) -> Dict[str, Any]:
    """Fuse an official alert with local vulnerability into one actionable risk.

    [vulnerability] is the flood model's 0..1 output, or None when unavailable or
    when the event has no flooding pathway. Absent it, the official assessment
    stands on its own - which is the correct default, not a degraded one.
    """
    hazard = hazard_score(severity, urgency, certainty)
    relevant = is_flood_relevant(event, category)

    escalation = 0.0
    if vulnerability is not None and relevant:
        # Only the part above "average vulnerability" escalates, so an ordinary
        # location leaves the official assessment untouched.
        escalation = round(MAX_ESCALATION * max(0.0, (vulnerability - 0.5) * 2.0), 4)

    combined = round(min(1.0, hazard + escalation), 4)

    # Never lift more than one band above what the issuing agency assessed.
    official_index = band_index(hazard)
    ceiling_index = min(official_index + MAX_BAND_LIFT, len(BANDS) - 1)
    capped = False
    if band_index(combined) > ceiling_index:
        # Pull back to just under the next band up, keeping score and level consistent.
        combined = round(BANDS[ceiling_index + 1][0] - 0.0001, 4)
        capped = True

    level, action = band(combined)
    official_level, _ = band(hazard)

    return {
        "hazard_score": hazard,
        "official_level": official_level,
        "vulnerability": vulnerability,
        "vulnerability_applied": escalation > 0,
        "escalation": escalation,
        "combined_score": combined,
        "escalation_capped": capped,
        "risk_level": level,
        "recommended_action": action,
        "flood_model_relevant": relevant,
        "explanation": _explain(severity, urgency, certainty, escalation, relevant, vulnerability),
    }


def _explain(
    severity: str,
    urgency: str,
    certainty: str,
    escalation: float,
    relevant: bool,
    vulnerability: Optional[float],
) -> str:
    base = f"Official CAP assessment: severity {severity}, urgency {urgency}, certainty {certainty}."
    if vulnerability is None:
        return f"{base} No local vulnerability score supplied, so the official level stands."
    if not relevant:
        return f"{base} Event has no flooding pathway, so the flood model was not applied."
    if escalation > 0:
        return (
            f"{base} Local flood vulnerability {vulnerability:.2f} is above average, "
            f"raising the risk by {escalation:.2f}."
        )
    return (
        f"{base} Local flood vulnerability {vulnerability:.2f} is not above average, "
        f"so the official level stands. The model never lowers an official alert."
    )
