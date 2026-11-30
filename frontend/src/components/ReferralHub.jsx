import React, { useState, useEffect } from "react";
import { 
  Send, 
  Building2, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  Sparkles, 
  ArrowRight,
  User,
  History,
  Check,
  Navigation
} from "lucide-react";
import { getReferralRecommendations, dispatchReferral, fetchReferralHistory } from "../services/api";

export default function ReferralHub({ 
  hospitals, 
  preselectedHospital, 
  preselectedWard, 
  onViewRouteOnMap,
  onReferralDispatched,
  onOpenBooking
}) {
  const [originHospitalId, setOriginHospitalId] = useState(
    preselectedHospital?.id || (hospitals[0]?.id || "hosp-1")
  );
  const [wardRequired, setWardRequired] = useState(preselectedWard || "ICU");
  const [urgency, setUrgency] = useState("Critical");
  const [patientName, setPatientName] = useState("Patient #408 (Emergency Inbound)");
  const [patientAge, setPatientAge] = useState(62);
  const [patientCondition, setPatientCondition] = useState("Acute Respiratory Failure / Mechanical Ventilation Needed");

  const [recommendationsData, setRecommendationsData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [dispatchSuccess, setDispatchSuccess] = useState(null);
  const [referralHistory, setReferralHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    if (preselectedHospital) {
      setOriginHospitalId(preselectedHospital.id);
    }
    if (preselectedWard) {
      setWardRequired(preselectedWard);
    }
  }, [preselectedHospital, preselectedWard]);

  useEffect(() => {
    loadHistory();
    // Auto-run recommendation for initial hospital
    handleFindAlternatives();
  }, [originHospitalId, wardRequired, urgency]);

  async function loadHistory() {
    setHistoryLoading(true);
    try {
      const res = await fetchReferralHistory();
      setReferralHistory(res.history || []);
    } catch (e) {
      console.error(e);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function handleFindAlternatives() {
    if (!originHospitalId) return;
    setLoading(true);
    setDispatchSuccess(null);
    try {
      const res = await getReferralRecommendations({
        origin_hospital_id: originHospitalId,
        ward_required: wardRequired,
        urgency: urgency,
        patient_condition: patientCondition,
        patient_name: patientName,
        patient_age: Number(patientAge)
      });
      setRecommendationsData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDispatch(candidate) {
    if (!recommendationsData) return;
    setDispatching(true);
    try {
      const origin = recommendationsData.origin_hospital;
      const res = await dispatchReferral({
        origin_hospital_id: origin.id,
        origin_hospital_name: origin.name,
        target_hospital_id: candidate.target_hospital_id,
        target_hospital_name: candidate.target_hospital_name,
        ward_required: wardRequired,
        urgency: urgency,
        patient_name: patientName,
        patient_age: Number(patientAge),
        distance_km: candidate.distance_km,
        estimated_transit_minutes: candidate.estimated_transit_minutes,
        reason: `${patientCondition} - Origin ${origin.name} at capacity (${origin.ward_available} beds free)`
      });

      setDispatchSuccess(res.referral);
      loadHistory();
      if (onReferralDispatched) onReferralDispatched();
    } catch (err) {
      alert("Failed to dispatch referral: " + err.message);
    } finally {
      setDispatching(false);
    }
  }

  const selectedOriginHosp = hospitals.find((h) => h.id === originHospitalId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Send className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-bold text-slate-900">
              Hospital Referral Decision & Recommendation Engine
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Intelligently pairs patients with alternative facilities based on bed availability, transit time, and medical capabilities.
          </p>
        </div>
      </div>

      {/* Main Grid: Form Left, Ranked Alternatives Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Referral Request Formulation */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5 border-b border-slate-100 pb-2">
            <User className="w-4 h-4 text-blue-600" />
            <span>Referral Case Setup</span>
          </h3>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Origin Hospital (Overcrowded / Full):
              </label>
              <select
                value={originHospitalId}
                onChange={(e) => setOriginHospitalId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg p-2.5 font-medium"
              >
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.total_available} beds free total)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Required Ward:
                </label>
                <select
                  value={wardRequired}
                  onChange={(e) => setWardRequired(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg p-2.5 font-medium"
                >
                  <option value="ICU">ICU (Intensive Care)</option>
                  <option value="Emergency">Emergency Ward</option>
                  <option value="General Medicine">General Medicine</option>
                  <option value="Pediatric">Pediatric Ward</option>
                  <option value="Surgical">Surgical Ward</option>
                  <option value="Maternity">Maternity Ward</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Urgency / Priority:
                </label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg p-2.5 font-medium"
                >
                  <option value="Critical">Critical (Immediate Code)</option>
                  <option value="Urgent">Urgent (Time Sensitive)</option>
                  <option value="Standard">Standard Transfer</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Patient Identifier / Name:
                </label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg p-2"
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
                  className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg p-2"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Clinical Condition / Admission Need:
              </label>
              <textarea
                rows={2}
                value={patientCondition}
                onChange={(e) => setPatientCondition(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs rounded-lg p-2"
              ></textarea>
            </div>

            {/* Origin Status Card */}
            {selectedOriginHosp && (
              <div className="bg-red-50/80 border border-red-200 rounded-xl p-3 text-xs space-y-1">
                <div className="flex items-center space-x-1.5 font-bold text-red-900">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                  <span>Origin Capacity Status: {selectedOriginHosp.name}</span>
                </div>
                <div className="flex justify-between text-slate-700 pt-1">
                  <span>Target Ward ({wardRequired}):</span>
                  <span className="font-bold text-red-700">
                    {selectedOriginHosp.ward_breakdown?.[wardRequired]?.available || 0} beds available ({selectedOriginHosp.ward_breakdown?.[wardRequired]?.occupied || 0}/{selectedOriginHosp.ward_breakdown?.[wardRequired]?.total || 0})
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 italic">
                  {selectedOriginHosp.ward_breakdown?.[wardRequired]?.available <= 2 
                    ? "Severe bed exhaustion detected. Alternative hospital transfer strongly recommended."
                    : "Bed space is limited. Ready to search regional network."}
                </p>
              </div>
            )}

            <button
              onClick={handleFindAlternatives}
              disabled={loading}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm shadow-md shadow-blue-500/20 flex items-center justify-center space-x-2 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>{loading ? "Calculating AI Scores..." : "Calculate AI Recommendations"}</span>
            </button>
          </div>
        </div>

        {/* Ranked Recommendations Column */}
        <div className="lg:col-span-7 space-y-4">
          {/* Dispatch Success Alert */}
          {dispatchSuccess && (
            <div className="bg-emerald-600 text-white p-4 rounded-xl shadow-lg border border-emerald-500 flex items-start justify-between gap-3 animate-fadeIn">
              <div className="flex items-start space-x-2">
                <Check className="w-5 h-5 bg-white/20 rounded-full p-0.5 mt-0.5" />
                <div>
                  <div className="font-bold text-sm">
                    Patient Referral Dispatched Successfully!
                  </div>
                  <div className="text-xs text-emerald-100 mt-0.5">
                    Assigned Referral #{dispatchSuccess.referral_id} to <strong>{dispatchSuccess.target_hospital_name}</strong>. Bed reserved in {dispatchSuccess.ward_required} ward.
                  </div>
                </div>
              </div>
              <button
                onClick={() => setDispatchSuccess(null)}
                className="text-xs text-emerald-200 hover:text-white"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Ranked Alternative Hospitals</span>
            </h3>
            {recommendationsData && (
              <span className="text-xs text-slate-500 font-medium">
                {recommendationsData.total_candidates_found} candidate facilities evaluated
              </span>
            )}
          </div>

          {loading ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-sm text-slate-600 font-medium">Ranking alternative hospitals by Haversine distance & bed availability...</p>
            </div>
          ) : recommendationsData?.all_recommendations?.length ? (
            <div className="space-y-3">
              {recommendationsData.all_recommendations.map((cand) => {
                const isPrimary = cand.is_primary_recommendation;
                return (
                  <div
                    key={cand.target_hospital_id}
                    className={`bg-white rounded-2xl border p-4.5 transition-all shadow-xs ${
                      isPrimary 
                        ? "border-blue-400 ring-2 ring-blue-100 shadow-md" 
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            isPrimary ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"
                          }`}>
                            {isPrimary ? "★ Primary Recommended Option" : `Rank #${cand.rank}`}
                          </span>
                          <span className="text-xs font-semibold text-slate-400">
                            {cand.recommendation_tier}
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-slate-900 mt-1">
                          {cand.target_hospital_name}
                        </h4>
                        <p className="text-xs text-slate-500 flex items-center mt-0.5">
                          <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400" />
                          <span>{cand.address}</span>
                        </p>
                      </div>

                      {/* AI Match Score Badge */}
                      <div className="text-right">
                        <div className="text-[11px] text-slate-400 font-medium">AI Match Score</div>
                        <div className="text-2xl font-black text-blue-600">
                          {cand.composite_score}
                          <span className="text-xs text-slate-400 font-normal">/100</span>
                        </div>
                      </div>
                    </div>

                    {/* Stats Pill Row */}
                    <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 mt-3 text-xs">
                      <div>
                        <div className="text-slate-400 text-[10px] font-medium">Available {wardRequired} Beds</div>
                        <div className="text-sm font-bold text-emerald-700 flex items-center mt-0.5">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                          {cand.available_beds} beds free
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400 text-[10px] font-medium">Distance from Origin</div>
                        <div className="text-sm font-bold text-slate-800 flex items-center mt-0.5">
                          <Navigation className="w-3.5 h-3.5 mr-1 text-blue-600" />
                          {cand.distance_km} km
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400 text-[10px] font-medium">Ambulance ETA</div>
                        <div className="text-sm font-bold text-amber-600 flex items-center mt-0.5">
                          <Clock className="w-3.5 h-3.5 mr-1 text-amber-500" />
                          ~{cand.estimated_transit_minutes} mins
                        </div>
                      </div>
                    </div>

                    {/* Score Breakdown Bars */}
                    <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500">
                      <div>
                        <span>Bed Cap: <strong>{cand.bed_availability_score}%</strong></span>
                        <div className="w-full bg-slate-200 h-1 rounded-full mt-0.5">
                          <div className="bg-emerald-500 h-1 rounded-full" style={{ width: `${cand.bed_availability_score}%` }}></div>
                        </div>
                      </div>
                      <div>
                        <span>Proximity: <strong>{cand.proximity_score}%</strong></span>
                        <div className="w-full bg-slate-200 h-1 rounded-full mt-0.5">
                          <div className="bg-blue-500 h-1 rounded-full" style={{ width: `${cand.proximity_score}%` }}></div>
                        </div>
                      </div>
                      <div>
                        <span>Medical Spec: <strong>{cand.capability_score}%</strong></span>
                        <div className="w-full bg-slate-200 h-1 rounded-full mt-0.5">
                          <div className="bg-purple-500 h-1 rounded-full" style={{ width: `${cand.capability_score}%` }}></div>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 mt-3 pt-2">
                      <button
                        onClick={() => handleDispatch(cand)}
                        disabled={dispatching || cand.available_beds === 0}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-colors ${
                          isPrimary
                            ? "bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
                            : "bg-slate-800 hover:bg-slate-900 text-white"
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Dispatch Patient Transfer</span>
                      </button>

                      <button
                        onClick={() => {
                          const targetObj = hospitals.find(h => h.id === cand.target_hospital_id);
                          if (targetObj && onOpenBooking) {
                            onOpenBooking(targetObj, wardRequired);
                          }
                        }}
                        disabled={cand.available_beds === 0}
                        className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center space-x-1 shadow-xs transition-colors"
                        title="Lock and hold this bed for 60 minutes"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Book & Hold Bed</span>
                      </button>

                      <button
                        onClick={() => onViewRouteOnMap(recommendationsData, cand)}
                        className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1 transition-colors"
                        title="Display transfer route on map"
                      >
                        <MapPin className="w-3.5 h-3.5 text-blue-600" />
                        <span>View Route on Map</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500 text-xs">
              No recommendations generated yet. Click "Calculate AI Recommendations" to find options.
            </div>
          )}
        </div>
      </div>

      {/* Referral Audit Log History */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <History className="w-4 h-4 text-slate-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Recent Patient Referral Transfers (Audit Trail)
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            {referralHistory.length} total recorded referrals
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
              <tr>
                <th className="p-2.5 rounded-l-lg">Referral ID</th>
                <th className="p-2.5">Time</th>
                <th className="p-2.5">Patient</th>
                <th className="p-2.5">Ward Needed</th>
                <th className="p-2.5">Origin Hospital</th>
                <th className="p-2.5">Target Destination</th>
                <th className="p-2.5">Transit</th>
                <th className="p-2.5 rounded-r-lg">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {referralHistory.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50/60">
                  <td className="p-2.5 font-mono font-bold text-blue-600">{item.referral_id}</td>
                  <td className="p-2.5 text-slate-500">{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="p-2.5 font-medium">{item.patient_name} ({item.patient_age}y)</td>
                  <td className="p-2.5 font-semibold text-slate-800">{item.ward_required}</td>
                  <td className="p-2.5 text-red-600 font-medium">{item.origin_hospital_name}</td>
                  <td className="p-2.5 text-emerald-700 font-bold">{item.target_hospital_name}</td>
                  <td className="p-2.5 text-slate-600">{item.distance_km} km ({item.estimated_transit_minutes} min)</td>
                  <td className="p-2.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
