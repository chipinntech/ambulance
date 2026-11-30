import React from "react";
import { 
  Building2, 
  MapPin, 
  Bed, 
  AlertTriangle, 
  TrendingUp, 
  Send, 
  Phone,
  CheckCircle,
  Sliders
} from "lucide-react";

export default function HospitalCard({ 
  hospital, 
  onSelectForReferral, 
  onViewForecast, 
  onOpenSimulator,
  onOpenBooking
}) {
  const isCritical = hospital.network_status === "CRITICAL";
  const isWarning = hospital.network_status === "WARNING";

  const statusBadge = isCritical ? (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200 animate-pulse">
      <AlertTriangle className="w-3 h-3 mr-1" />
      Bed Shortage Alert
    </span>
  ) : isWarning ? (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
      <AlertTriangle className="w-3 h-3 mr-1" />
      High Occupancy
    </span>
  ) : (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
      <CheckCircle className="w-3 h-3 mr-1" />
      Beds Available
    </span>
  );

  return (
    <div className={`bg-white rounded-2xl border transition-all duration-200 shadow-xs hover:shadow-md ${
      isCritical ? "border-red-300 ring-2 ring-red-100" : (isWarning ? "border-amber-300" : "border-slate-200")
    } p-5 flex flex-col justify-between`}>
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {hospital.type}
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-0.5 leading-snug">
              {hospital.name}
            </h3>
            <p className="text-xs text-slate-500 flex items-center mt-1">
              <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400 shrink-0" />
              <span className="truncate">{hospital.address}</span>
            </p>
          </div>
          {statusBadge}
        </div>

        {/* Aggregate Bed Meter */}
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 mb-4">
          <div className="flex justify-between items-baseline mb-1.5">
            <span className="text-xs font-semibold text-slate-600">Total Bed Occupancy</span>
            <span className="text-sm font-bold text-slate-900">
              {hospital.total_occupied} / {hospital.total_capacity} beds ({hospital.overall_occupancy_rate_pct}%)
            </span>
          </div>
          <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isCritical ? "bg-red-500" : (isWarning ? "bg-amber-500" : "bg-blue-600")
              }`}
              style={{ width: `${hospital.overall_occupancy_rate_pct}%` }}
            ></div>
          </div>
          <div className="flex justify-between text-[11px] text-slate-500 mt-2">
            <span>Free Beds: <strong className="text-emerald-700">{hospital.total_available} available</strong></span>
            <span>Phone: {hospital.phone}</span>
          </div>
        </div>

        {/* Ward Breakdown Grid */}
        <div className="space-y-2 mb-4">
          <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Ward Capacity Breakdown
          </div>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(hospital.ward_breakdown || {}).map(([ward, data]) => {
              const wardFull = data.available <= 2 || data.occupancy_rate_pct >= 90;
              return (
                <div
                  key={ward}
                  className={`p-2 rounded-lg border text-xs ${
                    wardFull 
                      ? "bg-red-50/70 border-red-200" 
                      : (data.occupancy_rate_pct >= 80 ? "bg-amber-50/50 border-amber-200" : "bg-slate-50 border-slate-100")
                  }`}
                >
                  <div className="flex justify-between font-medium text-slate-800">
                    <span className="truncate">{ward}</span>
                    <span className={`font-bold ${wardFull ? "text-red-700" : "text-slate-700"}`}>
                      {data.available} free
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1.5">
                    <div
                      className={`h-full rounded-full ${
                        wardFull ? "bg-red-500" : (data.occupancy_rate_pct >= 80 ? "bg-amber-500" : "bg-emerald-500")
                      }`}
                      style={{ width: `${data.occupancy_rate_pct}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Specialties tags */}
        <div className="flex flex-wrap gap-1 mb-4">
          {hospital.specialties?.slice(0, 4).map((spec, i) => (
            <span
              key={i}
              className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200"
            >
              {spec}
            </span>
          ))}
          {hospital.specialties?.length > 4 && (
            <span className="px-1.5 py-0.5 rounded text-[10px] text-slate-400">
              +{hospital.specialties.length - 4} more
            </span>
          )}
        </div>
      </div>

      {/* Action Buttons Footer */}
      <div className="pt-3 border-t border-slate-100 space-y-2">
        {/* Hold Bed Button for Ambulance Dispatchers */}
        <button
          onClick={() => onOpenBooking && onOpenBooking(hospital, "ICU")}
          disabled={hospital.total_available === 0}
          className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-all ${
            hospital.total_available > 0
              ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
              : "bg-slate-200 text-slate-400 cursor-not-allowed"
          }`}
          title="Reserve / Hold an emergency bed for an inbound ambulance"
        >
          <Bed className="w-3.5 h-3.5" />
          <span>{hospital.total_available > 0 ? "Book / Hold Bed Here (Ambulance Inbound)" : "No Beds to Hold (Full)"}</span>
        </button>

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => onSelectForReferral(hospital)}
            className={`col-span-1 py-2 px-2.5 text-xs font-semibold rounded-lg flex items-center justify-center space-x-1 transition-all ${
              isCritical
                ? "bg-red-600 hover:bg-red-700 text-white shadow-xs animate-pulse"
                : "bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
            }`}
            title="Find referral recommendations for patients at this hospital"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Referral</span>
          </button>

          <button
            onClick={() => onViewForecast(hospital.id, "ICU")}
            className="col-span-1 py-2 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg flex items-center justify-center space-x-1 transition-colors"
            title="View 7-day AI predictive bed forecast"
          >
            <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
            <span>Forecast</span>
          </button>

          <button
            onClick={() => onOpenSimulator(hospital)}
            className="col-span-1 py-2 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg flex items-center justify-center space-x-1 transition-colors"
            title="Simulate sudden bed surge for presentation"
          >
            <Sliders className="w-3.5 h-3.5 text-slate-500" />
            <span>Simulate</span>
          </button>
        </div>
      </div>
    </div>
  );
}
