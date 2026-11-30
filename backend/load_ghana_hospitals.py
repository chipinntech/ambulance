import os
import json

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")

GHANA_HOSPITALS = [
    {
        "id": "gh-kbth",
        "name": "Korle Bu Teaching Hospital (KBTH)",
        "type": "National Tertiary Referral & Teaching Hospital",
        "lat": 5.5374,
        "lng": -0.2274,
        "address": "Guggisberg Avenue, Korle Bu, Accra (GA-222-7974)",
        "phone": "+233 30 266 5401",
        "specialties": ["Trauma & Orthopedics", "Cardiothoracic (National Cardio Centre)", "Intensive Care", "Neurosurgery", "Pediatric Surgery"],
        "total_beds": 1800,
        "wards": {
            "ICU": {"total": 35, "occupied": 34, "staff_ratio": "1:1"}, # 34/35 occupied (No bed syndrome alert!)
            "Emergency": {"total": 60, "occupied": 59, "staff_ratio": "1:2"},
            "General Medicine": {"total": 450, "occupied": 420, "staff_ratio": "1:5"},
            "Pediatric": {"total": 120, "occupied": 112, "staff_ratio": "1:3"},
            "Surgical": {"total": 160, "occupied": 145, "staff_ratio": "1:4"},
            "Maternity": {"total": 110, "occupied": 102, "staff_ratio": "1:3"}
        },
        "country": "Ghana",
        "region": "Greater Accra"
    },
    {
        "id": "gh-ridge",
        "name": "Greater Accra Regional Hospital (Ridge Hospital)",
        "type": "Regional Referral Hospital & Major Trauma Centre",
        "lat": 5.5616,
        "lng": -0.1987,
        "address": "Castle Road, North Ridge, Accra (GA-052-7021)",
        "phone": "+233 30 222 8382",
        "specialties": ["Emergency Medicine", "Trauma Care", "Intensive Care", "Obstetrics & Gynecology", "Pediatrics"],
        "total_beds": 420,
        "wards": {
            "ICU": {"total": 24, "occupied": 24, "staff_ratio": "1:1"}, # 100% full (Zero ICU beds left)
            "Emergency": {"total": 42, "occupied": 41, "staff_ratio": "1:2"},
            "General Medicine": {"total": 150, "occupied": 138, "staff_ratio": "1:4"},
            "Pediatric": {"total": 45, "occupied": 39, "staff_ratio": "1:3"},
            "Surgical": {"total": 65, "occupied": 58, "staff_ratio": "1:3"},
            "Maternity": {"total": 50, "occupied": 46, "staff_ratio": "1:2"}
        },
        "country": "Ghana",
        "region": "Greater Accra"
    },
    {
        "id": "gh-ugmc",
        "name": "University of Ghana Medical Centre (UGMC)",
        "type": "Quaternary Academic Medical Center & Advanced Critical Care",
        "lat": 5.6323,
        "lng": -0.1861,
        "address": "Legon Bypass / Jubilee Link, University of Ghana, Legon (GA-337-6980)",
        "phone": "+233 30 255 0840",
        "specialties": ["Advanced Critical Care (Super ICU)", "Cardiology", "Emergency Trauma", "Pediatric ICU", "Minimally Invasive Surgery"],
        "total_beds": 650,
        "wards": {
            "ICU": {"total": 36, "occupied": 16, "staff_ratio": "1:1"}, # 20 ICU beds available! (Optimal Match)
            "Emergency": {"total": 45, "occupied": 26, "staff_ratio": "1:2"},
            "General Medicine": {"total": 210, "occupied": 128, "staff_ratio": "1:4"},
            "Pediatric": {"total": 60, "occupied": 32, "staff_ratio": "1:3"},
            "Surgical": {"total": 85, "occupied": 48, "staff_ratio": "1:3"},
            "Maternity": {"total": 45, "occupied": 22, "staff_ratio": "1:2"}
        },
        "country": "Ghana",
        "region": "Greater Accra"
    },
    {
        "id": "gh-37mil",
        "name": "37 Military Hospital",
        "type": "Military Base & Major National Emergency Referral Hospital",
        "lat": 5.5886,
        "lng": -0.1833,
        "address": "Liberation Road, Neghelli Barracks, Accra (GA-019-3737)",
        "phone": "+233 30 277 6111",
        "specialties": ["Disaster & Emergency Trauma", "Burn Unit", "Critical Care", "General Surgery", "Orthopedics"],
        "total_beds": 500,
        "wards": {
            "ICU": {"total": 22, "occupied": 12, "staff_ratio": "1:1"}, # 10 ICU beds available!
            "Emergency": {"total": 40, "occupied": 28, "staff_ratio": "1:2"},
            "General Medicine": {"total": 180, "occupied": 124, "staff_ratio": "1:4"},
            "Pediatric": {"total": 40, "occupied": 22, "staff_ratio": "1:3"},
            "Surgical": {"total": 70, "occupied": 46, "staff_ratio": "1:3"},
            "Maternity": {"total": 35, "occupied": 21, "staff_ratio": "1:2"}
        },
        "country": "Ghana",
        "region": "Greater Accra"
    },
    {
        "id": "gh-police",
        "name": "Ghana Police Hospital",
        "type": "Government Specialized & Acute Hospital",
        "lat": 5.5721,
        "lng": -0.1795,
        "address": "Cantonments Road, Danquah Circle, Cantonments, Accra (GA-035-1212)",
        "phone": "+233 30 277 3906",
        "specialties": ["Emergency Care", "Accident & Trauma", "General Medicine", "Public Health"],
        "total_beds": 140,
        "wards": {
            "ICU": {"total": 10, "occupied": 4, "staff_ratio": "1:1"}, # 6 beds available
            "Emergency": {"total": 20, "occupied": 11, "staff_ratio": "1:2"},
            "General Medicine": {"total": 55, "occupied": 33, "staff_ratio": "1:4"},
            "Pediatric": {"total": 15, "occupied": 8, "staff_ratio": "1:3"},
            "Surgical": {"total": 20, "occupied": 11, "staff_ratio": "1:3"},
            "Maternity": {"total": 12, "occupied": 6, "staff_ratio": "1:2"}
        },
        "country": "Ghana",
        "region": "Greater Accra"
    },
    {
        "id": "gh-lekma",
        "name": "LEKMA Hospital (Teshie-Nungua General)",
        "type": "Municipal General & Emergency Referral Hospital",
        "lat": 5.5976,
        "lng": -0.1085,
        "address": "Teshie Old Road, Ledzokuku-Krowor District, Accra (GZ-145-2020)",
        "phone": "+233 30 271 2345",
        "specialties": ["Maternal & Child Health", "General Medicine", "Emergency Ward", "Surgery"],
        "total_beds": 150,
        "wards": {
            "ICU": {"total": 12, "occupied": 5, "staff_ratio": "1:1"}, # 7 beds available
            "Emergency": {"total": 25, "occupied": 16, "staff_ratio": "1:2"},
            "General Medicine": {"total": 55, "occupied": 36, "staff_ratio": "1:4"},
            "Pediatric": {"total": 20, "occupied": 11, "staff_ratio": "1:3"},
            "Surgical": {"total": 18, "occupied": 10, "staff_ratio": "1:3"},
            "Maternity": {"total": 20, "occupied": 12, "staff_ratio": "1:2"}
        },
        "country": "Ghana",
        "region": "Greater Accra"
    },
    {
        "id": "gh-tema",
        "name": "Tema General Hospital",
        "type": "Metropolitan Referral & Harbor Emergency Hospital",
        "lat": 5.6742,
        "lng": -0.0125,
        "address": "Hospital Road, Community 9, Tema, Greater Accra (GT-048-9921)",
        "phone": "+233 30 330 2695",
        "specialties": ["Emergency & Industrial Trauma", "Neonatal Intensive Care", "Obstetrics", "General Medicine"],
        "total_beds": 320,
        "wards": {
            "ICU": {"total": 18, "occupied": 11, "staff_ratio": "1:1"}, # 7 beds free
            "Emergency": {"total": 35, "occupied": 24, "staff_ratio": "1:2"},
            "General Medicine": {"total": 120, "occupied": 82, "staff_ratio": "1:4"},
            "Pediatric": {"total": 45, "occupied": 28, "staff_ratio": "1:3"},
            "Surgical": {"total": 45, "occupied": 30, "staff_ratio": "1:3"},
            "Maternity": {"total": 35, "occupied": 23, "staff_ratio": "1:2"}
        },
        "country": "Ghana",
        "region": "Greater Accra"
    },
    # ----------------- ASHANTI REGION / KUMASI HOSPITALS -----------------
    {
        "id": "gh-kath",
        "name": "Komfo Anokye Teaching Hospital (KATH)",
        "type": "National Tertiary Teaching & Major Trauma Center",
        "lat": 6.6980,
        "lng": -1.6288,
        "address": "Bantama Road, Bantama, Kumasi (AK-039-2211)",
        "phone": "+233 32 202 2301",
        "specialties": ["Trauma & Orthopedics", "Advanced Intensive Care", "Cardiothoracic", "Pediatric Surgery", "Neurosurgery"],
        "total_beds": 1200,
        "wards": {
            "ICU": {"total": 28, "occupied": 27, "staff_ratio": "1:1"}, # 1 bed left! (Critical demand)
            "Emergency": {"total": 55, "occupied": 52, "staff_ratio": "1:2"},
            "General Medicine": {"total": 350, "occupied": 310, "staff_ratio": "1:5"},
            "Pediatric": {"total": 90, "occupied": 82, "staff_ratio": "1:3"},
            "Surgical": {"total": 120, "occupied": 105, "staff_ratio": "1:4"},
            "Maternity": {"total": 80, "occupied": 74, "staff_ratio": "1:3"}
        },
        "country": "Ghana",
        "region": "Ashanti"
    },
    {
        "id": "gh-knust",
        "name": "KNUST Hospital (Tech Medical Centre)",
        "type": "University & Regional Acute Referral Hospital",
        "lat": 6.6745,
        "lng": -1.5670,
        "address": "University Campus, Tech Junction, Kumasi (AK-484-9021)",
        "phone": "+233 32 206 0324",
        "specialties": ["Emergency Medicine", "Intensive Care", "Pediatrics", "General Surgery", "Cardiology"],
        "total_beds": 220,
        "wards": {
            "ICU": {"total": 14, "occupied": 6, "staff_ratio": "1:1"}, # 8 beds free! (Optimal match)
            "Emergency": {"total": 30, "occupied": 18, "staff_ratio": "1:2"},
            "General Medicine": {"total": 80, "occupied": 52, "staff_ratio": "1:4"},
            "Pediatric": {"total": 25, "occupied": 14, "staff_ratio": "1:3"},
            "Surgical": {"total": 35, "occupied": 21, "staff_ratio": "1:3"},
            "Maternity": {"total": 25, "occupied": 15, "staff_ratio": "1:2"}
        },
        "country": "Ghana",
        "region": "Ashanti"
    },
    {
        "id": "gh-ksouth",
        "name": "Kumasi South Hospital (Atonsu Agogo)",
        "type": "Metropolitan Referral & Emergency Hospital",
        "lat": 6.6575,
        "lng": -1.5954,
        "address": "Atonsu-Agogo Road, Asokwa Municipal, Kumasi (AK-231-1044)",
        "phone": "+233 32 202 8841",
        "specialties": ["Emergency Care", "Maternal Health", "General Medicine", "Pediatrics"],
        "total_beds": 180,
        "wards": {
            "ICU": {"total": 10, "occupied": 4, "staff_ratio": "1:1"}, # 6 beds free
            "Emergency": {"total": 25, "occupied": 15, "staff_ratio": "1:2"},
            "General Medicine": {"total": 65, "occupied": 42, "staff_ratio": "1:4"},
            "Pediatric": {"total": 20, "occupied": 11, "staff_ratio": "1:3"},
            "Surgical": {"total": 25, "occupied": 14, "staff_ratio": "1:3"},
            "Maternity": {"total": 25, "occupied": 16, "staff_ratio": "1:2"}
        },
        "country": "Ghana",
        "region": "Ashanti"
    },
    {
        "id": "gh-kwadaso-sda",
        "name": "SDA Hospital (Kwadaso)",
        "type": "Mission & Emergency Referral Hospital",
        "lat": 6.6853,
        "lng": -1.6580,
        "address": "Sunyani Road, Kwadaso, Kumasi (AK-112-4521)",
        "phone": "+233 32 205 0122",
        "specialties": ["Trauma & Orthopedics", "Emergency Ward", "Surgery", "Internal Medicine"],
        "total_beds": 160,
        "wards": {
            "ICU": {"total": 8, "occupied": 3, "staff_ratio": "1:1"}, # 5 beds free
            "Emergency": {"total": 22, "occupied": 14, "staff_ratio": "1:2"},
            "General Medicine": {"total": 60, "occupied": 39, "staff_ratio": "1:4"},
            "Pediatric": {"total": 18, "occupied": 9, "staff_ratio": "1:3"},
            "Surgical": {"total": 24, "occupied": 13, "staff_ratio": "1:3"},
            "Maternity": {"total": 18, "occupied": 10, "staff_ratio": "1:2"}
        },
        "country": "Ghana",
        "region": "Ashanti"
    },
    {
        "id": "gh-manhyia",
        "name": "Manhyia District Hospital",
        "type": "District Referral Hospital",
        "lat": 6.7088,
        "lng": -1.6145,
        "address": "Manhyia Palace Link, Manhyia, Kumasi (AK-014-7782)",
        "phone": "+233 32 202 4432",
        "specialties": ["Maternal & Child Health", "Emergency Care", "General Medicine"],
        "total_beds": 150,
        "wards": {
            "ICU": {"total": 8, "occupied": 5, "staff_ratio": "1:1"}, # 3 beds free
            "Emergency": {"total": 24, "occupied": 17, "staff_ratio": "1:2"},
            "General Medicine": {"total": 55, "occupied": 38, "staff_ratio": "1:4"},
            "Pediatric": {"total": 22, "occupied": 14, "staff_ratio": "1:3"},
            "Surgical": {"total": 18, "occupied": 11, "staff_ratio": "1:3"},
            "Maternity": {"total": 23, "occupied": 16, "staff_ratio": "1:2"}
        },
        "country": "Ghana",
        "region": "Ashanti"
    },
    {
        "id": "gh-suntreso",
        "name": "Suntreso Government Hospital",
        "type": "Municipal Acute & Emergency Hospital",
        "lat": 6.7025,
        "lng": -1.6435,
        "address": "Western Bypass, North Suntreso, Kumasi (AK-072-5501)",
        "phone": "+233 32 202 1290",
        "specialties": ["Emergency Care", "Pediatrics", "Maternity", "Surgery"],
        "total_beds": 140,
        "wards": {
            "ICU": {"total": 6, "occupied": 2, "staff_ratio": "1:1"}, # 4 beds free
            "Emergency": {"total": 20, "occupied": 12, "staff_ratio": "1:2"},
            "General Medicine": {"total": 50, "occupied": 32, "staff_ratio": "1:4"},
            "Pediatric": {"total": 16, "occupied": 8, "staff_ratio": "1:3"},
            "Surgical": {"total": 18, "occupied": 10, "staff_ratio": "1:3"},
            "Maternity": {"total": 20, "occupied": 12, "staff_ratio": "1:2"}
        },
        "country": "Ghana",
        "region": "Ashanti"
    },
    {
        "id": "gh-tafo",
        "name": "Tafo Municipal Hospital",
        "type": "Municipal General & Emergency Hospital",
        "lat": 6.7325,
        "lng": -1.6110,
        "address": "Mampong Road, Old Tafo, Kumasi (AK-311-8902)",
        "phone": "+233 32 203 1450",
        "specialties": ["Emergency Medicine", "General Surgery", "Maternity"],
        "total_beds": 130,
        "wards": {
            "ICU": {"total": 6, "occupied": 3, "staff_ratio": "1:1"}, # 3 beds free
            "Emergency": {"total": 18, "occupied": 11, "staff_ratio": "1:2"},
            "General Medicine": {"total": 45, "occupied": 28, "staff_ratio": "1:4"},
            "Pediatric": {"total": 15, "occupied": 7, "staff_ratio": "1:3"},
            "Surgical": {"total": 16, "occupied": 9, "staff_ratio": "1:3"},
            "Maternity": {"total": 18, "occupied": 11, "staff_ratio": "1:2"}
        },
        "country": "Ghana",
        "region": "Ashanti"
    }
]

def apply_ghana_hospitals():
    hosp_file = os.path.join(DATA_DIR, "hospitals.json")
    with open(hosp_file, "w", encoding="utf-8") as f:
        json.dump(GHANA_HOSPITALS, f, indent=2)
    print(f"[OK] Successfully applied {len(GHANA_HOSPITALS)} Ghana (Accra/Tema) hospitals to {hosp_file}")
    for h in GHANA_HOSPITALS:
        print(f"  * {h['name']} - ICU: {h['wards']['ICU']['occupied']}/{h['wards']['ICU']['total']} beds. GPS: ({h['lat']}, {h['lng']})")

if __name__ == "__main__":
    apply_ghana_hospitals()
