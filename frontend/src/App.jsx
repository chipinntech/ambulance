import React, { useState, useEffect, useRef } from "react";
import Navbar from "./components/Navbar";
import AmbulanceLocationMap from "./components/AmbulanceLocationMap";
import NearbyHospitalsList from "./components/NearbyHospitalsList";
import MobileReserveModal from "./components/MobileReserveModal";
import ForecastView from "./components/ForecastView";
import { fetchHospitals } from "./services/api";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

export default function App() {
  // Only 2 clean views: "dispatch" and "predictions"
  const [activeTab, setActiveTab] = useState("dispatch");
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // User / Ambulance Current Location (Default: Central Kumasi near Adum / Bantama)
  const [userLocation, setUserLocation] = useState([6.6885, -1.6244]);
  const [isRealGps, setIsRealGps] = useState(false);
  const [gpsStatus, setGpsStatus] = useState("detecting"); // "detecting", "active", "denied"
  const [targetHospital, setTargetHospital] = useState(null);
  const [activeReservation, setActiveReservation] = useState(null);

  // Mobile fast reservation modal
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [selectedHospitalForModal, setSelectedHospitalForModal] = useState(null);

  const mapTopRef = useRef(null);

  const handleSelectRegion = (coords) => {
    setUserLocation(coords);
    setIsRealGps(false);
  };

  const requestRealLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus("unsupported");
      return;
    }
    setGpsStatus("detecting");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        setIsRealGps(true);
        setGpsStatus("active");
      },
      (err) => {
        console.warn("Geolocation warning:", err.message);
        setGpsStatus("denied");
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0
      }
    );
  };

  useEffect(() => {
    loadHospitalData();
    requestRealLocation();

    // Live continuous watch
    let watchId = null;
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          setUserLocation([pos.coords.latitude, pos.coords.longitude]);
          setIsRealGps(true);
          setGpsStatus("active");
        },
        () => {},
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
      );
    }

    return () => {
      if (watchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, []);

  async function loadHospitalData() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchHospitals();
      setHospitals(data.hospitals || []);
    } catch (err) {
      console.error(err);
      setError("Unable to connect to backend API. Please make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  }

  // Handle Bed Reservation
  function handleInitiateReservation(hospital) {
    setSelectedHospitalForModal(hospital);
    setMobileModalOpen(true);
  }

  function handleReservationSuccess(hospital, booking) {
    setTargetHospital(hospital);
    setActiveReservation(booking);
    loadHospitalData();
    // Smooth scroll up to top map so the ambulance driver sees route & time left
    if (mapTopRef.current) {
      mapTopRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }

  function handleClearTarget() {
    setTargetHospital(null);
    setActiveReservation(null);
  }

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-slate-900">
      {/* 1. Sleek Minimal White Navbar: Brand billybed + 2-Tab Switcher */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onRefresh={loadHospitalData}
      />

      {/* 2. Main Content Area */}
      <main className="flex-1 w-full max-w-md sm:max-w-xl mx-auto px-4 py-4 space-y-4">
        {loading && hospitals.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <div className="w-9 h-9 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-500 font-medium text-xs">
              Loading billybed real-time bed network...
            </p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-800 p-5 rounded-2xl text-center space-y-2">
            <AlertTriangle className="w-6 h-6 text-red-600 mx-auto" />
            <h4 className="font-bold text-sm">Backend Service Offline</h4>
            <p className="text-xs text-red-600">{error}</p>
            <button
              onClick={loadHospitalData}
              className="mt-2 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold"
            >
              Retry Connection
            </button>
          </div>
        ) : (
          <>
            {/* VIEW 1: AMBULANCE DISPATCH (Clean Mobile-First Flow) */}
            {activeTab === "dispatch" && (
              <div className="space-y-4">
                {/* Scroll Target for Auto-Scroll */}
                <div ref={mapTopRef}></div>

                {/* Top Part: Live Map of Your Location + Target Navigation HUD */}
                <AmbulanceLocationMap
                  userLocation={userLocation}
                  isRealGps={isRealGps}
                  gpsStatus={gpsStatus}
                  onRequestGps={requestRealLocation}
                  onSelectRegion={handleSelectRegion}
                  hospitals={hospitals}
                  targetHospital={targetHospital}
                  reservationInfo={activeReservation}
                  onClearTarget={handleClearTarget}
                  onSelectHospital={(hosp) => handleInitiateReservation(hosp)}
                />

                {/* Target Locked Banner */}
                {targetHospital && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-950 p-3.5 rounded-2xl flex items-center justify-between gap-2 shadow-xs animate-fadeIn">
                    <div className="flex items-center space-x-2 text-xs">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      <div>
                        <span className="font-bold block">Bed Reserved at {targetHospital.name.split(" ")[0]}</span>
                        <span className="text-[11px] text-emerald-700">
                          Map above shows turn-by-turn road route to emergency bay
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={handleClearTarget}
                      className="px-2.5 py-1 bg-white border border-emerald-200 hover:bg-emerald-100 rounded-lg text-[10px] font-bold text-emerald-800"
                    >
                      Change
                    </button>
                  </div>
                )}

                {/* Under Map: Hospitals Near You (Top 4 + Red Demand Warning + Dropdown) */}
                <NearbyHospitalsList
                  hospitals={hospitals}
                  userLocation={userLocation}
                  targetHospital={targetHospital}
                  onInitiateReservation={handleInitiateReservation}
                  onSetTargetDirectly={(hosp) => setTargetHospital(hosp)}
                />
              </div>
            )}

            {/* VIEW 2: AI PREDICTIONS & DEMAND FORECAST */}
            {activeTab === "predictions" && (
              <div className="space-y-4 pt-1">
                <ForecastView
                  hospitals={hospitals}
                  initialHospitalId={targetHospital?.id || "gh-ridge"}
                  initialWard="ICU"
                  onTriggerReferral={(h, w) => {
                    handleInitiateReservation(h);
                  }}
                />
              </div>
            )}
          </>
        )}
      </main>

      {/* Mobile Streamlined 1-Tap Reservation Modal */}
      <MobileReserveModal
        isOpen={mobileModalOpen}
        onClose={() => setMobileModalOpen(false)}
        hospital={selectedHospitalForModal}
        initialWard="ICU"
        onReservationSuccess={handleReservationSuccess}
      />

      {/* Sleek Minimal Footer */}
      <footer className="bg-white border-t border-slate-100 py-3 text-center text-[11px] text-slate-400">
        <span className="font-bold text-slate-700">billybed</span> • Ambulance Rapid Referral & AI Bed Forecaster (Accra, GH)
      </footer>
    </div>
  );
}
