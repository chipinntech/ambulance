const API_BASE = import.meta.env.VITE_API_BASE || "/api";

export async function fetchHospitals() {
  const res = await fetch(`${API_BASE}/hospitals`);
  if (!res.ok) throw new Error("Failed to fetch hospitals");
  return res.json();
}

export async function fetchHospitalForecast(hospitalId, wardName = "ICU", daysAhead = 7) {
  const res = await fetch(`${API_BASE}/hospitals/${hospitalId}/forecast?ward_name=${encodeURIComponent(wardName)}&days_ahead=${daysAhead}`);
  if (!res.ok) throw new Error("Failed to fetch forecast");
  return res.json();
}

export async function getReferralRecommendations({
  origin_hospital_id,
  ward_required,
  urgency = "Urgent",
  patient_condition = "Severe respiratory distress",
  patient_name = "Anonymous Patient",
  patient_age = 50
}) {
  const res = await fetch(`${API_BASE}/referrals/recommend`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      origin_hospital_id,
      ward_required,
      urgency,
      patient_condition,
      patient_name,
      patient_age
    })
  });
  if (!res.ok) throw new Error("Failed to get referral recommendations");
  return res.json();
}

export async function dispatchReferral(dispatchData) {
  const res = await fetch(`${API_BASE}/referrals/dispatch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dispatchData)
  });
  if (!res.ok) throw new Error("Failed to dispatch referral");
  return res.json();
}

export async function fetchReferralHistory() {
  const res = await fetch(`${API_BASE}/referrals/history`);
  if (!res.ok) throw new Error("Failed to fetch referral history");
  return res.json();
}

export async function updateBeds(hospitalId, wardName, occupiedBeds) {
  const res = await fetch(`${API_BASE}/hospitals/${hospitalId}/update-beds`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ward_name: wardName,
      occupied_beds: occupiedBeds
    })
  });
  if (!res.ok) throw new Error("Failed to update bed count");
  return res.json();
}

export async function fetchModelMetrics() {
  const res = await fetch(`${API_BASE}/analytics/model-info`);
  if (!res.ok) throw new Error("Failed to fetch model metrics");
  return res.json();
}

// Real Road Routing from OSRM
export async function fetchAmbulanceRoadRoute(originLat, originLng, destLat, destLng) {
  const res = await fetch(`${API_BASE}/routing/route?origin_lat=${originLat}&origin_lng=${originLng}&dest_lat=${destLat}&dest_lng=${destLng}`);
  if (!res.ok) throw new Error("Failed to fetch ambulance road route");
  return res.json();
}

// Emergency Bed Reservation & Holding
export async function createBedBooking(bookingData) {
  const res = await fetch(`${API_BASE}/bookings/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(bookingData)
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ detail: "Reservation failed" }));
    throw new Error(errorData.detail || "Failed to create bed reservation");
  }
  return res.json();
}

export async function fetchActiveBookings() {
  const res = await fetch(`${API_BASE}/bookings/active`);
  if (!res.ok) throw new Error("Failed to fetch active bookings");
  return res.json();
}

export async function releaseBedBooking(bookingId) {
  const res = await fetch(`${API_BASE}/bookings/${bookingId}/release`, {
    method: "POST"
  });
  if (!res.ok) throw new Error("Failed to release bed booking");
  return res.json();
}
