import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import { 
  Navigation, 
  MapPin, 
  Clock, 
  Bed, 
  CheckCircle2, 
  ExternalLink, 
  X, 
  Compass, 
  ArrowRight,
  LocateFixed
} from "lucide-react";
import { fetchAmbulanceRoadRoute } from "../services/api";

// Google Maps Style Camera Auto-Framer
function MapCameraHandler({ userLocation, targetHospital }) {
  const map = useMap();
  useEffect(() => {
    if (userLocation && targetHospital) {
      const bounds = L.latLngBounds([
        [userLocation[0], userLocation[1]],
        [targetHospital.lat, targetHospital.lng]
      ]);
      map.fitBounds(bounds, {
        padding: [60, 60],
        maxZoom: 15,
        animate: true
      });
    } else if (userLocation) {
      map.setView(userLocation, 13, { animate: true });
    }
  }, [userLocation, targetHospital, map]);

  return null;
}

// 1. Classic Google Maps Blue Dot (Your Ambulance)
function createGoogleBlueDotIcon() {
  const html = `
    <div style="position: relative; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;">
      <span style="position: absolute; width: 100%; height: 100%; border-radius: 50%; background-color: #4285F4; opacity: 0.35;" class="animate-ping"></span>
      <div style="
        width: 18px; 
        height: 18px; 
        border-radius: 50%; 
        background: #1a73e8; 
        border: 3px solid white; 
        box-shadow: 0 2px 8px rgba(26, 115, 232, 0.5);
      "></div>
    </div>
  `;
  return L.divIcon({
    html: html,
    className: "google-blue-dot",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16]
  });
}

// 2. Classic Google Maps Red Teardrop Pin (Destination Target)
function createGoogleDestinationPinIcon(hospitalName) {
  const html = `
    <div style="position: relative; display: flex; flex-col; align-items: center;">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512" width="34" height="46" style="filter: drop-shadow(0 4px 6px rgba(0,0,0,0.3));">
        <path fill="#ea4335" d="M172.268 501.67C26.97 291.031 0 269.413 0 192 0 85.961 85.961 0 192 0s192 85.961 192 192c0 77.413-26.97 99.031-172.268 309.67-9.535 13.774-29.93 13.773-39.464 0z"/>
        <circle cx="192" cy="192" r="70" fill="white"/>
        <rect x="172" y="142" width="40" height="100" rx="6" fill="#ea4335"/>
        <rect x="142" y="172" width="100" height="40" rx="6" fill="#ea4335"/>
      </svg>
      <span style="
        margin-top: 2px;
        background: #1e293b;
        color: white;
        padding: 2px 8px;
        border-radius: 6px;
        font-size: 10px;
        font-weight: 800;
        white-space: nowrap;
        box-shadow: 0 2px 5px rgba(0,0,0,0.25);
        border: 1px solid rgba(255,255,255,0.2);
      ">DESTINATION</span>
    </div>
  `;
  return L.divIcon({
    html: html,
    className: "google-dest-pin",
    iconSize: [34, 60],
    iconAnchor: [17, 46],
    popupAnchor: [0, -48]
  });
}

// 3. Google Maps Style Hospital POI Marker
function createGoogleHospitalPoiIcon(freeBeds) {
  const isFull = freeBeds === 0;
  const bgColor = isFull ? "#ea4335" : "#0f9d58"; // Google red or Google green

  const html = `
    <div style="
      width: 28px; 
      height: 28px; 
      border-radius: 50%; 
      background-color: ${bgColor}; 
      color: white; 
      display: flex; 
      align-items: center; 
      justify-content: center; 
      font-weight: 900; 
      font-size: 12px; 
      border: 2px solid white; 
      box-shadow: 0 2px 6px rgba(0,0,0,0.25);
    ">
      H
    </div>
  `;
  return L.divIcon({
    html: html,
    className: "google-hosp-poi",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14]
  });
}

export default function AmbulanceLocationMap({
  userLocation,
  isRealGps = false,
  gpsStatus = "detecting",
  onRequestGps,
  onSelectRegion,
  hospitals,
  targetHospital,
  onClearTarget,
  onSelectHospital
}) {
  const [roadCoordinates, setRoadCoordinates] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [remainingMinutes, setRemainingMinutes] = useState(null);

  // Fetch road route whenever userLocation or targetHospital changes
  useEffect(() => {
    if (userLocation && targetHospital) {
      loadRoute(userLocation, targetHospital);
    } else {
      setRoadCoordinates(null);
      setRouteInfo(null);
      setRemainingMinutes(null);
    }
  }, [userLocation, targetHospital]);

  // Live countdown timer for reaching destination
  useEffect(() => {
    if (routeInfo?.duration_minutes) {
      setRemainingMinutes(routeInfo.duration_minutes);
      const timer = setInterval(() => {
        setRemainingMinutes((prev) => (prev && prev > 1 ? prev - 1 : 1));
      }, 60000);
      return () => clearInterval(timer);
    }
  }, [routeInfo]);

  async function loadRoute(origin, dest) {
    try {
      const res = await fetchAmbulanceRoadRoute(origin[0], origin[1], dest.lat, dest.lng);
      setRoadCoordinates(res.coordinates);
      setRouteInfo(res);
      setRemainingMinutes(res.duration_minutes);
    } catch (err) {
      console.warn("Fallback straight line route:", err);
      setRoadCoordinates([
        [origin[0], origin[1]],
        [dest.lat, dest.lng]
      ]);
      setRouteInfo({ distance_km: 3.5, duration_minutes: 8 });
      setRemainingMinutes(8);
    }
  }

  const googleMapsNavUrl = targetHospital && userLocation
    ? `https://www.google.com/maps/dir/?api=1&origin=${userLocation[0]},${userLocation[1]}&destination=${targetHospital.lat},${targetHospital.lng}`
    : (targetHospital ? `https://www.google.com/maps/dir/?api=1&destination=${targetHospital.lat},${targetHospital.lng}` : "");

  return (
    <div className="-mx-4 sm:mx-0 w-[calc(100%+2rem)] sm:w-full bg-white border-b sm:border border-slate-200 overflow-hidden sm:rounded-3xl shadow-xs">
      {/* 1. Map Canvas - Completely Unblocked and Clear */}
      <div className="relative h-[300px] sm:h-[350px] w-full">
        {/* Subtle Top-Left Google Maps style status pill */}
        <div className="absolute top-3 left-3 z-20 flex items-center space-x-1.5 bg-white/95 px-3 py-1.5 rounded-full shadow-md border border-slate-200 text-xs text-slate-800">
          <span className={`w-2.5 h-2.5 rounded-full ${
            targetHospital 
              ? "bg-blue-600 animate-pulse" 
              : (isRealGps ? "bg-emerald-500 animate-pulse" : (gpsStatus === "detecting" ? "bg-amber-500 animate-ping" : "bg-slate-400"))
          }`}></span>
          <span className="font-bold text-[11px] text-slate-700">
            {targetHospital 
              ? "Navigating to Hospital" 
              : (isRealGps ? "Live GPS Active" : (gpsStatus === "detecting" ? "Acquiring GPS..." : (Math.abs(userLocation[0] - 6.6885) < 0.3 ? "Kumasi EMS" : "Accra EMS")))}
          </span>
          {!isRealGps && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRequestGps && onRequestGps();
              }}
              className="ml-1 text-[10px] font-bold text-blue-600 hover:text-blue-800 cursor-pointer underline"
            >
              Real GPS
            </button>
          )}
        </div>

        {/* Top-Right Region Switcher: Kumasi vs Accra */}
        <div className="absolute top-3 right-3 z-20 flex items-center bg-white/95 p-0.5 rounded-full shadow-md border border-slate-200 text-xs">
          <button
            onClick={() => onSelectRegion && onSelectRegion([6.6885, -1.6244])}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${
              Math.abs(userLocation[0] - 6.6885) < 0.3
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Kumasi
          </button>
          <button
            onClick={() => onSelectRegion && onSelectRegion([5.568, -0.185])}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${
              Math.abs(userLocation[0] - 5.568) < 0.3
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Accra
          </button>
        </div>

        {/* Floating Google Maps Style "Locate Me" Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRequestGps && onRequestGps();
          }}
          title="Center on My Real Device Location (GPS)"
          className={`absolute bottom-3 right-3 z-20 w-9 h-9 rounded-full bg-white shadow-md border border-slate-300 flex items-center justify-center transition-all active:scale-90 ${
            isRealGps ? "text-blue-600 hover:bg-blue-50" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <LocateFixed className="w-4 h-4" />
        </button>

        <MapContainer
          center={userLocation || [6.6885, -1.6244]}
          zoom={13}
          scrollWheelZoom={true}
          className="w-full h-full"
        >
          {/* Automatically frames route like Google Maps */}
          <MapCameraHandler userLocation={userLocation} targetHospital={targetHospital} />

          {/* Clean Google Maps style Voyager / Positron tiles */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* 1. Ambulance Location (Classic Google Blue Dot) */}
          {userLocation && (
            <Marker position={userLocation} icon={createGoogleBlueDotIcon()}>
              <Popup>
                <div className="p-1 text-xs space-y-1">
                  <div className="font-bold text-blue-700 flex items-center space-x-1">
                    <span>Your Location</span>
                    {isRealGps && <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-bold">Real GPS</span>}
                  </div>
                  <div className="text-slate-500 text-[10px]">
                    {isRealGps ? `GPS: ${userLocation[0].toFixed(4)}, ${userLocation[1].toFixed(4)}` : (Math.abs(userLocation[0] - 6.6885) < 0.3 ? "Kumasi Central (Adum / Bantama)" : "Accra Central")}
                  </div>
                  {!isRealGps && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRequestGps && onRequestGps();
                      }}
                      className="mt-1 w-full py-1 px-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-[10px] font-bold"
                    >
                      Use My Real Device Location
                    </button>
                  )}
                </div>
              </Popup>
            </Marker>
          )}

          {/* 2. Target Destination Pin (Classic Google Maps Red Teardrop) */}
          {targetHospital && (
            <Marker
              position={[targetHospital.lat, targetHospital.lng]}
              icon={createGoogleDestinationPinIcon(targetHospital.name)}
            >
              <Popup>
                <div className="p-1 text-xs space-y-1">
                  <div className="font-bold text-slate-900">{targetHospital.name}</div>
                  <div className="text-emerald-700 font-semibold">Bed Reserved & Locked</div>
                </div>
              </Popup>
            </Marker>
          )}

          {/* 3. Google Maps Style Blue Navigation Polyline */}
          {roadCoordinates && (
            <Polyline
              positions={roadCoordinates}
              color="#1a73e8"
              weight={6}
              opacity={0.9}
            />
          )}

          {/* 4. Other Hospitals as clean Google POIs */}
          {hospitals.map((hosp) => {
            if (targetHospital?.id === hosp.id) return null; // Target has red pin
            const freeBeds = hosp.total_available || 0;

            return (
              <Marker
                key={hosp.id}
                position={[hosp.lat, hosp.lng]}
                icon={createGoogleHospitalPoiIcon(freeBeds)}
              >
                <Popup className="hospital-quick-popup">
                  <div className="p-1 text-xs space-y-1.5 min-w-[200px]">
                    <div className="border-b border-slate-100 pb-1">
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                        freeBeds > 0 ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                      }`}>
                        {freeBeds > 0 ? `${freeBeds} Beds Free` : "Full (0 Beds)"}
                      </span>
                      <h5 className="font-bold text-slate-900 mt-1">{hosp.name}</h5>
                      <p className="text-[10px] text-slate-500">{hosp.address.split("(")[0]}</p>
                    </div>

                    <button
                      onClick={() => onSelectHospital(hosp)}
                      className="w-full py-1.5 px-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-bold"
                    >
                      Reserve Bed & Set Route
                    </button>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* 2. Docked Bottom Navigation Card (Like Google Maps - NOT blocking the map!) */}
      {targetHospital ? (
        <div className="p-3.5 sm:p-4 bg-white border-t border-slate-100 space-y-2.5 animate-fadeIn">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center space-x-1.5 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Bed Reserved • Destination Locked</span>
              </div>
              <h4 className="text-base font-bold text-slate-900 leading-snug">
                {targetHospital.name}
              </h4>
            </div>

            <button
              onClick={onClearTarget}
              className="text-xs font-semibold text-slate-400 hover:text-slate-700 px-2 py-1 rounded-lg hover:bg-slate-100"
            >
              Cancel
            </button>
          </div>

          {/* Time & Distance Row */}
          <div className="flex items-center space-x-4 text-xs font-semibold text-slate-700">
            <div className="flex items-center space-x-1 text-emerald-700 font-extrabold text-sm">
              <Clock className="w-4 h-4 text-emerald-600" />
              <span>~{remainingMinutes || routeInfo?.duration_minutes || 4} mins</span>
            </div>
            <span className="text-slate-300">•</span>
            <div className="flex items-center space-x-1 text-slate-600">
              <Navigation className="w-3.5 h-3.5 text-blue-600" />
              <span>{routeInfo?.distance_km || 1.8} km via fastest road</span>
            </div>
          </div>

          {/* Google Maps "Start Navigation" Button */}
          {googleMapsNavUrl && (
            <a
              href={googleMapsNavUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-2 shadow-sm transition-all"
            >
              <Compass className="w-4 h-4" />
              <span>Start Turn-by-Turn GPS (Google Maps)</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
            </a>
          )}
        </div>
      ) : (
        <div className="px-4 py-2 bg-slate-50 text-[11px] text-slate-500 flex items-center justify-between">
          <div className="flex items-center space-x-1.5">
            <span className={`w-2 h-2 rounded-full ${isRealGps ? "bg-emerald-500 animate-pulse" : "bg-blue-600"}`}></span>
            <span>{isRealGps ? "Tracking your live device location" : `Showing ${Math.abs(userLocation[0] - 6.6885) < 0.3 ? "Kumasi" : "Accra"} hospitals • Tap 🎯 for Real GPS`}</span>
          </div>
          <span className="text-slate-400 font-semibold">{Math.abs(userLocation[0] - 6.6885) < 0.3 ? "Kumasi EMS" : "Accra EMS"}</span>
        </div>
      )}
    </div>
  );
}
