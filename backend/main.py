import os
import json
import uuid
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
import joblib
import pandas as pd
import numpy as np

from referral_engine import evaluate_referral_candidates, haversine_distance_km

try:
    from load_ghana_hospitals import GHANA_HOSPITALS
except ImportError:
    GHANA_HOSPITALS = []

app = FastAPI(
    title="billybed — AI Hospital Bed Availability & Referral System",
    description="Predicts bed availability, detects shortages, and recommends optimal patient referrals with geospatial routing.",
    version="1.0.0"
)

# Enable CORS for local React development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
MODELS_DIR = os.path.join(os.path.dirname(__file__), "models")
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(MODELS_DIR, exist_ok=True)

HOSPITALS_FILE = os.path.join(DATA_DIR, "hospitals.json")
REFERRALS_FILE = os.path.join(DATA_DIR, "referrals_log.json")
BOOKINGS_FILE = os.path.join(DATA_DIR, "bookings.json")
METRICS_FILE = os.path.join(MODELS_DIR, "metrics.json")
MODEL_FILE = os.path.join(MODELS_DIR, "bed_forecaster.joblib")

# Load model if present
try:
    forecaster_model = joblib.load(MODEL_FILE)
    print("[OK] Loaded ML bed forecaster model.")
except Exception as e:
    forecaster_model = None
    print(f"[WARN] Could not load model: {e}")

# Data helper functions
def load_hospitals() -> List[Dict[str, Any]]:
    if not os.path.exists(HOSPITALS_FILE):
        if GHANA_HOSPITALS:
            save_hospitals(GHANA_HOSPITALS)
            return GHANA_HOSPITALS
        return []
    try:
        with open(HOSPITALS_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            if not data and GHANA_HOSPITALS:
                save_hospitals(GHANA_HOSPITALS)
                return GHANA_HOSPITALS
            return data
    except Exception:
        if GHANA_HOSPITALS:
            save_hospitals(GHANA_HOSPITALS)
            return GHANA_HOSPITALS
        return []

def save_hospitals(hospitals: List[Dict[str, Any]]):
    with open(HOSPITALS_FILE, "w", encoding="utf-8") as f:
        json.dump(hospitals, f, indent=2)

def load_referrals() -> List[Dict[str, Any]]:
    if not os.path.exists(REFERRALS_FILE):
        return []
    with open(REFERRALS_FILE, "r", encoding="utf-8") as f:
        return json.load(f)

def save_referrals(referrals: List[Dict[str, Any]]):
    with open(REFERRALS_FILE, "w", encoding="utf-8") as f:
        json.dump(referrals, f, indent=2)

def load_bookings() -> List[Dict[str, Any]]:
    if not os.path.exists(BOOKINGS_FILE):
        return []
    with open(BOOKINGS_FILE, "r", encoding="utf-8") as f:
        return json.load(f)

def save_bookings(bookings: List[Dict[str, Any]]):
    with open(BOOKINGS_FILE, "w", encoding="utf-8") as f:
        json.dump(bookings, f, indent=2)

# Models
class BedBookingRequest(BaseModel):
    hospital_id: str
    ward_name: str
    patient_name: str
    patient_age: int
    urgency: str = "Critical"
    contact_phone: Optional[str] = "+233 24 000 0000"
    ambulance_callsign: Optional[str] = "NAS Ambulance #12"
    clinical_notes: Optional[str] = "Inbound emergency transfer"
    reserved_by: Optional[str] = "Emergency Dispatcher / Healthcare Worker"
class BedUpdateRequest(BaseModel):
    ward_name: str
    occupied_beds: int

class ReferralRequest(BaseModel):
    origin_hospital_id: str
    ward_required: str
    urgency: str = "Urgent" # "Critical", "Urgent", "Standard"
    patient_condition: Optional[str] = "Severe respiratory distress / ICU requirement"
    patient_name: Optional[str] = "Anonymous Patient"
    patient_age: Optional[int] = 52

class ReferralDispatch(BaseModel):
    origin_hospital_id: str
    origin_hospital_name: str
    target_hospital_id: str
    target_hospital_name: str
    ward_required: str
    urgency: str
    patient_name: str
    patient_age: int
    distance_km: float
    estimated_transit_minutes: int
    reason: str

# API Health & Discovery Endpoints
@app.get("/api")
@app.get("/api/health")
def api_health():
    return {
        "system": "billybed — AI Hospital Bed Availability & Referral System",
        "status": "operational",
        "ml_engine": "HistGradientBoosting Ultra-Light Forecaster",
        "model_loaded": forecaster_model is not None,
        "endpoints": [
            "/api/hospitals",
            "/api/hospitals/{id}/forecast",
            "/api/referrals/recommend",
            "/api/referrals/dispatch",
            "/api/bookings/create",
            "/api/bookings/active",
            "/api/routing/route",
            "/api/analytics/model-info"
        ]
    }

@app.get("/api/hospitals")
def get_hospitals():
    hospitals = load_hospitals()
    # Compute summary metrics for each hospital
    enriched = []
    for h in hospitals:
        total_beds = 0
        total_occupied = 0
        ward_status = {}
        has_critical_shortage = False
        has_warning = False

        for ward, info in h.get("wards", {}).items():
            tot = info["total"]
            occ = info["occupied"]
            avail = max(0, tot - occ)
            rate = round((occ / tot) * 100, 1) if tot > 0 else 100.0

            if rate >= 92.0:
                has_critical_shortage = True
            elif rate >= 82.0:
                has_warning = True

            ward_status[ward] = {
                "total": tot,
                "occupied": occ,
                "available": avail,
                "occupancy_rate_pct": rate,
                "status": "CRITICAL" if rate >= 92.0 else ("WARNING" if rate >= 82.0 else "NORMAL")
            }
            total_beds += tot
            total_occupied += occ

        overall_occ_rate = round((total_occupied / total_beds) * 100, 1) if total_beds > 0 else 0.0
        
        status = "CRITICAL" if has_critical_shortage or overall_occ_rate >= 90.0 else (
            "WARNING" if has_warning or overall_occ_rate >= 80.0 else "NORMAL"
        )

        h_copy = dict(h)
        h_copy["total_capacity"] = total_beds
        h_copy["total_occupied"] = total_occupied
        h_copy["total_available"] = max(0, total_beds - total_occupied)
        h_copy["overall_occupancy_rate_pct"] = overall_occ_rate
        h_copy["network_status"] = status
        h_copy["ward_breakdown"] = ward_status
        enriched.append(h_copy)

    return {"count": len(enriched), "hospitals": enriched}

@app.get("/api/hospitals/{hosp_id}")
def get_hospital_by_id(hosp_id: str):
    hospitals = load_hospitals()
    found = next((h for h in hospitals if h["id"] == hosp_id), None)
    if not found:
        raise HTTPException(status_code=404, detail="Hospital not found")
    return found

@app.post("/api/hospitals/{hosp_id}/update-beds")
def update_hospital_beds(hosp_id: str, req: BedUpdateRequest):
    hospitals = load_hospitals()
    target_hosp = None
    for h in hospitals:
        if h["id"] == hosp_id:
            target_hosp = h
            break

    if not target_hosp:
        raise HTTPException(status_code=404, detail="Hospital not found")

    if req.ward_name not in target_hosp["wards"]:
        raise HTTPException(status_code=400, detail=f"Ward '{req.ward_name}' not found in hospital.")

    ward = target_hosp["wards"][req.ward_name]
    req.occupied_beds = max(0, min(ward["total"], req.occupied_beds))
    ward["occupied"] = req.occupied_beds
    save_hospitals(hospitals)

    new_avail = ward["total"] - ward["occupied"]
    rate = round((ward["occupied"] / ward["total"]) * 100, 1)

    return {
        "message": f"Updated {req.ward_name} beds in {target_hosp['name']}",
        "hospital_id": hosp_id,
        "ward": req.ward_name,
        "total": ward["total"],
        "occupied": ward["occupied"],
        "available": new_avail,
        "occupancy_rate_pct": rate,
        "shortage_alert": rate >= 90.0
    }

@app.get("/api/hospitals/{hosp_id}/forecast")
def get_bed_forecast(hosp_id: str, ward_name: Optional[str] = "ICU", days_ahead: int = 7):
    hospitals = load_hospitals()
    hospital = next((h for h in hospitals if h["id"] == hosp_id), None)
    if not hospital:
        raise HTTPException(status_code=404, detail="Hospital not found")

    if ward_name not in hospital["wards"]:
        ward_name = list(hospital["wards"].keys())[0]

    ward_info = hospital["wards"][ward_name]
    total_beds = ward_info["total"]
    current_occupied = ward_info["occupied"]
    current_rate = current_occupied / total_beds if total_beds > 0 else 0.0

    today = datetime.now()
    timeline = []

    # Historical past 5 days (synthesized with realistic continuity)
    np.random.seed(hash(hosp_id + ward_name) % 10000)
    for i in range(5, 0, -1):
        past_dt = today - timedelta(days=i)
        past_dow = past_dt.weekday()
        flu = 1.15 if past_dt.month in [11, 12, 1, 2] else 1.0
        dow_mult = 1.08 if past_dow == 0 else (0.94 if past_dow >= 5 else 1.0)
        est_past_rate = min(0.98, max(0.40, current_rate * (1.0 + np.random.uniform(-0.08, 0.08))))
        past_occ = int(round(est_past_rate * total_beds))
        timeline.append({
            "date": past_dt.strftime("%Y-%m-%d"),
            "display_label": past_dt.strftime("%b %d"),
            "type": "Historical",
            "occupied_beds": past_occ,
            "total_beds": total_beds,
            "occupancy_rate_pct": round((past_occ / total_beds) * 100, 1),
            "available_beds": max(0, total_beds - past_occ),
            "shortage_risk": "HIGH" if (past_occ / total_beds) >= 0.90 else "NORMAL"
        })

    # Today's point
    timeline.append({
        "date": today.strftime("%Y-%m-%d"),
        "display_label": "Today (" + today.strftime("%b %d") + ")",
        "type": "Current Live",
        "occupied_beds": current_occupied,
        "total_beds": total_beds,
        "occupancy_rate_pct": round(current_rate * 100, 1),
        "available_beds": max(0, total_beds - current_occupied),
        "shortage_risk": "CRITICAL" if current_rate >= 0.92 else ("HIGH" if current_rate >= 0.82 else "NORMAL")
    })

    # Forecast future days using ML features or model prediction
    hosp_idx = [h["id"] for h in hospitals].index(hosp_id) if hosp_id in [h["id"] for h in hospitals] else 0
    ward_list = ["Emergency", "General Medicine", "ICU", "Maternity", "Pediatric", "Surgical"]
    ward_idx = ward_list.index(ward_name) if ward_name in ward_list else 0

    running_occ_rate = current_rate
    rolling_7d = current_rate

    for d in range(1, days_ahead + 1):
        future_dt = today + timedelta(days=d)
        f_dow = future_dt.weekday()
        f_month = future_dt.month
        is_wknd = 1 if f_dow >= 5 else 0
        winter = 1.18 if f_month in [12, 1, 2] else (1.08 if f_month in [11, 3] else 0.95)
        dow_factor = 1.12 if f_dow == 0 else (1.05 if f_dow == 1 else (0.92 if is_wknd else 1.0))
        emerg_idx = dow_factor * (1.2 if ward_name in ["ICU", "Emergency"] else 1.0)

        if forecaster_model:
            features = pd.DataFrame([{
                "hospital_cat": hosp_idx,
                "ward_cat": ward_idx,
                "total_beds": total_beds,
                "occupied_beds": int(round(running_occ_rate * total_beds)),
                "occupancy_rate": running_occ_rate,
                "day_of_week": f_dow,
                "month": f_month,
                "is_weekend": is_wknd,
                "winter_flu_factor": winter,
                "emergency_index": emerg_idx,
                "prev_day_occupancy": running_occ_rate,
                "prev_7d_avg_occupancy": rolling_7d,
                "prev_day_flow": 2
            }])
            try:
                pred_rate = float(forecaster_model.predict(features)[0])
            except Exception:
                pred_rate = running_occ_rate * (1.02 if f_dow == 0 else 0.98)
        else:
            pred_rate = running_occ_rate * (1.02 if f_dow == 0 else 0.98)

        pred_rate = min(0.99, max(0.35, pred_rate))
        pred_occ = int(round(pred_rate * total_beds))
        pred_avail = max(0, total_beds - pred_occ)

        running_occ_rate = pred_rate
        rolling_7d = (rolling_7d * 6 + pred_rate) / 7.0

        shortage_risk = "CRITICAL OVERFLOW" if pred_rate >= 0.92 else ("HIGH SURGE" if pred_rate >= 0.82 else "ADEQUATE")

        timeline.append({
            "date": future_dt.strftime("%Y-%m-%d"),
            "display_label": "+" + str(d) + "d (" + future_dt.strftime("%a") + ")",
            "type": "AI Forecast",
            "occupied_beds": pred_occ,
            "total_beds": total_beds,
            "occupancy_rate_pct": round(pred_rate * 100, 1),
            "available_beds": pred_avail,
            "shortage_risk": shortage_risk,
            "confidence_lower": max(0, int(round((pred_rate - 0.04) * total_beds))),
            "confidence_upper": min(total_beds, int(round((pred_rate + 0.04) * total_beds)))
        })

    # Summary forecast
    next_24h = timeline[6] # First forecast day
    peak_pred = max([t["occupancy_rate_pct"] for t in timeline if t["type"] == "AI Forecast"])
    will_overflow = peak_pred >= 92.0

    return {
        "hospital_id": hosp_id,
        "hospital_name": hospital["name"],
        "ward_name": ward_name,
        "total_beds": total_beds,
        "current_occupied": current_occupied,
        "current_occupancy_rate_pct": round(current_rate * 100, 1),
        "next_24h_projected_occupancy_pct": next_24h["occupancy_rate_pct"],
        "peak_forecast_occupancy_pct": peak_pred,
        "overflow_warning": will_overflow,
        "recommended_action": "Initiate Alternative Referral Contingency" if will_overflow else "Standard Monitoring",
        "timeline": timeline
    }

@app.post("/api/referrals/recommend")
def recommend_referrals(req: ReferralRequest):
    hospitals = load_hospitals()
    origin_hospital = next((h for h in hospitals if h["id"] == req.origin_hospital_id), None)
    if not origin_hospital:
        raise HTTPException(status_code=404, detail="Origin hospital not found")

    candidates = evaluate_referral_candidates(
        origin_hospital=origin_hospital,
        all_hospitals=hospitals,
        ward_required=req.ward_required,
        urgency=req.urgency,
        patient_condition=req.patient_condition
    )

    origin_ward_info = origin_hospital.get("wards", {}).get(req.ward_required, {"total": 0, "occupied": 0})
    origin_total = origin_ward_info.get("total", 0)
    origin_occupied = origin_ward_info.get("occupied", 0)
    origin_avail = max(0, origin_total - origin_occupied)
    origin_rate = round((origin_occupied / origin_total) * 100, 1) if origin_total > 0 else 100.0

    return {
        "origin_hospital": {
            "id": origin_hospital["id"],
            "name": origin_hospital["name"],
            "type": origin_hospital["type"],
            "lat": origin_hospital["lat"],
            "lng": origin_hospital["lng"],
            "ward_required": req.ward_required,
            "ward_total": origin_total,
            "ward_occupied": origin_occupied,
            "ward_available": origin_avail,
            "occupancy_rate_pct": origin_rate,
            "is_exhausted": origin_avail == 0
        },
        "query": {
            "ward_required": req.ward_required,
            "urgency": req.urgency,
            "patient_condition": req.patient_condition
        },
        "total_candidates_found": len(candidates),
        "primary_recommendation": candidates[0] if candidates else None,
        "all_recommendations": candidates
    }

@app.post("/api/referrals/dispatch")
def dispatch_referral(data: ReferralDispatch):
    referrals = load_referrals()
    hospitals = load_hospitals()

    ref_id = f"REF-{str(uuid.uuid4())[:8].upper()}"

    new_entry = {
        "referral_id": ref_id,
        "timestamp": datetime.now().isoformat(),
        "patient_name": data.patient_name,
        "patient_age": data.patient_age,
        "urgency": data.urgency,
        "ward_required": data.ward_required,
        "origin_hospital_id": data.origin_hospital_id,
        "origin_hospital_name": data.origin_hospital_name,
        "target_hospital_id": data.target_hospital_id,
        "target_hospital_name": data.target_hospital_name,
        "distance_km": data.distance_km,
        "estimated_transit_minutes": data.estimated_transit_minutes,
        "status": "Dispatched & In Transit",
        "reason": data.reason
    }

    referrals.insert(0, new_entry)
    save_referrals(referrals)

    # Automatically reserve 1 bed in the target hospital's ward
    target_hosp = next((h for h in hospitals if h["id"] == data.target_hospital_id), None)
    if target_hosp and data.ward_required in target_hosp.get("wards", {}):
        ward = target_hosp["wards"][data.ward_required]
        if ward["occupied"] < ward["total"]:
            ward["occupied"] += 1
            save_hospitals(hospitals)

    return {
        "status": "success",
        "message": f"Referral {ref_id} successfully dispatched to {data.target_hospital_name}",
        "referral": new_entry
    }

@app.get("/api/referrals/history")
def get_referral_history():
    referrals = load_referrals()
    return {"count": len(referrals), "history": referrals}

@app.get("/api/analytics/model-info")
def get_model_info():
    if not os.path.exists(METRICS_FILE):
        raise HTTPException(status_code=404, detail="Model metrics not found. Run training script first.")
    with open(METRICS_FILE, "r", encoding="utf-8") as f:
        metrics = json.load(f)
    return metrics

# ----------------- Real Road Routing Endpoint (OSRM with Fallback) -----------------
@app.get("/api/routing/route")
def get_ambulance_road_route(
    origin_lat: float, 
    origin_lng: float, 
    dest_lat: float, 
    dest_lng: float
):
    """
    Fetches exact street road geometry (turn-by-turn road polyline coordinates)
    from OSRM (Open Source Routing Machine). Falls back to interpolated coordinates if offline.
    """
    import urllib.request
    osrm_url = f"https://router.project-osrm.org/route/v1/driving/{origin_lng},{origin_lat};{dest_lng},{dest_lat}?overview=full&geometries=geojson"
    req = urllib.request.Request(osrm_url, headers={"User-Agent": "AegisBedAI/1.0"})

    try:
        with urllib.request.urlopen(req, timeout=4) as response:
            data = json.loads(response.read().decode())
            if data.get("routes"):
                route = data["routes"][0]
                # OSRM returns coordinates as [lng, lat] GeoJSON. Leaflet expects [lat, lng]
                geojson_coords = route["geometry"]["coordinates"]
                leaflet_coords = [[pt[1], pt[0]] for pt in geojson_coords]
                road_distance_km = round(route["distance"] / 1000.0, 2)
                road_duration_mins = max(3, int(round((route["duration"] / 60.0) * 0.85))) # 15% faster under ambulance siren
                return {
                    "source": "OSRM Live Road Network",
                    "status": "success",
                    "coordinates": leaflet_coords,
                    "distance_km": road_distance_km,
                    "duration_minutes": road_duration_mins
                }
    except Exception as e:
        print(f"[WARN] OSRM routing fallback: {e}")

    # Fallback: Straight-line interpolation with minor urban curvature
    points = 12
    interpolated = []
    for i in range(points + 1):
        ratio = i / points
        lat = origin_lat + ratio * (dest_lat - origin_lat)
        lng = origin_lng + ratio * (dest_lng - origin_lng)
        interpolated.append([lat, lng])

    dist = haversine_distance_km(origin_lat, origin_lng, dest_lat, dest_lng)
    return {
        "source": "Haversine Interpolated Route",
        "status": "fallback",
        "coordinates": interpolated,
        "distance_km": dist,
        "duration_minutes": max(3, int(round(dist * 2.1)))
    }

# ----------------- Emergency Bed Booking & Holding System -----------------
@app.post("/api/bookings/create")
def create_bed_booking(req: BedBookingRequest):
    hospitals = load_hospitals()
    target_hosp = next((h for h in hospitals if h["id"] == req.hospital_id), None)
    if not target_hosp:
        raise HTTPException(status_code=404, detail="Hospital not found")

    if req.ward_name not in target_hosp.get("wards", {}):
        raise HTTPException(status_code=400, detail=f"Ward '{req.ward_name}' not available in this hospital")

    ward = target_hosp["wards"][req.ward_name]
    available = max(0, ward["total"] - ward["occupied"])
    if available <= 0:
        raise HTTPException(
            status_code=409, 
            detail=f"Bed reservation failed: {target_hosp['name']} has 0 available beds in {req.ward_name}. Please use the Referral Engine to identify an alternative hospital."
        )

    # Reserve bed by incrementing occupied count
    ward["occupied"] += 1
    save_hospitals(hospitals)

    booking_id = f"BED-GH-{str(uuid.uuid4())[:6].upper()}"
    now = datetime.now()
    holding_expires = now + timedelta(minutes=60) # Hold for 60 mins for inbound ambulance

    booking = {
        "booking_id": booking_id,
        "hospital_id": target_hosp["id"],
        "hospital_name": target_hosp["name"],
        "hospital_address": target_hosp["address"],
        "hospital_phone": target_hosp["phone"],
        "hospital_lat": target_hosp["lat"],
        "hospital_lng": target_hosp["lng"],
        "ward_name": req.ward_name,
        "patient_name": req.patient_name,
        "patient_age": req.patient_age,
        "urgency": req.urgency,
        "contact_phone": req.contact_phone,
        "ambulance_callsign": req.ambulance_callsign,
        "clinical_notes": req.clinical_notes,
        "reserved_by": req.reserved_by,
        "booked_at": now.isoformat(),
        "expires_at": holding_expires.isoformat(),
        "status": "CONFIRMED & HELD",
        "remaining_ward_beds": ward["total"] - ward["occupied"]
    }

    bookings = load_bookings()
    bookings.insert(0, booking)
    save_bookings(bookings)

    return {
        "status": "success",
        "message": f"Bed successfully held at {target_hosp['name']} ({req.ward_name}) for patient {req.patient_name}",
        "booking": booking
    }

@app.get("/api/bookings/active")
def get_active_bookings():
    bookings = load_bookings()
    return {"count": len(bookings), "bookings": bookings}

@app.post("/api/bookings/{booking_id}/release")
def release_bed_booking(booking_id: str):
    bookings = load_bookings()
    hospitals = load_hospitals()

    target_booking = next((b for b in bookings if b["booking_id"] == booking_id), None)
    if not target_booking:
        raise HTTPException(status_code=404, detail="Booking reference not found")

    target_booking["status"] = "RELEASED / ADMITTED"
    save_bookings(bookings)

    # Release bed back to hospital
    hosp = next((h for h in hospitals if h["id"] == target_booking["hospital_id"]), None)
    if hosp and target_booking["ward_name"] in hosp.get("wards", {}):
        ward = hosp["wards"][target_booking["ward_name"]]
        if ward["occupied"] > 0:
            ward["occupied"] -= 1
            save_hospitals(hospitals)

    return {"status": "success", "message": f"Booking {booking_id} released. Bed returned to available pool."}


# =====================================================================
# BUNDLED FRONTEND STATIC SERVING & SINGLE-PAGE-APPLICATION ROUTING
# =====================================================================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_CANDIDATES = [
    os.path.join(BASE_DIR, "static"),
    os.path.join(BASE_DIR, "dist"),
    os.path.join(os.path.dirname(BASE_DIR), "frontend", "dist"),
    os.path.join(os.path.dirname(BASE_DIR), "dist")
]

STATIC_DIR = None
for candidate in STATIC_CANDIDATES:
    if os.path.exists(os.path.join(candidate, "index.html")):
        STATIC_DIR = candidate
        break

if STATIC_DIR:
    print(f"[OK] Serving bundled frontend from: {STATIC_DIR}")
    assets_dir = os.path.join(STATIC_DIR, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/", include_in_schema=False)
    async def serve_index():
        return FileResponse(os.path.join(STATIC_DIR, "index.html"))

    @app.get("/favicon.svg", include_in_schema=False)
    async def serve_favicon():
        fav = os.path.join(STATIC_DIR, "favicon.svg")
        if os.path.exists(fav):
            return FileResponse(fav)
        raise HTTPException(status_code=404)

    @app.get("/icons.svg", include_in_schema=False)
    async def serve_icons():
        ico = os.path.join(STATIC_DIR, "icons.svg")
        if os.path.exists(ico):
            return FileResponse(ico)
        raise HTTPException(status_code=404)

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa_fallback(full_path: str):
        # Do not catch /api or /docs routes
        if full_path.startswith("api/") or full_path == "api" or full_path.startswith("docs") or full_path.startswith("openapi.json"):
            raise HTTPException(status_code=404, detail="Endpoint not found")
        
        # Check if the requested file exists in static folder
        file_path = os.path.join(STATIC_DIR, full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
            
        # Default SPA fallback
        return FileResponse(os.path.join(STATIC_DIR, "index.html"))
else:
    @app.get("/")
    def root():
        return {
            "system": "billybed — AI Hospital Bed Availability & Referral System",
            "status": "operational",
            "message": "API is operational. Frontend dist not found. Run 'npm run build' in frontend/ to bundle static files.",
            "docs": "/docs",
            "endpoints": ["/api/hospitals", "/api/referrals/recommend", "/api/analytics/model-info"]
        }

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    host = os.environ.get("HOST", "0.0.0.0")
    print(f"Starting billybed server on http://{host}:{port}")
    uvicorn.run("main:app", host=host, port=port, reload=False)



# ----------------- Bundled Frontend Static Serving & SPA Fallback -----------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)

STATIC_CANDIDATES = [
    os.path.join(BASE_DIR, "static"),
    os.path.join(ROOT_DIR, "frontend", "dist"),
    os.path.join(BASE_DIR, "dist"),
    os.path.join(ROOT_DIR, "dist")
]

STATIC_DIR = None
for candidate in STATIC_CANDIDATES:
    if os.path.exists(os.path.join(candidate, "index.html")):
        STATIC_DIR = candidate
        break

if STATIC_DIR:
    print(f"[OK] Serving bundled frontend from: {STATIC_DIR}")
    assets_dir = os.path.join(STATIC_DIR, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/", include_in_schema=False)
    async def serve_index():
        return FileResponse(os.path.join(STATIC_DIR, "index.html"))

    @app.get("/favicon.svg", include_in_schema=False)
    async def serve_favicon():
        fav = os.path.join(STATIC_DIR, "favicon.svg")
        if os.path.exists(fav):
            return FileResponse(fav)
        raise HTTPException(status_code=404)

    @app.get("/icons.svg", include_in_schema=False)
    async def serve_icons():
        ico = os.path.join(STATIC_DIR, "icons.svg")
        if os.path.exists(ico):
            return FileResponse(ico)
        raise HTTPException(status_code=404)

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa_fallback(full_path: str):
        # Do not intercept API or documentation routes
        if full_path.startswith("api/") or full_path == "api" or full_path.startswith("docs") or full_path.startswith("openapi.json"):
            raise HTTPException(status_code=404, detail="API route not found")
        
        target_file = os.path.join(STATIC_DIR, full_path)
        if os.path.isfile(target_file):
            return FileResponse(target_file)
            
        return FileResponse(os.path.join(STATIC_DIR, "index.html"))
else:
    print("[WARN] No bundled frontend found. Run 'npm run build' in frontend/ to bundle.")
    @app.get("/", include_in_schema=False)
    def root_no_frontend():
        return {
            "system": "billybed — AI Bed Availability & Referral System",
            "status": "operational",
            "message": "Frontend not bundled yet. Run 'npm run build' or access /docs for API.",
            "api": "/api",
            "docs": "/docs"
        }

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    host = os.environ.get("HOST", "0.0.0.0")
    print(f"Starting billybed unified server on http://{host}:{port}")
    uvicorn.run("main:app", host=host, port=port, reload=False)



