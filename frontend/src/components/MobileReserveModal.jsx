import React, { useState } from "react";
import { 
  Bed, 
  X, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Navigation, 
  Ambulance, 
  ArrowRight,
  ShieldCheck,
  Flame
} from "lucide-react";
import { createBedBooking } from "../services/api";

export default function MobileReserveModal({
  isOpen,
  onClose,
  hospital,
  initialWard = "ICU",
  onReservationSuccess
}) {
  if (!isOpen || !hospital) return null;

  const [wardName, setWardName] = useState(initialWard);
  const [patientName, setPatientName] = useState("Emergency Inbound Patient");
  const [patientAge, setPatientAge] = useState(48);
  const [urgency, setUrgency] = useState("Critical");
  const [ambulanceCallsign, setAmbulanceCallsign] = useState("NAS Ambulance #12");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const wardData = hospital.wards?.[wardName] || { total: 0, occupied: 0 };
  const freeBeds = Math.max(0, wardData.total - wardData.occupied);

  async function handleConfirmReservation(e) {
    e.preventDefault();
    if (freeBeds <= 0) {
      setError(`Cannot reserve: ${hospital.name} has 0 available beds in ${wardName}. Please pick another ward or facility.`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await createBedBooking({
        hospital_id: hospital.id,
        ward_name: wardName,
        patient_name: patientName,
        patient_age: Number(patientAge),
        urgency: urgency,
        ambulance_callsign: ambulanceCallsign,
        clinical_notes: `Mobile fast reserve - Inbound ambulance heading to ${hospital.name}`,
        reserved_by: "Ambulance Crew (billybed app)"
      });

      onReservationSuccess(hospital, res.booking);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to complete reservation.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-slideUp">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white p-4 sm:p-5 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-white/15 rounded-xl">
              <Ambulance className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-blue-200 block">
                Ambulance Dispatch • billybed
              </span>
              <h3 className="text-base font-black text-white leading-tight">
                Reserve Bed at {hospital.name}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleConfirmReservation} className="p-5 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-700 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* AI Urgent Warning Callout */}
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 text-xs text-rose-800 space-y-1">
            <div className="flex items-center space-x-1.5 font-bold text-rose-900">
              <Flame className="w-4 h-4 text-rose-600" />
              <span>Locking Bed Prevents Emergency Turnaway</span>
            </div>
            <p className="text-[11px] text-rose-700 leading-relaxed">
              Reserving this bed will immediately notify the hospital receiving desk and hold the space for <strong>60 minutes</strong> while your ambulance is in transit.
            </p>
          </div>

          {/* Ward Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Select Bed / Ward Type:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {["ICU", "Emergency", "Pediatric", "Maternity", "General Medicine", "Surgical"].map((w) => {
                const wData = hospital.wards?.[w] || { total: 0, occupied: 0 };
                const wFree = Math.max(0, wData.total - wData.occupied);
                const isSelected = wardName === w;
                const isZero = wFree === 0;

                return (
                  <button
                    type="button"
                    key={w}
                    onClick={() => !isZero && setWardName(w)}
                    disabled={isZero}
                    className={`p-2 rounded-xl text-left border text-xs transition-all ${
                      isSelected
                        ? "bg-blue-600 border-blue-600 text-white font-bold shadow-xs"
                        : (isZero ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed" : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100")
                    }`}
                  >
                    <div className="font-bold truncate text-[11px]">{w}</div>
                    <div className={`text-[10px] ${isSelected ? "text-blue-100" : (isZero ? "text-slate-400" : "text-emerald-700 font-bold")}`}>
                      {isZero ? "0 beds" : `${wFree} free`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Patient and Ambulance Fields */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Patient Triage Name / Code:
              </label>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs rounded-xl p-2.5 font-medium"
              />
            </div>
            <div className="col-span-1">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Age:
              </label>
              <input
                type="number"
                value={patientAge}
                onChange={(e) => setPatientAge(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs rounded-xl p-2.5 font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ambulance Callsign:
              </label>
              <input
                type="text"
                value={ambulanceCallsign}
                onChange={(e) => setAmbulanceCallsign(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs rounded-xl p-2.5 font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Triage Urgency:
              </label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs rounded-xl p-2.5 font-medium"
              >
                <option value="Critical">Critical (Immediate Code Red)</option>
                <option value="Urgent">Urgent (Time Sensitive)</option>
                <option value="Standard">Standard Acute</option>
              </select>
            </div>
          </div>

          {/* Action Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || freeBeds === 0}
              className={`w-full py-3.5 px-4 rounded-2xl text-xs font-black text-white shadow-lg flex items-center justify-center space-x-2 transition-all ${
                freeBeds > 0
                  ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-700 shadow-emerald-500/25 active:scale-[0.98]"
                  : "bg-slate-300 text-slate-500 cursor-not-allowed"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {loading
                  ? "Locking Bed & Calculating Route..."
                  : `Confirm Reservation & Navigate to ${hospital.name.split(" ")[0]}`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
