import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import { 
  Building2, 
  MapPin, 
  Navigation, 
  Bed, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Sparkles,
  ArrowRight,
  ExternalLink,
  Ambulance,
  Phone
} from "lucide-react";
import { fetchAmbulanceRoadRoute } from "../services/api";

// Auto-recenter map when active route changes
function MapRecenter({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || 13, { animate: true });
    }
  }, [center, zoom, map]);
  return null;
}

// Custom Marker Icons using L.divIcon
function createCustomIcon(status, isOrigin, isTarget, rank) {
  let bgColor = "#10b981"; // green
  let pulse = "";
  let label = "H";

  if (isOrigin) {
    bgColor = "#ef4444"; // red
    pulse = "animate-ping opacity-75";
    label = "ORIGIN";
  } else if (isTarget) {
    bgColor = "#2563eb"; // blue
    pulse = "animate-bounce";
    label = `#${rank || 1} REC`;
  } else if (status === "CRITICAL") {
    bgColor = "#dc2626";
    pulse = "animate-pulse";
  } else if (status === "WARNING") {
    bgColor = "#f59e0b";
  }

  const html = `
    <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;">
      ${pulse ? `<span style="position: absolute; width: 100%; height: 100%; border-radius: 50%; background-color: ${bgColor}; opacity: 0.4;" class="${pulse}"></span>` : ''}
      <div style="
        background-color: ${bgColor};
        color: white;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 11px;
        border: 2px solid white;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.25);
      ">
        ${isTarget ? '★' : (isOrigin ? '!' : 'H')}
      </div>
      ${(isOrigin || isTarget) ? `
        <span style="
          position: absolute;
          bottom: -18px;
          background: ${isOrigin ? '#dc2626' : '#1d4ed8'};
          color: white;
          padding: 1px 5px;
          border-radius: 4px;
          font-size: 9px;
          font-weight: 700;
          white-space: nowrap;
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        ">${label}</span>
      ` : ''}
    </div>
  `;

  return L.divIcon({
    html: html,
    className: "custom-leaflet-pin",
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -20]
  });
}

export default function HospitalMap({ 
  hospitals, 
  activeReferral, 
  onSelectHospitalForReferral, 
  onViewForecast,
  onOpenBookingModal
}) {
  const defaultCenter = hospitals && hospitals.length > 0 
    ? [hospitals[0].lat, hospitals[0].lng] 
    : [5.5616, -0.1987]; // Accra Castle Road / Ridge
  const [selectedWardFilter, setSelectedWardFilter] = useState("ICU");
  const [roadCoordinates, setRoadCoordinates] = useState(null);
  const [routingInfo, setRoutingInfo] = useState(null);
  const [routingLoading, setRoutingLoading] = useState(false);

  // Fetch real road turn-by-turn routing whenever referral is active
  useEffect(() => {
    if (activeReferral && activeReferral.origin_hospital && activeReferral.primary_recommendation) {
      loadRoadRoute();
    } else {
      setRoadCoordinates(null);
      setRoutingInfo(null);
    }
  }, [activeReferral]);

  async function loadRoadRoute() {
    const origin = activeReferral.origin_hospital;
    const dest = activeReferral.primary_recommendation;
    setRoutingLoading(true);
    try {
      const res = await fetchAmbulanceRoadRoute(origin.lat, origin.lng, dest.lat, dest.lng);
      setRoadCoordinates(res.coordinates);
      setRoutingInfo(res);
    } catch (e) {
      console.warn("Falling back to direct line:", e);
      setRoadCoordinates([
        [origin.lat, origin.lng],
        [dest.lat, dest.lng]
      ]);
    } finally {
      setRoutingLoading(false);
    }
  }

  // Fallback straight line
  const directLineCoords = activeReferral && activeReferral.origin_hospital && activeReferral.primary_recommendation ? [
    [activeReferral.origin_hospital.lat, activeReferral.origin_hospital.lng],
    [activeReferral.primary_recommendation.lat, activeReferral.primary_recommendation.lng]
  ] : null;

  const displayRoute = roadCoordinates || directLineCoords;

  const mapCenter = activeReferral && activeReferral.origin_hospital 
    ? [activeReferral.origin_hospital.lat, activeReferral.origin_hospital.lng]
    : defaultCenter;

  const targetHosp = activeReferral?.primary_recommendation;
  const externalGpsUrl = targetHosp 
    ? `https://www.google.com/maps/dir/?api=1&origin=${activeReferral.origin_hospital.lat},${activeReferral.origin_hospital.lng}&destination=${targetHosp.lat},${targetHosp.lng}`
    : "";

  return (
    <div className="space-y-4">
      {/* Map Control Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
            <MapPin className="w-5 h-5 text-blue-600" />
            <span>Interactive Hospital Network & Ambulance Referral Route Map</span>
          </h2>
          <p className="text-xs text-slate-500">
            Real street road routing (OSRM / OpenStreetMap), GPS hospital coordinates, and live bed holding.
          </p>
        </div>

        {/* Filter by Ward */}
        <div className="flex items-center space-x-3">
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
            Ward Focus:
          </label>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            {["ICU", "Emergency", "General Medicine", "Pediatric"].map((w) => (
              <button
                key={w}
                onClick={() => setSelectedWardFilter(w)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  selectedWardFilter === w
                    ? "bg-white text-blue-600 shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Active Referral HUD Banner with Real Road Route Metrics */}
      {activeReferral && activeReferral.primary_recommendation && (
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white p-4.5 rounded-2xl shadow-xl border border-blue-600 animate-fadeIn">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 rounded text-xs font-bold uppercase bg-amber-400 text-slate-900 flex items-center space-x-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ambulance Referral Road Corridor</span>
                </span>
                <span className="text-xs font-medium text-blue-100">
                  Ward: <strong className="text-white">{activeReferral.query.ward_required}</strong>
                </span>
                {routingInfo?.source && (
                  <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] bg-white/20 text-blue-100 font-mono">
                    {routingInfo.source}
                  </span>
                )}
              </div>
              <div className="flex items-center space-x-3 text-sm">
                <span className="font-semibold text-rose-200 flex items-center">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block mr-1.5 animate-pulse"></span>
                  {activeReferral.origin_hospital.name} ({activeReferral.origin_hospital.ward_available} beds left)
                </span>
                <ArrowRight className="w-4 h-4 text-blue-300" />
                <span className="font-semibold text-emerald-300 flex items-center">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block mr-1.5"></span>
                  {activeReferral.primary_recommendation.target_hospital_name} ({activeReferral.primary_recommendation.available_beds} beds free)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center space-x-4 bg-white/10 backdrop-blur-md px-4 py-2 rounded-xl border border-white/20">
                <div className="text-center">
                  <div className="text-[10px] text-blue-200 font-medium">Road Distance</div>
                  <div className="text-base font-bold text-white">
                    {routingInfo?.distance_km || activeReferral.primary_recommendation.distance_km} km
                  </div>
                </div>
                <div className="w-px h-8 bg-white/20"></div>
                <div className="text-center">
                  <div className="text-[10px] text-blue-200 font-medium">Ambulance ETA</div>
                  <div className="text-base font-bold text-amber-300">
                    {routingInfo?.duration_minutes || activeReferral.primary_recommendation.estimated_transit_minutes} mins
                  </div>
                </div>
                <div className="w-px h-8 bg-white/20"></div>
                <div className="text-center">
                  <div className="text-[10px] text-blue-200 font-medium">AI Match</div>
                  <div className="text-base font-bold text-emerald-300">{activeReferral.primary_recommendation.composite_score}%</div>
                </div>
              </div>

              {/* Direct GPS navigation link for ambulance drivers */}
              {externalGpsUrl && (
                <a
                  href={externalGpsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-emerald-500/20 transition-all"
                  title="Open live navigation in Google Maps"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Ambulance GPS</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Map Canvas */}
      <div className="relative h-[620px] rounded-2xl overflow-hidden border border-slate-200 shadow-md">
        <MapContainer
          center={defaultCenter}
          zoom={12}
          scrollWheelZoom={true}
          className="w-full h-full"
        >
          <MapRecenter center={mapCenter} zoom={activeReferral ? 13 : 12} />
          
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Render Real Road Turn-by-Turn Polyline */}
          {displayRoute && (
            <Polyline
              positions={displayRoute}
              color="#2563eb"
              weight={6}
              opacity={0.9}
            />
          )}

          {/* Render Hospital Pins */}
          {hospitals.map((hosp) => {
            const isOrigin = activeReferral?.origin_hospital?.id === hosp.id;
            const isTarget = activeReferral?.primary_recommendation?.target_hospital_id === hosp.id;
            const wardData = hosp.ward_breakdown?.[selectedWardFilter] || { total: 0, occupied: 0, available: 0 };
            const isWardCritical = wardData.occupancy_rate_pct >= 90;

            return (
              <Marker
                key={hosp.id}
                position={[hosp.lat, hosp.lng]}
                icon={createCustomIcon(
                  hosp.network_status, 
                  isOrigin, 
                  isTarget, 
                  activeReferral?.primary_recommendation?.target_hospital_id === hosp.id ? 1 : null
                )}
              >
                <Popup className="hospital-custom-popup min-w-[290px]">
                  <div className="p-1 space-y-2.5">
                    <div className="border-b border-slate-100 pb-2">
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          hosp.network_status === 'CRITICAL'
                            ? 'bg-red-100 text-red-700'
                            : (hosp.network_status === 'WARNING' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700')
                        }`}>
                          {hosp.network_status}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">GH-ID: {hosp.id}</span>
                      </div>
                      <h3 className="font-bold text-sm text-slate-900 mt-1 leading-snug">{hosp.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{hosp.address}</p>
                    </div>

                    {/* Overall Bed Stats */}
                    <div className="grid grid-cols-3 gap-1.5 text-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                      <div>
                        <div className="text-[10px] text-slate-400 font-medium">Total Beds</div>
                        <div className="text-sm font-bold text-slate-800">{hosp.total_capacity}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 font-medium">Occupied</div>
                        <div className="text-sm font-bold text-amber-600">{hosp.total_occupied}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 font-medium">Available</div>
                        <div className="text-sm font-bold text-emerald-600">{hosp.total_available}</div>
                      </div>
                    </div>

                    {/* Filtered Ward Stats */}
                    <div className="bg-blue-50/70 p-2 rounded-lg border border-blue-100 text-xs">
                      <div className="flex justify-between font-medium text-slate-700 mb-1">
                        <span>{selectedWardFilter} Capacity:</span>
                        <span className="font-bold text-blue-700">
                          {wardData.available} free / {wardData.total}
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isWardCritical ? "bg-red-500" : "bg-blue-600"
                          }`}
                          style={{ width: `${wardData.occupancy_rate_pct}%` }}
                        ></div>
                      </div>
                      <div className="text-right text-[10px] text-slate-500 mt-0.5">
                        {wardData.occupancy_rate_pct}% Occupied
                      </div>
                    </div>

                    {/* Actions in Popup */}
                    <div className="pt-1 flex flex-col space-y-1.5">
                      {/* Emergency Bed Booking Action */}
                      <button
                        onClick={() => onOpenBookingModal && onOpenBookingModal(hosp, selectedWardFilter)}
                        className="w-full py-1.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold rounded-md shadow-xs flex items-center justify-center space-x-1.5 transition-all"
                      >
                        <Bed className="w-3.5 h-3.5" />
                        <span>Reserve / Hold Bed Here</span>
                      </button>

                      <button
                        onClick={() => onSelectHospitalForReferral(hosp)}
                        className="w-full py-1.5 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md shadow-xs flex items-center justify-center space-x-1 transition-colors"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Find Referrals from Here</span>
                      </button>

                      <button
                        onClick={() => onViewForecast(hosp.id, selectedWardFilter)}
                        className="w-full py-1.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-md flex items-center justify-center space-x-1 transition-colors"
                      >
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        <span>View Bed Forecast</span>
                      </button>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>

        {/* Map Legend Overlay */}
        <div className="absolute bottom-5 left-5 bg-white/95 backdrop-blur-md p-3.5 rounded-xl border border-slate-200 shadow-md text-xs space-y-2 z-20">
          <div className="font-bold text-slate-900 border-b border-slate-100 pb-1">Map Indicators (Accra, GH)</div>
          <div className="flex items-center space-x-2">
            <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 border border-white shadow-xs"></span>
            <span className="text-slate-600">&lt; 82% Normal Bed Capacity</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-3.5 h-3.5 rounded-full bg-amber-500 border border-white shadow-xs"></span>
            <span className="text-slate-600">82% - 90% High Occupancy</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-3.5 h-3.5 rounded-full bg-red-600 border border-white shadow-xs"></span>
            <span className="text-slate-600">&gt; 90% No Bed Shortage (Referral Needed)</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-3.5 h-3.5 rounded-full bg-blue-600 border border-white shadow-xs"></span>
            <span className="text-slate-600">AI Recommended Alternative</span>
          </div>
        </div>
      </div>
    </div>
  );
}
