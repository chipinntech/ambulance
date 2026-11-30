import math
from typing import List, Dict, Any, Optional

def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate the great circle distance between two points on the earth in kilometers.
    """
    R = 6371.0 # Earth's radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2.0) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2.0) ** 2)
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(R * c, 2)

def estimate_ambulance_transit_minutes(distance_km: float, urgency: str = "Urgent") -> int:
    """
    Estimates emergency ambulance transit time accounting for urban traffic, dispatch, and siren speed.
    """
    # Average urban ambulance speed ~ 32 km/h under sirens (0.53 km/min -> ~1.88 min/km)
    base_dispatch_min = 2.5 if urgency.lower() in ["critical", "emergency"] else 4.0
    transit = base_dispatch_min + (distance_km * 1.85)
    return max(3, int(round(transit)))

def evaluate_referral_candidates(
    origin_hospital: Dict[str, Any],
    all_hospitals: List[Dict[str, Any]],
    ward_required: str,
    urgency: str = "Urgent",
    patient_condition: Optional[str] = None
) -> List[Dict[str, Any]]:
    """
    Evaluates and ranks alternative hospitals when the origin hospital has no beds or is facing a shortage.
    Produces a composite AI referral score (0 - 100) combining bed capacity, proximity, and specialty alignment.
    """
    candidates = []
    origin_lat = origin_hospital["lat"]
    origin_lng = origin_hospital["lng"]
    origin_id = origin_hospital["id"]

    for hosp in all_hospitals:
        if hosp["id"] == origin_id:
            continue # Exclude current hospital

        hosp_wards = hosp.get("wards", {})
        if ward_required not in hosp_wards:
            continue # Target lacks required ward

        ward_info = hosp_wards[ward_required]
        total = ward_info["total"]
        occupied = ward_info["occupied"]
        available_beds = max(0, total - occupied)
        occ_rate = occupied / total if total > 0 else 1.0

        # Calculate geospatial distance & ETA
        dist_km = haversine_distance_km(origin_lat, origin_lng, hosp["lat"], hosp["lng"])
        transit_mins = estimate_ambulance_transit_minutes(dist_km, urgency)

        # 1. Bed Availability Score (0 - 100)
        # Higher available beds and lower occupancy percentage score higher
        # If available_beds == 0, score is 0
        if available_beds == 0:
            bed_score = 0.0
        else:
            free_pct = (available_beds / total) * 100
            # Bonus for absolute number of available beds
            abs_bonus = min(25.0, available_beds * 2.5)
            bed_score = min(100.0, (free_pct * 0.75) + abs_bonus)

        # 2. Proximity Score (0 - 100)
        # Max reasonable referral radius in urban area is ~20km.
        # 0 km = 100 score, 20 km = 10 score
        proximity_score = max(5.0, 100.0 - (dist_km * 4.5))

        # 3. Specialty / Capability Match (0 - 100)
        specialties = [s.lower() for s in hosp.get("specialties", [])]
        spec_score = 70.0 # Base match for having the ward
        if "trauma" in specialties and urgency.lower() == "critical":
            spec_score += 20.0
        if "pediatrics" in specialties and ward_required.lower() == "pediatric":
            spec_score += 25.0
        if "critical care" in specialties and ward_required.lower() == "icu":
            spec_score += 20.0
        if "obstetrics" in specialties and ward_required.lower() == "maternity":
            spec_score += 20.0
        if "Level 1" in hosp.get("type", ""):
            spec_score += 10.0
        spec_score = min(100.0, spec_score)

        # 4. Composite AI Recommendation Score
        # Urgent/Critical weighs proximity higher; Standard care weighs bed availability higher
        if urgency.lower() in ["critical", "emergency"]:
            composite_score = (bed_score * 0.35) + (proximity_score * 0.45) + (spec_score * 0.20)
        else:
            composite_score = (bed_score * 0.45) + (proximity_score * 0.35) + (spec_score * 0.20)

        # Penalize severely if available beds <= 1
        if available_beds <= 1:
            composite_score *= 0.5

        composite_score = round(min(99.4, max(10.0, composite_score)), 1)

        recommendation_tier = "Optimal Match" if composite_score >= 80 else ("Viable Alternative" if composite_score >= 60 else "Limited Capacity")

        candidates.append({
            "target_hospital_id": hosp["id"],
            "target_hospital_name": hosp["name"],
            "hospital_type": hosp["type"],
            "address": hosp["address"],
            "phone": hosp["phone"],
            "lat": hosp["lat"],
            "lng": hosp["lng"],
            "distance_km": dist_km,
            "estimated_transit_minutes": transit_mins,
            "ward_name": ward_required,
            "available_beds": available_beds,
            "total_beds_in_ward": total,
            "occupied_beds_in_ward": occupied,
            "occupancy_rate_pct": round(occ_rate * 100, 1),
            "specialties": hosp["specialties"],
            "bed_availability_score": round(bed_score, 1),
            "proximity_score": round(proximity_score, 1),
            "capability_score": round(spec_score, 1),
            "composite_score": composite_score,
            "recommendation_tier": recommendation_tier,
            "recommended_route": {
                "origin": [origin_lat, origin_lng],
                "destination": [hosp["lat"], hosp["lng"]],
                "distance_km": dist_km,
                "eta_mins": transit_mins
            }
        })

    # Sort descending by composite referral score
    candidates.sort(key=lambda x: x["composite_score"], reverse=True)

    # Tag rank
    for idx, c in enumerate(candidates):
        c["rank"] = idx + 1
        if idx == 0:
            c["is_primary_recommendation"] = True
        else:
            c["is_primary_recommendation"] = False

    return candidates
