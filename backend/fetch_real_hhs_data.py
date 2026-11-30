import urllib.request
import json
import os

url = "https://healthdata.gov/resource/uqq2-txqb.json?state=NY&$limit=50"
req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})

try:
    with urllib.request.urlopen(req, timeout=15) as response:
        records = json.loads(response.read().decode())
        print(f"Successfully fetched {len(records)} real hospital records from HealthData.gov!")
        
        valid_facilities = []
        for r in records:
            name = r.get("hospital_name")
            city = r.get("city")
            total_beds = float(r.get("inpatient_beds_7_day_avg") or 0)
            occupied_beds = float(r.get("inpatient_beds_used_7_day_avg") or 0)
            icu_total = float(r.get("total_staffed_adult_icu_beds_7_day_avg") or 0)
            icu_occupied = float(r.get("icu_beds_used_7_day_avg") or 0)
            ped_total = float(r.get("all_pediatric_inpatient_beds_7_day_avg") or 0)
            ped_occupied = float(r.get("all_pediatric_inpatient_bed_occupied_7_day_avg") or 0)
            geo = r.get("geocoded_hospital_address")

            if total_beds > 50 and geo and "coordinates" in geo:
                coords = geo["coordinates"] # [lng, lat]
                valid_facilities.append({
                    "hospital_name": name,
                    "city": city,
                    "address": r.get("address"),
                    "lat": coords[1],
                    "lng": coords[0],
                    "total_inpatient_beds": round(total_beds),
                    "occupied_inpatient_beds": round(occupied_beds),
                    "total_icu_beds": round(icu_total),
                    "occupied_icu_beds": round(icu_occupied),
                    "total_pediatric_beds": round(ped_total),
                    "occupied_pediatric_beds": round(ped_occupied),
                    "collection_week": r.get("collection_week")
                })

        print(f"Filtered {len(valid_facilities)} major hospitals with active ICU and GPS coordinates.")
        for vf in valid_facilities[:6]:
            print(f"- {vf['hospital_name']} ({vf['city']}): Inpatient {vf['occupied_inpatient_beds']}/{vf['total_inpatient_beds']} beds, ICU {vf['occupied_icu_beds']}/{vf['total_icu_beds']} beds. GPS: ({vf['lat']:.4f}, {vf['lng']:.4f})")

except Exception as e:
    print("Error:", e)
