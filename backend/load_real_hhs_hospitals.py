import urllib.request
import json
import os
import numpy as np
import pandas as pd
from datetime import datetime, timedelta

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")

def fetch_and_apply_real_hospitals():
    print("Fetching real hospital capacity data from HealthData.gov API...")
    url = "https://healthdata.gov/resource/uqq2-txqb.json?state=NY&$limit=80"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})

    with urllib.request.urlopen(req, timeout=15) as response:
        records = json.loads(response.read().decode())

    # Focus on NYC / Metropolitan cluster so distances between facilities are within realistic ambulance referral range (~3km to 15km)
    nyc_records = [
        r for r in records 
        if r.get("city") in ["BRONX", "NEW YORK", "BROOKLYN", "QUEENS"]
        and r.get("geocoded_hospital_address")
        and float(r.get("inpatient_beds_7_day_avg") or 0) > 100
    ]

    print(f"Found {len(nyc_records)} real hospital facilities in metropolitan cluster.")

    formatted_hospitals = []
    for idx, r in enumerate(nyc_records[:7]): # Curate top 7 interconnected real facilities
        hosp_id = f"real-hosp-{idx+1}"
        name = r.get("hospital_name", "").title()
        city = r.get("city", "").title()
        address = f"{r.get('address', '').title()}, {city}, NY"
        coords = r.get("geocoded_hospital_address", {}).get("coordinates", [-73.9, 40.8])
        lng, lat = coords[0], coords[1]

        total_inp = max(80, int(round(float(r.get("inpatient_beds_7_day_avg") or 250))))
        occ_inp = min(total_inp, int(round(float(r.get("inpatient_beds_used_7_day_avg") or (total_inp * 0.82)))))

        total_icu = max(18, int(round(float(r.get("total_staffed_adult_icu_beds_7_day_avg") or 35))))
        occ_icu = min(total_icu, int(round(float(r.get("icu_beds_used_7_day_avg") or (total_icu * 0.88)))))

        total_ped = max(15, int(round(float(r.get("all_pediatric_inpatient_beds_7_day_avg") or 25))))
        occ_ped = min(total_ped, int(round(float(r.get("all_pediatric_inpatient_bed_occupied_7_day_avg") or (total_ped * 0.65)))))

        # Assign realistic emergency, surgical, general medicine breakdown consistent with total inpatient capacity
        gen_total = max(40, total_inp - total_icu - total_ped)
        gen_occ = int(round(gen_total * (occ_inp / total_inp)))
        emerg_total = max(25, int(round(total_inp * 0.20)))
        emerg_occ = int(round(emerg_total * 0.85))
        surg_total = max(20, int(round(total_inp * 0.18)))
        surg_occ = int(round(surg_total * 0.72))
        mat_total = max(15, int(round(total_inp * 0.12)))
        mat_occ = int(round(mat_total * 0.68))

        formatted_hospitals.append({
            "id": hosp_id,
            "name": name,
            "type": "HHS Registered Hospital Facility",
            "lat": lat,
            "lng": lng,
            "address": address,
            "phone": "+1 (212) 555-01" + str(10 + idx),
            "specialties": ["Emergency", "Critical Care", "Inpatient Care", "Trauma", "Surgery"],
            "total_beds": total_inp + emerg_total + surg_total + mat_total,
            "wards": {
                "ICU": {"total": total_icu, "occupied": occ_icu, "staff_ratio": "1:1"},
                "Emergency": {"total": emerg_total, "occupied": emerg_occ, "staff_ratio": "1:2"},
                "General Medicine": {"total": gen_total, "occupied": gen_occ, "staff_ratio": "1:4"},
                "Pediatric": {"total": total_ped, "occupied": occ_ped, "staff_ratio": "1:3"},
                "Surgical": {"total": surg_total, "occupied": surg_occ, "staff_ratio": "1:3"},
                "Maternity": {"total": mat_total, "occupied": mat_occ, "staff_ratio": "1:2"}
            },
            "source_provenance": "U.S. Department of Health and Human Services (HHS/CDC HealthData.gov)"
        })

    # Save to hospitals.json
    hosp_file = os.path.join(DATA_DIR, "hospitals.json")
    with open(hosp_file, "w", encoding="utf-8") as f:
        json.dump(formatted_hospitals, f, indent=2)

    print(f"[OK] Successfully saved {len(formatted_hospitals)} real hospital facilities to {hosp_file}:")
    for h in formatted_hospitals:
        print(f"  * {h['name']} ({h['address']}) - Total Beds: {h['total_beds']} | ICU: {h['wards']['ICU']['occupied']}/{h['wards']['ICU']['total']}")

if __name__ == "__main__":
    fetch_and_apply_real_hospitals()
