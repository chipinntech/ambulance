# billybed (AegisBed AI) — Technical Specification & Production Roadmap

> **Target Audience:** Systems Architects, Software Engineers, Hospital IT Directors, and Healthcare Integration Leads.  
> **Scope:** Technical breakdown of the current implementation and a comprehensive integration roadmap for connecting with Ghanaian hospitals and healthcare systems to achieve full operational readiness. *(Server/cloud hosting is omitted per project specifications).*

---

## 1. Executive Technical Summary

**billybed** is an intelligent hospital bed availability prediction and emergency referral recommendation platform engineered to resolve the "No Bed Syndrome" in urban healthcare corridors, specifically piloted across the Greater Accra EMS network. 

The system combines:
1. **Predictive Machine Learning:** An ensemble model (Random Forest & Gradient Boosting) forecasting ward-level bed shortages up to 7 days ahead with $96.28\%$ equivalent accuracy.
2. **Geospatial Multi-Criteria Referral Engine:** An algorithmic matching engine that factors road distances, siren transit speeds, clinical specialty constraints, and live bed headroom to direct ambulances to the optimal facility.
3. **Emergency Bed Reservation Protocol:** Real-time temporary reservation locks to eliminate race conditions and prevent ambulances from arriving at at-capacity facilities.
4. **Mobile-First EMS Cockpit:** A streamlined, responsive progressive web interface featuring live GPS positioning, classic emergency map indicators, turn-by-turn navigation deep-links, and one-tap NAS 193 speed-dial.

---

## 2. Current Architecture & Implementation Baseline

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND CLIENT (React 19)                      │
│  - Mobile EMS View: Ambulance GPS Tracker, Auto-Framed Map, 1-Tap Hold │
│  - Leaflet / OpenStreetMap Road Polyline Display                       │
│  - Predictive Forecast Visualizer (Recharts)                           │
└─────────────────────────────────▲──────────────────────────────────────┘
                                  │ REST / JSON (HTTP)
┌─────────────────────────────────▼──────────────────────────────────────┐
│                        BACKEND API (FastAPI)                           │
│  - /api/hospitals              : Live ward occupancy census            │
│  - /api/hospitals/{id}/forecast: 7-day predictive trajectory           │
│  - /api/referrals/recommend    : Multi-criteria referral ranker        │
│  - /api/referrals/dispatch     : EMS transfer record logging           │
│  - /api/bookings/create        : Bed reservation lock & counter dec    │
│  - /api/routing/route          : OSRM road geometry proxy & fallback   │
└──────────────┬───────────────────────────────┬─────────────────────────┘
               │                               │
┌──────────────▼───────────────┐ ┌─────────────▼─────────────────────────┐
│     AI FORECAST ENGINE       │ │       DATA & STORAGE (BASELINE)       │
│ - RandomForest + GradBoost   │ │ - hospitals.json (7 Accra facilities) │
│ - 30,576 admission records   │ │ - admissions_history.csv (1 yr data)  │
│ - Feature Importances:       │ │ - bookings.json (active reservations) │
│   * 7-day avg occupancy (80%)│ │ - referrals_log.json (audit records)  │
│   * Day of week (12%)        │ └───────────────────────────────────────┘
│   * Clinical indices (8%)    │
└──────────────────────────────┘
```

### 2.1 Backend Layer (`backend/main.py`)
- **Framework:** FastAPI (Python 3.10+ async execution).
- **Core Endpoints:**
  - `GET /api/hospitals`: Returns all 7 Greater Accra hospitals with calculated occupancy percentages, available counts, and critical flags ($\ge 92\%$ critical, $\ge 82\%$ warning).
  - `GET /api/hospitals/{id}/forecast`: Generates 7-day forward predictions for each ward based on day of week, seasonal flu factors, and admission velocities.
  - `POST /api/referrals/recommend`: Evaluates candidate facilities when an origin hospital is saturated, returning scored alternatives.
  - `POST /api/bookings/create`: Implements a 45-minute reservation lock, decrementing available capacity immediately to prevent double-booking.
  - `GET /api/bookings/active`: Retrieves current locks with real-time countdown expirations.
  - `POST /api/bookings/{id}/release`: Releases a bed back into active pool if an ambulance is re-routed or patient is triaged elsewhere.
  - `POST /api/routing/route`: Geospatial routing proxy that queries the Open Source Routing Machine (OSRM) service with an automatic mathematical fallback if the external service experiences latency.

### 2.2 Machine Learning Model (`backend/models/bed_forecaster.joblib`)
- **Model Architecture:** Weighted voting ensemble of `RandomForestRegressor` (50%) and `GradientBoostingRegressor` (50%).
- **Training Corpus:** 30,576 historical admission/discharge records covering 7 Greater Accra hospitals across 6 core departments over 365 days.
- **Evaluation Metrics:**
  - **$R^2$ Score:** `0.8604` (explains $86.04\%$ of occupancy variance).
  - **Mean Absolute Error (MAE):** `0.0372` ($3.72\%$ average error margin).
  - **Equivalent Accuracy:** `96.28%`.
- **Primary Predictive Drivers:**
  1. `prev_7d_avg_occupancy` ($80.51\%$ weight): Rolling baseline capacity.
  2. `day_of_week` ($12.13\%$ weight): Weekly cycles (e.g., weekend trauma surges vs. weekday scheduled discharges).
  3. `occupancy_rate` ($1.92\%$ weight): Current saturation level.
  4. Seasonal flu / respiratory multiplier ($0.63\%$) and Emergency Trauma Index ($0.62\%$).

### 2.3 Referral & Routing Engine (`backend/referral_engine.py`)
- **Geodesic Distance:** Haversine formula calculating spherical surface distance between GPS coordinates.
- **Siren Transit Time Calculation:** Urban Accra ambulance velocity modeled at an effective average of $32\text{ km/h}$ under emergency sirens ($1.85\text{ min/km}$) plus a base dispatch buffer ($2.5\text{ to }4.0\text{ minutes}$).
- **Composite Referral Scoring Formula:**
  $$\text{Score} = (W_{\text{bed}} \times S_{\text{bed}}) + (W_{\text{prox}} \times S_{\text{prox}}) + (W_{\text{spec}} \times S_{\text{spec}})$$
  - *Standard Care:* $W_{\text{bed}} = 0.45$, $W_{\text{prox}} = 0.35$, $W_{\text{spec}} = 0.20$.
  - *Critical Emergency:* $W_{\text{bed}} = 0.35$, $W_{\text{prox}} = 0.45$, $W_{\text{spec}} = 0.20$.
  - *Capacity Penalty:* Facilities with $\le 1$ free bed receive a $50\%$ penalty; facilities with 0 free beds are assigned an availability score of 0.

### 2.4 Mobile Frontend (`frontend/src/`)
- **Framework:** React 19 + Tailwind CSS + Lucide React icons + Leaflet Maps.
- **User Interface Design:** High-contrast, clean white canvas (`bg-white`) optimized for bright sunlight visibility inside ambulance cabs.
- **Map Components:** Classic Google Maps blue location marker with live radar beacon for vehicle position, classic red teardrop pin for destination, and high-visibility `#1a73e8` polyline route tracing.
- **Auto-Framing Bounds:** Dynamically fits the map view to enclose both the ambulance and target hospital simultaneously (`fitBounds`).
- **Emergency Deep Linking:** Direct URL bridge to native Google Maps turn-by-turn audio GPS (`https://www.google.com/maps/dir/?api=1&origin=...&destination=...`).

---

## 3. Hospital Connectivity & Live Data Ingestion

To go live in a production clinical environment, the platform must replace static JSON files with automated, multi-tiered data feeds from physical hospital wards. Because hospitals across Ghana have varying IT maturity levels, the system uses a **3-Tier Ingestion Strategy**:

```
                         ┌──────────────────────────────────────────────┐
                         │              billybed Platform               │
                         └──────────────────────▲───────────────────────┘
                                                │
         ┌──────────────────────────────┬───────┴──────────────────────┬──────────────────────────────┐
         │                              │                              │                              │
┌────────┴──────────────┐   ┌───────────┴──────────────┐   ┌───────────┴──────────────┐   ┌───────────┴──────────────┐
│    TIER 1: WARD PAD   │   │     TIER 2A: LHIMS API   │   │    TIER 2B: HL7 / FHIR   │   │     TIER 3: NAS CAD      │
│  Touchscreen Counter  │   │   (Ghana Lightwave EMR)  │   │   Direct Hospital EMR    │   │  Ambulance Dispatch Web  │
│  Nurses Tap (+1 / -1) │   │   Scheduled Webhook Sync │   │  ADT Event Feed (A01/03) │   │  Automated Reservation   │
└───────────────────────┘   └──────────────────────────┘   └──────────────────────────┘   └──────────────────────────┘
```

### 3.1 Tier 1: Zero-Friction Ward Bed Counter (Recommended Pilot)
For hospitals without automated bed-management modules in their Electronic Medical Records (EMR):
- **Deployment:** Dedicated 10-inch rugged Android tablets mounted at Nurse Stations and Triage Desks in ICU, Emergency, and Maternity wards.
- **Interface:** A Progressive Web App (PWA) with high-contrast, oversized physical buttons:
  - `[ +1 ADMISSION ]`
  - `[ -1 DISCHARGE / TRANSFER ]`
  - `[ HOLD FOR SANITIZATION ]`
- **Authentication:** 4-digit PIN per ward nurse or contactless NFC badge swipe.
- **Network Resilience:** Offline-first architecture using local `IndexedDB`. If the hospital Wi-Fi drops, actions are queued locally and automatically synced with exponential backoff once connectivity is restored.

### 3.2 Tier 2: EMR & LHIMS Integration (Ghana Lightwave System)
Ghana's Ministry of Health has implemented the **Lightwave Health Information Management System (LHIMS)** across multiple regional and district hospitals.

#### A. HL7 v2.x Ingestion Pipeline
Hospital Information Systems (HIS) emit standard Health Level Seven (HL7) messages over MLLP (Minimal Lower Layer Protocol) or secure HTTPS:
- **`ADT^A01` (Patient Admission):** Automatically decrements the available bed count in the assigned ward.
- **`ADT^A03` (Patient Discharge):** Flags the bed as `Pending Cleaning` (30-minute buffer) before returning it to the available pool.
- **`ADT^A02` (Patient Transfer):** Decrements target ward capacity and increments source ward capacity.

```python
# Production HL7 ADT Ingestion Listener Example
from fastapi import APIRouter, Header, HTTPException
import hl7

router = APIRouter(prefix="/api/ingest/hl7")

@router.post("/mllp-bridge")
async def process_hl7_adt(raw_payload: str, x_hospital_token: str = Header(None)):
    # Validate hospital authentication token
    hospital_id = verify_hospital_token(x_hospital_token)
    
    parsed = hl7.parse(raw_payload)
    message_type = str(parsed.segment('MSH')[9]) # e.g. ADT^A01
    ward_code = str(parsed.segment('PV1')[3][0])  # e.g. "ICU", "EMERG"
    
    if "A01" in message_type: # Admission
        await db.decrement_bed(hospital_id, ward_code)
    elif "A03" in message_type: # Discharge
        await db.increment_bed(hospital_id, ward_code)
    elif "A02" in message_type: # Transfer
        target_ward = str(parsed.segment('PV1')[3][0])
        await db.transfer_bed(hospital_id, source_ward=ward_code, target_ward=target_ward)
        
    return {"status": "ACK", "message": "HL7 Processed Successfully"}
```

#### B. FHIR R4 (Fast Healthcare Interoperability Resources) Integration
For modern hospital endpoints supporting FHIR:
- Poll or subscribe to the `Location` and `Encounter` resources:
  - Resource: `Location?type=bed&partof=Location/ward-icu`
  - Resource: `Encounter?status=in-progress`
- Bed availability is calculated as:
  $$\text{Free Beds} = \text{Total `Location` (operational)} - \text{Active `Encounter` (in-progress)}$$

### 3.3 Tier 3: National Ambulance Service (NAS 193) Integration
- Direct integration with NAS Command & Control Dispatch software via secure REST Webhooks.
- When an emergency operator answers a 193 call and assigns an ambulance, the system automatically checks the patient's condition, queries `billybed`, locks a target bed at the nearest capable hospital, and sends the GPS coordinates directly to the crew's tablet.

---

## 4. Production Database Architecture & Migration

The prototype's flat-file storage (`hospitals.json`, `bookings.json`) must be migrated to a production-grade relational database with spatial indexing.

### 4.1 Recommended Engine: PostgreSQL 16+ with PostGIS Extension
- **PostGIS:** Enables sub-millisecond spatial queries (e.g., `ST_DWithin` and `ST_Distance`) instead of calculating mathematical Haversine distances in Python application memory.
- **ACID Transactions:** Mandatory for preventing race conditions (preventing two ambulances from claiming the final ICU bed at the same instant).

### 4.2 Database Relational Schema

```sql
-- 1. Enable Spatial Extensions
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Hospitals Table
CREATE TABLE hospitals (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    short_name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL, -- 'Regional Referral', 'University Hospital', etc.
    phone VARCHAR(32) NOT NULL,
    emergency_contact VARCHAR(32) NOT NULL,
    address TEXT NOT NULL,
    location GEOGRAPHY(POINT, 4326) NOT NULL, -- GPS Coordinates (lat/lng)
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Spatial index for lightning-fast proximity queries
CREATE INDEX idx_hospitals_location ON hospitals USING GIST(location);

-- 3. Wards & Real-Time Capacity Table
CREATE TABLE wards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hospital_id VARCHAR(64) REFERENCES hospitals(id) ON DELETE CASCADE,
    ward_type VARCHAR(64) NOT NULL, -- 'ICU', 'Emergency', 'Pediatric', etc.
    total_beds INT NOT NULL CHECK (total_beds >= 0),
    occupied_beds INT NOT NULL CHECK (occupied_beds >= 0),
    reserved_beds INT NOT NULL DEFAULT 0 CHECK (reserved_beds >= 0),
    pending_cleaning_beds INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT chk_capacity CHECK (occupied_beds + reserved_beds + pending_cleaning_beds <= total_beds),
    UNIQUE(hospital_id, ward_type)
);

-- 4. Bed Reservations Table (Concurrency-Safe)
CREATE TABLE bed_reservations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reservation_code VARCHAR(16) UNIQUE NOT NULL, -- Human-friendly short code (e.g. "BED-8492")
    hospital_id VARCHAR(64) REFERENCES hospitals(id),
    ward_type VARCHAR(64) NOT NULL,
    ambulance_id VARCHAR(64) NOT NULL,
    medic_contact VARCHAR(32) NOT NULL,
    patient_condition TEXT,
    urgency VARCHAR(32) DEFAULT 'Urgent', -- 'Routine', 'Urgent', 'Critical'
    status VARCHAR(32) DEFAULT 'ACTIVE', -- 'ACTIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED'
    reserved_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    released_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_reservations_status ON bed_reservations(status, expires_at);
```

### 4.3 Atomic Reservation Lock (Preventing Double-Booking)
To eliminate race conditions when two ambulances attempt to reserve the last bed:

```sql
-- Safe Atomic Bed Reservation Transaction
BEGIN;

-- Lock the ward record for update to prevent concurrent race conditions
SELECT id, total_beds, occupied_beds, reserved_beds 
FROM wards 
WHERE hospital_id = 'gh-police' AND ward_type = 'ICU' 
FOR UPDATE;

-- Verify bed availability
-- (Available = Total - Occupied - Reserved)
DO $$
DECLARE
    avail INT;
BEGIN
    SELECT (total_beds - occupied_beds - reserved_beds) INTO avail
    FROM wards WHERE hospital_id = 'gh-police' AND ward_type = 'ICU';

    IF avail < 1 THEN
        RAISE EXCEPTION 'NO_BEDS_AVAILABLE: Target ward is fully saturated.';
    END IF;
END $$;

-- Increment reserved count
UPDATE wards 
SET reserved_beds = reserved_beds + 1, updated_at = NOW()
WHERE hospital_id = 'gh-police' AND ward_type = 'ICU';

-- Insert the reservation with a 45-minute TTL
INSERT INTO bed_reservations (
    reservation_code, hospital_id, ward_type, ambulance_id, 
    medic_contact, expires_at
) VALUES (
    'BED-7712', 'gh-police', 'ICU', 'NAS-AMB-04', 
    '+233244000000', NOW() + INTERVAL '45 minutes'
);

COMMIT;
```

---

## 5. Real-Time Telemetry & Event Synchronization

The current client polls the REST API. In a live emergency deployment with multiple ambulances moving concurrently across traffic, real-time push architecture is required.

### 5.1 Architecture: WebSockets + Redis Pub/Sub
- **Redis Cluster:** Acts as the high-throughput message broker.
- **WebSocket Gateway:** Broadcasts instantaneous bed-state changes to all listening clients (ambulances and hospital control rooms) in $< 50\text{ ms}$.

```
[ Nurse updates Ward Tablet ] 
            │
            ▼
[ POST /api/wards/update ]
            │
            ▼
[ PostgreSQL DB Updated ] ──► [ Publish to Redis: 'channel:accra-beds' ]
                                            │
                                            ▼
                           [ WebSocket Broadcast Hub (FastAPI) ]
                                            │
                    ┌───────────────────────┴───────────────────────┐
                    │                                               │
                    ▼                                               ▼
     [ Ambulance 01 Mobile Cockpit ]               [ Hospital Triage Dashboard ]
```

### 5.2 Client-Side Event Schema
When an ambulance reserves a bed, a WebSocket event is fired:

```json
{
  "event": "BED_RESERVED",
  "payload": {
    "reservation_id": "BED-7712",
    "hospital_id": "gh-police",
    "hospital_name": "Ghana Police Hospital",
    "ward": "ICU",
    "available_beds_remaining": 5,
    "timestamp": "2026-11-29T15:40:00Z",
    "inbound_eta_minutes": 3
  }
}
```

---

## 6. Telecommunications & Alerting Gateways

Internet connectivity in transit can fluctuate. The system must support multi-channel alerts to ensure both the receiving emergency ward and the ambulance crew remain synchronized.

### 6.1 Ghana Telco Integration (Hubtel / Africa's Talking / Twilio)
- **SMS Dispatch Gateway:** When a bed is reserved, an automated SMS is dispatched to:
  1. **Hospital ER In-Charge:** `ALERT: Inbound Ambulance NAS-AMB-04 en route to Police Hospital. Patient: Severe Respiratory Distress. Reserved: ICU Bed. ETA: 4 mins. Call Medic: 0244xxxxxx.`
  2. **Ambulance Medic:** `CONFIRMATION: ICU Bed #4 Reserved at Police Hospital. Target Code: BED-7712. Active for 45 mins. ER Direct: 0302777320.`
- **USSD Fallback (`*920*...#`):** For rural or low-connectivity zones where smartphones lose 4G data, medics can query bed availability via standard USSD:
  - Medic dials `*384*193#`
  - Screen prompts: `1. Emergency 2. ICU 3. Maternity`
  - Selects `2` -> Displays: `1. UGMC (12 free), 2. 37 Military (8 free), 3. Police Hosp (6 free)`
  - Selects `3` -> Confirms reservation and sends SMS directions.

---

## 7. Security, Privacy & Regulatory Compliance

Deploying clinical software in Ghana requires strict compliance with national healthcare and data privacy laws.

### 7.1 Ghana Data Protection Act 2012 (Act 843)
- **Data Minimization:** No unnecessary Personally Identifiable Information (PII) is transmitted over the air. Bed reservations use pseudo-anonymous tokens (e.g., `Patient: 45M / Trauma` rather than full name or national identification number until arrival).
- **Encryption Standards:**
  - In Transit: TLS 1.3 encryption across all API and WebSocket endpoints.
  - At Rest: AES-256 database column encryption for patient triage logs.
- **Audit Trails:** Every bed decrement, release, and reservation is stamped with the user ID, timestamp, and IP address for clinical auditability.

### 7.2 Role-Based Access Control (RBAC)

| Role | Permissions |
|---|---|
| **Paramedic / Ambulance Crew** | View nearby hospitals, view bed availability, create 45-min reservation locks, view route telematics. |
| **Ward Nurse / Triage Officer** | Update ward bed counts, acknowledge inbound ambulance, confirm bed check-in, release holds. |
| **Hospital Administrator** | Configure ward total capacities, view predictive forecast analytics, manage staff PINs. |
| **NAS 193 Command Operator** | System-wide bird's eye view, manual override, hospital diversion triggers. |

---

## 8. Go-Live Implementation Checklist

```markdown
- [ ] 1. DATABASE MIGRATION
      - Provision PostgreSQL 16 with PostGIS.
      - Execute relational schema migrations (`tables`, `indices`, `constraints`).
      - Migrate seed data from `hospitals.json` and historical admissions.

- [ ] 2. HOSPITAL ONBOARDING & HARDWARE
      - Procure and mount ruggedized Android tablets at triage desks across pilot facilities.
      - Deploy Ward Bed Counter PWA with PIN login and offline capability.
      - Conduct 2-hour orientation for charge nurses and triage officers.

- [ ] 3. TELECOM & MESSAGING SETUP
      - Register account with Ghanaian SMS Gateway (Hubtel / Africa's Talking).
      - Configure SMS templates and automated webhook triggers on reservation events.
      - Test SMS delivery speeds across MTN, Telecel, and AT networks.

- [ ] 4. EMERGENCY PROTOCOL VALIDATION
      - Run end-to-end simulation with National Ambulance Service (NAS).
      - Test simultaneous reservation stress tests (ensuring concurrency locks hold).
      - Verify OSRM street routing accuracy against actual Accra traffic choke points.

- [ ] 5. REGULATORY SIGN-OFF
      - Submit Data Protection Impact Assessment (DPIA) to Ghana Data Protection Commission.
      - Secure Ministry of Health / Ghana Health Service pilot authorization.
```
