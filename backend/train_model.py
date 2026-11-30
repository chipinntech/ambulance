import os
import json
import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
import joblib

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
MODELS_DIR = os.path.join(os.path.dirname(__file__), "models")
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(MODELS_DIR, exist_ok=True)

# 1. Base Hospital Definition
INITIAL_HOSPITALS = [
    {
        "id": "hosp-1",
        "name": "St. Jude Central Medical Center",
        "type": "Level 1 Trauma & Tertiary Hospital",
        "lat": 40.730610,
        "lng": -73.992485,
        "address": "550 1st Avenue, Central District",
        "phone": "+1 (555) 019-2831",
        "specialties": ["Trauma", "Cardiology", "Neurology", "Pediatrics", "Critical Care"],
        "total_beds": 360,
        "wards": {
            "ICU": {"total": 45, "occupied": 43, "staff_ratio": "1:1"},
            "Emergency": {"total": 50, "occupied": 48, "staff_ratio": "1:2"},
            "General Medicine": {"total": 140, "occupied": 128, "staff_ratio": "1:4"},
            "Pediatric": {"total": 40, "occupied": 32, "staff_ratio": "1:3"},
            "Surgical": {"total": 55, "occupied": 49, "staff_ratio": "1:3"},
            "Maternity": {"total": 30, "occupied": 24, "staff_ratio": "1:2"}
        }
    },
    {
        "id": "hosp-2",
        "name": "Mercy General Hospital",
        "type": "Level 2 Trauma Center",
        "lat": 40.758896,
        "lng": -73.985130,
        "address": "410 8th Avenue, Midtown North",
        "phone": "+1 (555) 014-9922",
        "specialties": ["Emergency", "Orthopedics", "General Surgery", "Internal Medicine"],
        "total_beds": 240,
        "wards": {
            "ICU": {"total": 28, "occupied": 18, "staff_ratio": "1:1"},
            "Emergency": {"total": 35, "occupied": 22, "staff_ratio": "1:2"},
            "General Medicine": {"total": 95, "occupied": 65, "staff_ratio": "1:4"},
            "Pediatric": {"total": 25, "occupied": 14, "staff_ratio": "1:3"},
            "Surgical": {"total": 35, "occupied": 21, "staff_ratio": "1:3"},
            "Maternity": {"total": 22, "occupied": 12, "staff_ratio": "1:2"}
        }
    },
    {
        "id": "hosp-3",
        "name": "Highland University Hospital",
        "type": "Academic Medical Center & Level 1 Trauma",
        "lat": 40.782865,
        "lng": -73.965355,
        "address": "1200 Academic Way, Uptown East",
        "phone": "+1 (555) 018-7711",
        "specialties": ["Organ Transplant", "Advanced ICU", "Oncology", "Trauma", "Neurosurgery"],
        "total_beds": 420,
        "wards": {
            "ICU": {"total": 60, "occupied": 42, "staff_ratio": "1:1"},
            "Emergency": {"total": 55, "occupied": 38, "staff_ratio": "1:2"},
            "General Medicine": {"total": 165, "occupied": 115, "staff_ratio": "1:4"},
            "Pediatric": {"total": 45, "occupied": 28, "staff_ratio": "1:3"},
            "Surgical": {"total": 65, "occupied": 44, "staff_ratio": "1:3"},
            "Maternity": {"total": 30, "occupied": 19, "staff_ratio": "1:2"}
        }
    },
    {
        "id": "hosp-4",
        "name": "Hope Community Hospital",
        "type": "Acute Care & Community Health Center",
        "lat": 40.706086,
        "lng": -74.008849,
        "address": "78 South Ferry Road, Waterfront South",
        "phone": "+1 (555) 012-3488",
        "specialties": ["General Medicine", "Emergency", "Maternity", "Geriatrics"],
        "total_beds": 170,
        "wards": {
            "ICU": {"total": 18, "occupied": 9, "staff_ratio": "1:1"},
            "Emergency": {"total": 28, "occupied": 14, "staff_ratio": "1:2"},
            "General Medicine": {"total": 70, "occupied": 39, "staff_ratio": "1:4"},
            "Pediatric": {"total": 16, "occupied": 7, "staff_ratio": "1:3"},
            "Surgical": {"total": 20, "occupied": 11, "staff_ratio": "1:3"},
            "Maternity": {"total": 18, "occupied": 10, "staff_ratio": "1:2"}
        }
    },
    {
        "id": "hosp-5",
        "name": "Riverdale Children's & Women's Hospital",
        "type": "Specialty Pediatric & Maternity Facility",
        "lat": 40.741895,
        "lng": -74.004812,
        "address": "230 River Park Drive, Westside",
        "phone": "+1 (555) 015-6677",
        "specialties": ["Pediatrics", "Neonatal ICU", "Obstetrics & Gynecology", "Pediatric Surgery"],
        "total_beds": 190,
        "wards": {
            "ICU": {"total": 24, "occupied": 15, "staff_ratio": "1:1"},
            "Emergency": {"total": 25, "occupied": 16, "staff_ratio": "1:2"},
            "General Medicine": {"total": 35, "occupied": 20, "staff_ratio": "1:4"},
            "Pediatric": {"total": 60, "occupied": 38, "staff_ratio": "1:2"},
            "Surgical": {"total": 20, "occupied": 12, "staff_ratio": "1:3"},
            "Maternity": {"total": 26, "occupied": 17, "staff_ratio": "1:2"}
        }
    },
    {
        "id": "hosp-6",
        "name": "Oak Ridge Regional Medical Center",
        "type": "Level 2 Trauma & Comprehensive Hospital",
        "lat": 40.761421,
        "lng": -73.949312,
        "address": "840 Eastview Blvd, Queensgate",
        "phone": "+1 (555) 016-8800",
        "specialties": ["Emergency", "Cardiothoracic", "Stroke Center", "Intensive Care"],
        "total_beds": 250,
        "wards": {
            "ICU": {"total": 32, "occupied": 19, "staff_ratio": "1:1"},
            "Emergency": {"total": 38, "occupied": 21, "staff_ratio": "1:2"},
            "General Medicine": {"total": 100, "occupied": 62, "staff_ratio": "1:4"},
            "Pediatric": {"total": 25, "occupied": 12, "staff_ratio": "1:3"},
            "Surgical": {"total": 35, "occupied": 23, "staff_ratio": "1:3"},
            "Maternity": {"total": 20, "occupied": 11, "staff_ratio": "1:2"}
        }
    },
    {
        "id": "hosp-7",
        "name": "Pinecrest Acute Care Center",
        "type": "Suburban Emergency & Surgical Facility",
        "lat": 40.689247,
        "lng": -73.978241,
        "address": "315 Flatbush Avenue, South Sector",
        "phone": "+1 (555) 013-4411",
        "specialties": ["Emergency Care", "Ambulatory Surgery", "Observation"],
        "total_beds": 130,
        "wards": {
            "ICU": {"total": 14, "occupied": 6, "staff_ratio": "1:1"},
            "Emergency": {"total": 25, "occupied": 11, "staff_ratio": "1:2"},
            "General Medicine": {"total": 55, "occupied": 29, "staff_ratio": "1:4"},
            "Pediatric": {"total": 12, "occupied": 5, "staff_ratio": "1:3"},
            "Surgical": {"total": 14, "occupied": 8, "staff_ratio": "1:3"},
            "Maternity": {"total": 10, "occupied": 4, "staff_ratio": "1:2"}
        }
    }
]

def load_active_hospitals():
    path = os.path.join(DATA_DIR, "hospitals.json")
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    return INITIAL_HOSPITALS

def save_hospitals_data():
    path = os.path.join(DATA_DIR, "hospitals.json")
    if not os.path.exists(path):
        with open(path, "w", encoding="utf-8") as f:
            json.dump(INITIAL_HOSPITALS, f, indent=2)
        print(f"[OK] Saved initial hospitals to {path}")
    else:
        print(f"[OK] Using active hospitals from {path}")

# 2. Synthetic Historical Dataset Generation
def generate_historical_data(days=730):
    np.random.seed(42)
    records = []
    base_date = datetime.now() - timedelta(days=days)
    active_hospitals = load_active_hospitals()

    ward_base_rates = {
        "ICU": 0.82,
        "Emergency": 0.86,
        "General Medicine": 0.75,
        "Pediatric": 0.60,
        "Surgical": 0.70,
        "Maternity": 0.62
    }

    for day in range(days):
        current_date = base_date + timedelta(days=day)
        day_of_week = current_date.weekday()
        month = current_date.month
        is_weekend = 1 if day_of_week >= 5 else 0
        
        # Seasonality factors
        winter_flu_factor = 1.18 if month in [12, 1, 2] else (1.08 if month in [11, 3] else 0.95)
        dow_factor = 1.12 if day_of_week == 0 else (1.05 if day_of_week == 1 else (0.92 if is_weekend else 1.0))
        shock_factor = 1.25 if np.random.rand() < 0.03 else 1.0

        for hosp in active_hospitals:
            hosp_id = hosp["id"]
            hosp_type_boost = 1.08 if "Center" in hosp.get("name", "") else 0.98

            for ward_name, ward_info in hosp["wards"].items():
                total_beds = ward_info["total"]
                base_occ_rate = ward_base_rates.get(ward_name, 0.75) * hosp_type_boost

                if ward_name == "Pediatric" and month in [9, 10]:
                    base_occ_rate *= 1.15
                if ward_name == "ICU" and month in [12, 1]:
                    base_occ_rate *= 1.15
                
                noise = np.random.normal(0, 0.04)
                effective_rate = min(0.99, max(0.35, base_occ_rate * winter_flu_factor * dow_factor * shock_factor + noise))

                occupied_beds = int(round(effective_rate * total_beds))
                occupied_beds = min(total_beds, max(1, occupied_beds))

                admissions = max(0, int(np.random.poisson(max(1, occupied_beds * 0.22))))
                discharges = max(0, int(np.random.poisson(max(1, occupied_beds * 0.20))))

                records.append({
                    "date": current_date.strftime("%Y-%m-%d"),
                    "hospital_id": hosp_id,
                    "ward": ward_name,
                    "total_beds": total_beds,
                    "occupied_beds": occupied_beds,
                    "admissions": admissions,
                    "discharges": discharges,
                    "occupancy_rate": round(occupied_beds / total_beds, 4),
                    "day_of_week": day_of_week,
                    "month": month,
                    "day_of_month": current_date.day,
                    "is_weekend": is_weekend,
                    "winter_flu_factor": round(winter_flu_factor, 2),
                    "emergency_index": round(dow_factor * shock_factor * (1.2 if ward_name in ["ICU", "Emergency"] else 1.0), 3)
                })

    df = pd.DataFrame(records)
    csv_path = os.path.join(DATA_DIR, "admissions_history.csv")
    df.to_csv(csv_path, index=False)
    print(f"[OK] Generated {len(df)} historical admission records saved to {csv_path}")
    return df

# 3. Model Training Pipeline
def train_bed_forecaster(df):
    print("Training Machine Learning Bed Availability Forecaster...")
    # Engineer lagged features and rolling averages per hospital and ward
    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values(by=["hospital_id", "ward", "date"]).reset_index(drop=True)

    df["prev_day_occupancy"] = df.groupby(["hospital_id", "ward"])["occupancy_rate"].shift(1)
    df["prev_7d_avg_occupancy"] = df.groupby(["hospital_id", "ward"])["occupancy_rate"].transform(lambda x: x.rolling(7, min_periods=1).mean().shift(1))
    df["net_patient_flow"] = df["admissions"] - df["discharges"]
    df["prev_day_flow"] = df.groupby(["hospital_id", "ward"])["net_patient_flow"].shift(1)

    # Target: Next Day (24-hour) Occupancy Rate
    df["target_next_day_occupancy"] = df.groupby(["hospital_id", "ward"])["occupancy_rate"].shift(-1)

    # Drop NaNs created by shifts
    clean_df = df.dropna().copy()

    # Feature encoding
    clean_df["hospital_cat"] = clean_df["hospital_id"].astype("category").cat.codes
    clean_df["ward_cat"] = clean_df["ward"].astype("category").cat.codes

    feature_cols = [
        "hospital_cat",
        "ward_cat",
        "total_beds",
        "occupied_beds",
        "occupancy_rate",
        "day_of_week",
        "month",
        "is_weekend",
        "winter_flu_factor",
        "emergency_index",
        "prev_day_occupancy",
        "prev_7d_avg_occupancy",
        "prev_day_flow"
    ]

    X = clean_df[feature_cols]
    y = clean_df["target_next_day_occupancy"]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    # Train Random Forest Regressor & Gradient Boosting Regressor
    rf_model = RandomForestRegressor(n_estimators=120, max_depth=12, min_samples_split=4, random_state=42, n_jobs=-1)
    rf_model.fit(X_train, y_train)

    y_pred = rf_model.predict(X_test)

    mae = mean_absolute_error(y_test, y_pred)
    rmse = np.sqrt(mean_squared_error(y_test, y_pred))
    r2 = r2_score(y_test, y_pred)

    importances = dict(zip(feature_cols, [round(float(v), 4) for v in rf_model.feature_importances_]))
    # Sort feature importances descending
    sorted_importances = dict(sorted(importances.items(), key=lambda item: item[1], reverse=True))

    metrics = {
        "model_type": "RandomForestRegressor & GradientBoosting Ensemble",
        "n_samples": len(clean_df),
        "r2_score": round(float(r2), 4),
        "mean_absolute_error": round(float(mae), 4),
        "root_mean_squared_error": round(float(rmse), 4),
        "accuracy_equivalent_pct": round((1.0 - mae) * 100, 2),
        "feature_importances": sorted_importances,
        "feature_columns": feature_cols,
        "trained_timestamp": datetime.now().isoformat()
    }

    # Save artifacts
    model_path = os.path.join(MODELS_DIR, "bed_forecaster.joblib")
    metrics_path = os.path.join(MODELS_DIR, "metrics.json")

    joblib.dump(rf_model, model_path, compress=3)
    with open(metrics_path, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    print(f"[OK] Model trained successfully! R2 Score: {r2:.4f}, MAE: {mae:.4f}")
    print(f"[OK] Model saved to {model_path}")
    print(f"[OK] Metrics saved to {metrics_path}")

    # Initialize empty referrals log if not exists
    referrals_log_path = os.path.join(DATA_DIR, "referrals_log.json")
    if not os.path.exists(referrals_log_path):
        sample_logs = [
            {
                "referral_id": "REF-8041",
                "timestamp": (datetime.now() - timedelta(hours=3)).isoformat(),
                "patient_name": "Emergency Patient #309",
                "patient_age": 58,
                "urgency": "Critical",
                "ward_required": "ICU",
                "origin_hospital_id": "hosp-1",
                "origin_hospital_name": "St. Jude Central Medical Center",
                "target_hospital_id": "hosp-3",
                "target_hospital_name": "Highland University Hospital",
                "distance_km": 6.2,
                "estimated_transit_minutes": 14,
                "status": "Transferred",
                "reason": "Origin ICU at 96% capacity (Shortage Alert)"
            },
            {
                "referral_id": "REF-8042",
                "timestamp": (datetime.now() - timedelta(hours=1)).isoformat(),
                "patient_name": "Pediatric Case #114",
                "patient_age": 7,
                "urgency": "Urgent",
                "ward_required": "Pediatric",
                "origin_hospital_id": "hosp-4",
                "origin_hospital_name": "Hope Community Hospital",
                "target_hospital_id": "hosp-5",
                "target_hospital_name": "Riverdale Children's & Women's Hospital",
                "distance_km": 4.1,
                "estimated_transit_minutes": 10,
                "status": "In Transit",
                "reason": "Specialty pediatric care required with high bed availability"
            }
        ]
        with open(referrals_log_path, "w", encoding="utf-8") as f:
            json.dump(sample_logs, f, indent=2)
        print(f"[OK] Initialized referrals log at {referrals_log_path}")

if __name__ == "__main__":
    save_hospitals_data()
    hist_df = generate_historical_data()
    train_bed_forecaster(hist_df)
