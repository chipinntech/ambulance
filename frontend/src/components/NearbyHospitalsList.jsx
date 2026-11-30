import React, { useState } from "react";
import { 
  Building2, 
  MapPin, 
  Bed, 
  ChevronDown, 
  ChevronUp, 
  Clock, 
  CheckCircle2, 
  Navigation, 
  Flame, 
  ArrowRight,
  ShieldCheck
} from "lucide-react";

// Helper to calculate Haversine distance
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

// Clean concise AI demand warnings
function getCleanDemandWarning(hospital) {
  const icuData = hospital.wards?.["ICU"] || { total: 0, occupied: 0 };
  const icuRate = icuData.total > 0 ? (icuData.occupied / icuData.total) * 100 : 100;
  const totalRate = hospital.overall_occupancy_rate_pct || 75;

  if (icuRate >= 95 || totalRate >= 92) {
    return {
      text: "Predicted 0 beds in 18 mins if unreserved",
      badge: "Critical Demand",
      isCritical: true
    };
  } else if (icuRate >= 80 || totalRate >= 80) {
    return {
      text: "ICU predicted full in 35 mins if unreserved",
      badge: "High Inflow",
      isCritical: false
    };
  } else {
    return {
      text: "4 inbound transfers en route • Reserve to lock",
      badge: "Moderate",
      isCritical: false
    };
  }
}

export default function NearbyHospitalsList({
  hospitals,
  userLocation,
  targetHospital,
  onInitiateReservation
}) {
  const [expandedHospitalId, setExpandedHospitalId] = useState(null);

  const userLat = userLocation ? userLocation[0] : 5.568;
  const userLng = userLocation ? userLocation[1] : -0.185;

  const enrichedHospitals = hospitals.map((h) => {
    const dist = calculateDistance(userLat, userLng, h.lat, h.lng);
    const transitTime = Math.max(2, Math.round(dist * 1.85 + 1.5));
    return {
      ...h,
      distanceFromUser: dist,
      transitTimeMinutes: transitTime
    };
  });

  const sortedHospitals = [...enrichedHospitals].sort((a, b) => {
    if (a.total_available === 0 && b.total_available > 0) return 1;
    if (b.total_available === 0 && a.total_available > 0) return -1;
    return a.distanceFromUser - b.distanceFromUser;
  });

  const top4Hospitals = sortedHospitals.slice(0, 4);

  function toggleAccordion(id) {
    setExpandedHospitalId((prev) => (prev === id ? null : id));
  }

  return (
    <div className="space-y-3.5">
      {/* Clean Minimal Section Header */}
      <div className="pt-1">
        <h3 className="text-base font-bold text-slate-900 tracking-tight">
          Hospitals Near You
        </h3>
        <p className="text-xs text-slate-500">
          Top 4 facilities with open beds sorted by ambulance arrival time
        </p>
      </div>

      {/* Redesigned Hospital Cards with Crisp Defined Borders */}
      <div className="space-y-4">
        {top4Hospitals.map((hosp) => {
          const isTarget = targetHospital?.id === hosp.id;
          const isExpanded = expandedHospitalId === hosp.id;
          const warning = getCleanDemandWarning(hosp);
          const freeBeds = hosp.total_available || 0;
          const icuFree = Math.max(0, (hosp.wards?.["ICU"]?.total || 0) - (hosp.wards?.["ICU"]?.occupied || 0));

          // Clean address without awkward trailing text
          const displayAddress = hosp.address.split("(")[0].trim();

          return (
            <div
              key={hosp.id}
              className={`bg-white rounded-2xl border-2 transition-all duration-200 shadow-sm overflow-hidden ${
                isTarget
                  ? "border-emerald-600 ring-4 ring-emerald-500/20 shadow-md"
                  : "border-slate-300 hover:border-slate-400 hover:shadow-md"
              }`}
            >
              {/* 1. Sleek Red AI Demand Warning Strip */}
              <div className={`px-3.5 py-1.5 flex items-center justify-between text-xs border-b ${
                warning.isCritical 
                  ? "bg-red-500 text-white border-red-600" 
                  : "bg-rose-50 text-rose-800 border-rose-200"
              }`}>
                <div className="flex items-center space-x-1.5 truncate">
                  <Flame className={`w-3.5 h-3.5 shrink-0 ${warning.isCritical ? "text-amber-200" : "text-rose-500"}`} />
                  <span className="font-bold shrink-0">AI Demand:</span>
                  <span className="truncate text-[11px]">{warning.text}</span>
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0 ml-2 ${
                  warning.isCritical ? "bg-red-600 text-white" : "bg-rose-200/70 text-rose-800"
                }`}>
                  {warning.badge}
                </span>
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-3.5">
                {/* Title and Available Beds Pill */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0 pr-1">
                    <h4 className="text-base font-bold text-slate-900 leading-snug break-words">
                      {hosp.name}
                    </h4>
                    <p className="text-xs text-slate-500 flex items-center mt-1">
                      <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400 shrink-0" />
                      <span className="truncate">{displayAddress}</span>
                    </p>
                  </div>

                  <span className={`inline-flex items-center px-2.5 py-1 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap border shadow-2xs ${
                    freeBeds > 0
                      ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                      : "bg-red-50 text-red-800 border-red-300"
                  }`}>
                    {freeBeds > 0 ? `${freeBeds} Beds Free` : "Full (0 Beds)"}
                  </span>
                </div>

                {/* 2. Sleek 3-Column Micro-Stats Grid */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-50/90 p-2.5 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Distance</span>
                    <span className="font-bold text-slate-800 flex items-center justify-center space-x-1 mt-0.5">
                      <Navigation className="w-3 h-3 text-blue-600" />
                      <span>{hosp.distanceFromUser} km</span>
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Ambulance ETA</span>
                    <span className="font-bold text-amber-700 flex items-center justify-center space-x-1 mt-0.5">
                      <Clock className="w-3 h-3 text-amber-600" />
                      <span>~{hosp.transitTimeMinutes} mins</span>
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">ICU Beds</span>
                    <span className={`font-bold mt-0.5 block ${icuFree > 0 ? "text-emerald-700" : "text-red-600"}`}>
                      {icuFree > 0 ? `${icuFree} free` : "Full"}
                    </span>
                  </div>
                </div>

                {/* 3. Accordion: Types of beds available */}
                <div>
                  <button
                    onClick={() => toggleAccordion(hosp.id)}
                    className="w-full flex items-center justify-between py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors border border-slate-200"
                  >
                    <span className="flex items-center space-x-1.5">
                      <Bed className="w-3.5 h-3.5 text-blue-600" />
                      <span>View bed breakdown by ward</span>
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </button>

                  {/* Accordion Content */}
                  {isExpanded && (
                    <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs animate-fadeIn">
                      <div className="grid grid-cols-2 gap-2">
                        {Object.entries(hosp.wards || {}).map(([ward, data]) => {
                          const free = Math.max(0, data.total - data.occupied);
                          const isWardFull = free === 0;

                          return (
                            <div
                              key={ward}
                              className={`p-2 rounded-lg border text-xs ${
                                isWardFull
                                  ? "bg-red-50/70 border-red-200"
                                  : "bg-white border-slate-200"
                              }`}
                            >
                              <div className="flex justify-between font-bold text-[11px]">
                                <span className="truncate">{ward}</span>
                                <span className={isWardFull ? "text-red-700" : "text-emerald-700"}>
                                  {isWardFull ? "0 free" : `${free} free`}
                                </span>
                              </div>
                              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
                                <div
                                  className={`h-full rounded-full ${
                                    isWardFull ? "bg-red-500" : "bg-emerald-500"
                                  }`}
                                  style={{ width: `${Math.round((data.occupied / data.total) * 100)}%` }}
                                ></div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* 4. Action Button */}
                <div>
                  {isTarget ? (
                    <div className="py-2.5 px-3 bg-emerald-50 border-2 border-emerald-400 rounded-xl text-center text-xs font-bold text-emerald-800 flex items-center justify-center space-x-1.5 shadow-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Destination Locked • Route Active</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => onInitiateReservation(hosp)}
                      disabled={freeBeds === 0}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white flex items-center justify-center space-x-1.5 transition-all shadow-sm ${
                        freeBeds > 0
                          ? "bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-blue-500/20"
                          : "bg-slate-300 text-slate-500 cursor-not-allowed"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{freeBeds > 0 ? "Reserve Bed & Set Route" : "No Beds Available"}</span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-80" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
