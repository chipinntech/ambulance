import React, { useState } from "react";
import { 
  Bed, 
  X, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Phone, 
  Navigation, 
  ShieldCheck, 
  Printer, 
  Copy, 
  Check,
  Ambulance,
  User,
  ExternalLink
} from "lucide-react";
import { createBedBooking } from "../services/api";

export default function BookingModal({ 
  isOpen, 
  onClose, 
  hospitals, 
  preselectedHospital, 
  preselectedWard = "ICU",
  onBookingConfirmed 
}) {
  if (!isOpen) return null;

  const [hospitalId, setHospitalId] = useState(
    preselectedHospital?.id || (hospitals[0]?.id || "gh-ugmc")
  );
  const [wardName, setWardName] = useState(preselectedWard);
  const [patientName, setPatientName] = useState("");
  const [patientAge, setPatientAge] = useState(45);
  const [urgency, setUrgency] = useState("Critical");
  const [contactPhone, setContactPhone] = useState("+233 24 555 0192");
  const [ambulanceCallsign, setAmbulanceCallsign] = useState("NAS Ambulance #09 (Accra Central)");
  const [clinicalNotes, setClinicalNotes] = useState("Severe acute respiratory distress / Mechanical ventilation required");
  const [reservedBy, setReservedBy] = useState("EMS Triage Officer / Emergency Doctor");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [copied, setCopied] = useState(false);

  const selectedHosp = hospitals.find((h) => h.id === hospitalId);
  const wardData = selectedHosp?.wards?.[wardName] || { total: 0, occupied: 0 };
  const availableBeds = Math.max(0, wardData.total - wardData.occupied);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!patientName.trim()) {
      setError("Please enter the patient's name or emergency triage ID.");
      return;
    }
    if (availableBeds <= 0) {
      setError(`Cannot reserve bed: ${selectedHosp.name} has 0 available beds in ${wardName}. Please select another facility.`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await createBedBooking({
        hospital_id: hospitalId,
        ward_name: wardName,
        patient_name: patientName,
        patient_age: Number(patientAge),
        urgency: urgency,
        contact_phone: contactPhone,
        ambulance_callsign: ambulanceCallsign,
        clinical_notes: clinicalNotes,
        reserved_by: reservedBy
      });

      setConfirmedBooking(res.booking);
      if (onBookingConfirmed) onBookingConfirmed(res.booking);
    } catch (err) {
      setError(err.message || "Failed to reserve bed.");
    } finally {
      setLoading(false);
    }
  }

  function handleCopyReference() {
    if (confirmedBooking) {
      navigator.clipboard.writeText(confirmedBooking.booking_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const googleMapsUrl = confirmedBooking 
    ? `https://www.google.com/maps/dir/?api=1&destination=${confirmedBooking.hospital_lat},${confirmedBooking.hospital_lng}`
    : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white p-5 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-white/15 rounded-xl">
              <Bed className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Emergency Hospital Bed Booking & Holding
              </h3>
              <p className="text-xs text-blue-200">
                Reserve an acute bed before ambulance departure to eliminate the "No Bed Syndrome"
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {confirmedBooking ? (
            /* Digital Holding Pass Screen */
            <div className="space-y-4 animate-fadeIn">
              <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-5 text-center space-y-2">
                <div className="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto shadow-md shadow-emerald-500/20">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h4 className="text-lg font-black text-emerald-950">
                  BED RESERVATION CONFIRMED & HELD
                </h4>
                <p className="text-xs text-emerald-800">
                  Bed held for <strong>60 minutes</strong> for inbound patient transfer.
                </p>

                <div className="inline-flex items-center space-x-2 bg-white px-3 py-1.5 rounded-xl border border-emerald-200 shadow-xs mt-2">
                  <span className="text-xs text-slate-500">Booking Pass Ref:</span>
                  <span className="font-mono font-black text-sm text-blue-700">{confirmedBooking.booking_id}</span>
                  <button
                    onClick={handleCopyReference}
                    className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700"
                    title="Copy Booking ID"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Reservation Pass Details */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs space-y-2.5">
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Destination Hospital:</span>
                  <span className="font-bold text-slate-900 text-right">{confirmedBooking.hospital_name}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Ward & Bed Type:</span>
                  <span className="font-bold text-blue-700">{confirmedBooking.ward_name} Ward</span>
                </div>
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Patient Identifier:</span>
                  <span className="font-semibold text-slate-900">{confirmedBooking.patient_name} ({confirmedBooking.patient_age} yrs)</span>
                </div>
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Inbound Ambulance:</span>
                  <span className="font-semibold text-slate-800">{confirmedBooking.ambulance_callsign}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Holding Expiration:</span>
                  <span className="font-bold text-rose-600">
                    Held until {new Date(confirmedBooking.expires_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              {/* Ambulance Direct GPS Link */}
              <div className="pt-2 flex flex-col sm:flex-row gap-2">
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-2 shadow-md shadow-emerald-600/20 transition-all"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Ambulance Turn-by-Turn GPS</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                </a>

                <button
                  onClick={onClose}
                  className="py-3 px-4 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-xl text-xs transition-colors"
                >
                  Done / Close
                </button>
              </div>
            </div>
          ) : (
            /* Booking Form Screen */
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Target Hospital:
                  </label>
                  <select
                    value={hospitalId}
                    onChange={(e) => setHospitalId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs rounded-xl p-2.5 font-medium"
                  >
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Ward Specialty:
                  </label>
                  <select
                    value={wardName}
                    onChange={(e) => setWardName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs rounded-xl p-2.5 font-medium"
                  >
                    <option value="ICU">ICU (Intensive Care)</option>
                    <option value="Emergency">Emergency Ward</option>
                    <option value="General Medicine">General Medicine</option>
                    <option value="Pediatric">Pediatric Ward</option>
                    <option value="Surgical">Surgical Ward</option>
                    <option value="Maternity">Maternity Ward</option>
                  </select>
                </div>
              </div>

              {/* Live Bed Headroom Indicator */}
              <div className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                availableBeds > 0 ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-red-50 border-red-200 text-red-900"
              }`}>
                <div className="flex items-center space-x-2">
                  <Bed className="w-4 h-4" />
                  <span>
                    Current Free Beds in <strong>{wardName}</strong>:
                  </span>
                </div>
                <span className="font-black text-sm">
                  {availableBeds} beds available ({wardData.occupied}/{wardData.total})
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Patient Name / Triage ID:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kwame Mensah (Emergency)"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs rounded-xl p-2.5"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Age:
                  </label>
                  <input
                    type="number"
                    value={patientAge}
                    onChange={(e) => setPatientAge(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs rounded-xl p-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Inbound Ambulance Callsign:
                  </label>
                  <input
                    type="text"
                    value={ambulanceCallsign}
                    onChange={(e) => setAmbulanceCallsign(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs rounded-xl p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Priority / Urgency:
                  </label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs rounded-xl p-2.5 font-medium"
                  >
                    <option value="Critical">Critical (Immediate Code Red)</option>
                    <option value="Urgent">Urgent (Time Sensitive)</option>
                    <option value="Standard">Standard Acute Transfer</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Notes & Triage Summary:
                </label>
                <textarea
                  rows={2}
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs rounded-xl p-2.5"
                ></textarea>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || availableBeds <= 0}
                className={`w-full py-3 px-4 rounded-xl text-xs font-bold text-white shadow-lg flex items-center justify-center space-x-2 transition-all ${
                  availableBeds > 0
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-blue-500/25"
                    : "bg-slate-400 cursor-not-allowed"
                }`}
              >
                <Ambulance className="w-4 h-4" />
                <span>
                  {loading 
                    ? "Processing Emergency Bed Lock..." 
                    : (availableBeds > 0 ? "Confirm & Hold Emergency Bed (60 Mins)" : "No Beds Available to Hold")}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
