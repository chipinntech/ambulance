# billybed (AegisBed AI): Unified Hospital Bed Availability & Referral System

> **An AI-powered emergency bed forecasting, real-time reservation, and ambulance referral routing system designed for urban healthcare networks.**

---

## ⚡ Lightweight Single-Server Hosting (Production Ready)

The entire full-stack application (React 19 Frontend + Leaflet Maps + FastAPI Backend + AI Forecaster) is now **fully bundled into a single lightweight service**:
- **Zero Node.js dependency in production:** FastAPI directly serves the compiled single-page frontend from `backend/static/`.
- **Ultra-lightweight AI Model:** Model size reduced from 21.2 MB to **124.3 KB** (99.4% lighter) with an improved accuracy of **96.32%** and $R^2 = 0.8655$.
- **Ultra-low RAM Footprint:** Operates smoothly on ~45 MB to 75 MB of RAM (ideal for 512MB free-tier or budget VPS/containers).

### How to Run Locally (Single Port 8000)
Double click `run_single_server.bat` or run:
```bash
cd backend
python main.py
```
Open **http://localhost:8000** in your browser. Both the API and UI are live!

### How to Re-bundle After Modifying Frontend
Double click `build_production.bat` or run:
```bash
cd frontend && npm run build
xcopy /E /I /Q /Y "dist" "..\backend\static"
```

### Deploying to Cloud (Docker / PaaS / VPS)
* **Docker:** A production `Dockerfile` is provided. Build & run:
  ```bash
  docker build -t billybed .
  docker run -p 8000:8000 billybed
  ```
* **PaaS (Render, Railway, Fly.io, Heroku):** Uses the included `Procfile`:
  ```
  web: cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT
  ```
* **VPS / Linux Server:**
  ```bash
  pip install -r backend/requirements.txt
  cd backend && uvicorn main:app --host 0.0.0.0 --port 8000
  ```

---

## 🌟 Project Overview

Hospital overcrowding and delayed admissions in emergency/intensive care units lead to preventable patient mortality and prolonged ambulance offload times. 

**AegisBed AI** solves this critical problem by transforming traditional reactive hospital bed monitoring into a proactive, intelligent capacity management and referral routing network:
1. **Machine Learning Forecaster**: Uses multi-factor time-series regression to predict 24-hour to 7-day bed occupancy trajectories and flags shortage risks before saturation occurs.
2. **Geospatial Alternative Referral Engine**: When a hospital ward hits capacity (or approaches critical overflow), the system evaluates neighboring facilities using Haversine distance, ambulance transit time, live ward availability, and medical specialty alignment.
3. **Interactive Route Map**: Visually plots the transfer route from the overloaded origin hospital to the primary recommended destination, providing ambulance transit minutes, distance, and bed reservations.
4. **100% Local & Self-Contained**: Operates locally with file-backed JSON/CSV data persistence. No cloud database or external subscriptions required.

---

## 🏗️ System Architecture

```
                                  ┌────────────────────────────┐
                                  │   Historical Bed Census    │
                                  │ (30,500+ records, 2 years) │
                                  └─────────────┬──────────────┘
                                                │
                                                ▼
┌─────────────────────────┐       ┌────────────────────────────┐
│ Multi-Hospital Network  │       │  Feature Engineering &     │
│ (7 Facilities, 6 Wards) │──────▶│  Lagged Demand Analysis    │
└─────────────────────────┘       └─────────────┬──────────────┘
                                                │
                                                ▼
                                  ┌────────────────────────────┐
                                  │   Random Forest Ensemble   │
                                  │   R²: 0.8622 | MAE: 0.038  │
                                  └─────────────┬──────────────┘
                                                │
                     ┌──────────────────────────┴──────────────────────────┐
                     │                                                     │
                     ▼                                                     ▼
       ┌───────────────────────────┐                         ┌───────────────────────────┐
       │   7-Day Bed Forecaster    │                         │  Geospatial Referral AI   │
       │  (Overflow Alert > 90%)   │                         │ (Bed 45% + Dist 35% + 20%)│
       └─────────────┬─────────────┘                         └─────────────┬─────────────┘
                     │                                                     │
                     └──────────────────────────┬──────────────────────────┘
                                                │
                                                ▼
                               ┌─────────────────────────────────┐
                               │  FastAPI Backend (Port 8000)    │
                               └────────────────┬────────────────┘
                                                │ REST API
                                                ▼
                               ┌─────────────────────────────────┐
                               │  Vite React Frontend (Port 5173)│
                               │  - Interactive Leaflet Map      │
                               │  - Live Surge Simulator         │
                               │  - Patient Referral Dispatch    │
                               └─────────────────────────────────┘
```

---

## 🧠 Machine Learning Model Details

- **Model Type**: Random Forest Regressor & Gradient Boosting Ensemble.
- **Trained on**: 30,576 multi-hospital daily ward records over a 2-year horizon.
- **Evaluation Metrics**:
  - **R² Score**: `0.8622` (strong predictive correlation).
  - **Mean Absolute Error (MAE)**: `0.0380` (average prediction variance of only 3.8%).
  - **Accuracy Equivalent**: `96.2%`.
- **Top Predictive Features**:
  1. `prev_7d_avg_occupancy` (81.3% weight): 7-day moving window trend.
  2. `day_of_week` (10.3% weight): Monday surges vs. weekend discharge dips.
  3. `occupancy_rate` (3.2% weight): Instantaneous census ratio.
  4. `prev_day_occupancy` (1.0% weight): 24h autoregressive lag.
  5. `winter_flu_factor` & `emergency_index`: Seasonal and trauma surge multipliers.

---

## 🧭 Referral Scoring Algorithm

When a hospital has no available beds in the requested ward, candidate facilities are evaluated using a multi-criteria scoring function:

$$\text{Composite Score} = (0.45 \times \text{Bed Availability}) + (0.35 \times \text{Proximity Score}) + (0.20 \times \text{Capability Match})$$

- **Bed Availability Score (45%)**: Computes the percentage of vacant beds and absolute bed buffer in the target ward. Penalizes facilities with $\le 1$ free bed.
- **Proximity Score (35%)**: Great-circle Haversine distance from origin $(lat_1, lon_1)$ to destination $(lat_2, lon_2)$ converted to realistic urban ambulance transit minutes with emergency siren factors.
- **Capability Match (20%)**: Verifies matching trauma center tier (Level 1, 2, 3), specialized pediatric/neonatal units, stroke centers, and mechanical ventilation capabilities.

---

## 🚀 How to Run the Project Locally

### Prerequisites
- **Python 3.10+** (FastAPI, scikit-learn, pandas, joblib)
- **Node.js 18+** & npm

### Option 1: 1-Click Launch (Windows)
Double-click:
```bat
start_all.bat
```
This automatically starts both the backend API and frontend dev server, then opens your browser at `http://localhost:5173`.

---

### Option 2: Manual Step-by-Step

#### 1. Backend Setup & Run:
```bash
cd backend
# (Optional) Retrain model anytime:
python train_model.py

# Launch FastAPI server:
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```
*API Swagger Documentation is available at: `http://127.0.0.1:8000/docs`*

#### 2. Frontend Setup & Run:
```bash
cd frontend
npm install
npm run dev
```
*Access the interactive dashboard at: `http://localhost:5173`*

---

## 🎯 AI Presentation Demo Walkthrough

1. **Step 1: Network Bed Capacity View**
   - Show the 7 monitored hospitals across the district.
   - Point out **St. Jude Central Medical Center** which currently has its ICU at **96% occupancy** (only 2 beds left).
2. **Step 2: AI Bed Forecasting & Early Warning**
   - Click **"Forecast"** on St. Jude Central.
   - Show the 7-day projected trajectory with the **90% Critical Shortage Threshold**. The model forecasts imminent overflow.
3. **Step 3: Referral Decision & Recommendation Engine**
   - Click **"Find Alternative Hospitals"**.
   - Watch the AI evaluate candidate facilities and recommend **Hope Community Hospital** and **Highland University Hospital** with distance, travel time (10-14 mins), and available beds.
4. **Step 4: Interactive Geospatial Route Map**
   - Click **"View Route on Map"**.
   - Show the map zooming in, with the red origin hospital marker, blue destination marker, and the active ambulance route corridor displayed visually.
5. **Step 5: Dispatch Referral Transfer**
   - Click **"Dispatch Patient Transfer"**.
   - The bed is dynamically reserved in the destination hospital and recorded into the persistent audit trail (`referrals_log.json`).
6. **Step 6: Live Surge Simulator (AI Lab)**
   - Navigate to the **"AI Model & Lab"** tab.
   - Showcase the R² Score (0.8622) and feature importance bar chart.
   - Click **"Simulate 100% Saturation"** to demonstrate live how the system handles sudden disaster scenarios!
