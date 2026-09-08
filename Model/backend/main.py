from fastapi import FastAPI
from pydantic import BaseModel
import joblib

app = FastAPI(title="RESQ-MESH AI")

model = joblib.load("../ai/resq_mesh_flood_model.pkl")
feature_names = joblib.load("../ai/feature_names.pkl")


class FloodInput(BaseModel):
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


@app.post("/predict")
def predict(data: FloodInput):

    values = data.model_dump()

    X = [[values[feature] for feature in feature_names]]

    probability = float(model.predict(X)[0])

    # Prototype risk classification
    if probability < 0.40:
        risk = "LOW"
        action = "Monitor local conditions"
    elif probability < 0.55:
        risk = "MODERATE"
        action = "Prepare for possible evacuation"
    elif probability < 0.65:
        risk = "HIGH"
        action = "Prepare to evacuate"
    else:
        risk = "CRITICAL"
        action = "Evacuate immediately"

    return {
        "flood_probability": round(probability, 4),
        "risk_level": risk,
        "recommended_action": action
    }