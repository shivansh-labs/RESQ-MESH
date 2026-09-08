# RESQ-MESH AI

Live official disaster alerts from NDMA, combined with a flood vulnerability model
to say how much each alert matters at a particular location.

## What this does, and what it does not

Two signals, deliberately kept apart:

| | Source | Answers | Authority |
| --- | --- | --- | --- |
| **Official alert** | [NDMA SACHET CAP feed](https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml) | *Is something happening, where, how bad?* | IMD / NDMA / state SDMAs |
| **Vulnerability** | `ai/resq_mesh_flood_model.pkl` | *How badly would this place suffer if water arrives?* | Our model |

**The model does not predict disasters.** By the time an alert reaches the SACHET
feed, IMD has already made the meteorological call — that feed is an *output* of
official forecasting, not an input to ours. Nothing in a CAP alert maps onto the
model's 20 inputs (`Deforestation`, `DamsQuality`, `PoliticalFactors`, …), which are
slow-moving structural indices, not live weather.

So the two are fused, not chained: the official alert establishes *what* and *how
severe*; the model adjusts for *where*. A thunderstorm warning matters more in a
district with poor drainage and encroached watersheds than in one without.

### Two safety rules

1. **The model may only escalate, never downgrade.** An official severity is a floor.
   A confident-looking model output must never talk a Severe warning down into
   something a user dismisses.
2. **Escalation is capped at one band.** Without this, an ordinary "Moderate"
   thunderstorm in a vulnerable district lands on *Evacuate immediately*. An app
   where everything reads CRITICAL trains people to ignore it.

Observed on the live feed — same 8 alerts, two locations:

```
                      vulnerable (0.80)      resilient (0.12)
Moderate Rain         CRITICAL -> CRITICAL   CRITICAL -> CRITICAL
Thunderstorm          HIGH     -> CRITICAL   HIGH     -> HIGH
Flood                 MODERATE -> HIGH       MODERATE -> MODERATE
```

The resilient location leaves every official level untouched.

## Running it

```bash
cd backend
python -m pip install -r ../requirements.txt
python -m uvicorn main:app --reload --port 8100
```

Swagger at <http://localhost:8100/docs>. Use `python -m uvicorn`, not bare `uvicorn` —
pip installs the script into a per-user directory that is often not on PATH.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Model and feed status, including cache age and last upstream error |
| `GET` | `/alerts/index` | Headlines only — one upstream request, no per-alert fetches |
| `GET` | `/alerts?limit=&district_code=` | Live alerts with full CAP detail, scored on official fields |
| `GET` | `/alerts/{identifier}` | One alert in full |
| `POST` | `/predict` | Structural flood vulnerability only, no alert involved |
| `POST` | `/assess` | Fuse one alert with local vulnerability |
| `POST` | `/assess/feed` | **Every live alert ranked by how much it matters here** |

`/assess/feed` is the one an app screen calls. Post the 20 vulnerability scores and
it returns current official alerts, sorted by fused risk, each with its official
level, the escalation applied, and a plain-English explanation.

```bash
curl -X POST http://localhost:8100/assess/feed \
  -H "Content-Type: application/json" \
  -d '{"features": {"MonsoonIntensity": 8, "TopographyDrainage": 7, ...}, "limit": 10}'
```

## Behaviour under failure

This sits in a disaster-response path, so degradation is deliberate:

- If NDMA is unreachable, the last good alerts are served from cache rather than an
  error. The failure is reported in `/health`.
- If the model fails to load, alerts are still served — official warnings are the
  more important of the two signals. `/predict` returns 503; `/assess` omits the
  vulnerability term.
- The index is cached for 5 minutes and alert details for 30, so the upstream is not
  hammered.

## Tests

```bash
cd backend
python test_cap_risk.py
```

43 checks: RSS and CAP 1.2 parsing, malformed-document handling, hazard scoring from
CAP enumerations, both safety rules above, the flood model being applied only to
events with a flooding pathway, and cache/offline behaviour. The live-feed section
skips itself if NDMA is unreachable.

## Notes on the model

`resq_mesh_flood_model.pkl` is a `LinearRegression` over 20 features whose
coefficients are nearly identical (0.00561–0.00568), so in practice it sums the
feature scores. It is also unbounded — all-10s returns `1.076`, all-zeros `-0.053` —
so `predict_vulnerability()` clamps to 0–1 before the value is used or reported.

The 20 inputs are not currently derived from anything: they must be supplied per
request. Wiring them to real per-district data (LGD district codes are already parsed
off each alert) is the obvious next step, and would let `/assess/feed` work from a
user's location alone.

## Layout

```
ai/
  resq_mesh_flood_model.pkl   Trained LinearRegression
  feature_names.pkl           Feature order the model expects
  Model Training.ipynb        Training notebook
  flood prediction dataset/   Kaggle source data
backend/
  main.py                     FastAPI app
  cap_feed.py                 NDMA SACHET CAP client, cached and failure-tolerant
  risk.py                     Alert/model fusion and the safety rules
  test_cap_risk.py            Test suite
```
