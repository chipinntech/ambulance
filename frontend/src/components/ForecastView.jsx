import React, { useState, useEffect } from "react";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ReferenceLine, 
  CartesianGrid 
} from "recharts";
import { 
  TrendingUp, 
  AlertTriangle, 
  ShieldCheck, 
  Calendar, 
  Bed, 
  BrainCircuit, 
  Sparkles,
  ArrowRight
} from "lucide-react";
import { fetchHospitalForecast } from "../services/api";

export default function ForecastView({ 
  hospitals, 
  initialHospitalId, 
  initialWard = "ICU", 
  onTriggerReferral 
}) {
  const [selectedHospitalId, setSelectedHospitalId] = useState(
    initialHospitalId || (hospitals[0]?.id || "gh-ridge")
  );
  const [selectedWard, setSelectedWard] = useState(initialWard);
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (initialHospitalId) {
      setSelectedHospitalId(initialHospitalId);
    }
  }, [initialHospitalId]);

  useEffect(() => {
    loadForecast();
  }, [selectedHospitalId, selectedWard]);

  async function loadForecast() {
    if (!selectedHospitalId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchHospitalForecast(selectedHospitalId, selectedWard, 7);
      setForecastData(data);
    } catch (err) {
      console.error(err);
      setError("Failed to load forecast data from backend.");
    } finally {
      setLoading(false);
    }
  }

  const selectedHosp = hospitals.find((h) => h.id === selectedHospitalId);
  const wardsAvailable = selectedHosp?.wards ? Object.keys(selectedHosp.wards) : ["ICU", "Emergency", "General Medicine", "Pediatric"];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-1 border border-slate-700">
          <div className="font-bold flex items-center justify-between gap-3">
            <span>{data.display_label} ({data.date})</span>
            <span className={`px-1.5 py-0.5 rounded text-[10px] ${
              data.type === 'AI Forecast' ? 'bg-blue-600' : 'bg-slate-700'
            }`}>
              {data.type}
            </span>
          </div>
          <div className="pt-1 space-y-1">
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Occupancy Rate:</span>
              <span className="font-bold text-amber-400">{data.occupancy_rate_pct}%</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Occupied / Total Beds:</span>
              <span className="font-semibold text-slate-200">{data.occupied_beds} / {data.total_beds}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Available Beds:</span>
              <span className="font-bold text-emerald-400">{data.available_beds} beds free</span>
            </div>
            <div className="flex justify-between gap-4 pt-1 border-t border-slate-800">
              <span className="text-slate-400">Shortage Risk:</span>
              <span className={`font-bold ${
                data.shortage_risk.includes('CRITICAL') ? 'text-red-400' : (data.shortage_risk.includes('HIGH') ? 'text-amber-400' : 'text-emerald-400')
              }`}>
                {data.shortage_risk}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header and Selectors */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <BrainCircuit className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-bold text-slate-900">
              AI Bed Occupancy Forecasting & Early Warning
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Ensemble Machine Learning model projecting next 7 days of bed demand and impending shortages.
          </p>
        </div>

        {/* Hospital & Ward dropdowns */}
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Select Hospital:
            </label>
            <select
              value={selectedHospitalId}
              onChange={(e) => setSelectedHospitalId(e.target.value)}
              className="bg-slate-50 border border-slate-300 text-slate-800 text-sm rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 font-medium"
            >
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Select Ward:
            </label>
            <select
              value={selectedWard}
              onChange={(e) => setSelectedWard(e.target.value)}
              className="bg-slate-50 border border-slate-300 text-slate-800 text-sm rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 font-medium"
            >
              {wardsAvailable.map((w) => (
                <option key={w} value={w}>
                  {w} Ward
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading && (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm text-slate-600 font-medium">Running ML Forecaster Inference...</p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      {forecastData && !loading && (
        <>
          {/* Key Metric Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs font-semibold text-slate-500 uppercase">Current Capacity</span>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {forecastData.current_occupancy_rate_pct}%
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {forecastData.current_occupied} / {forecastData.total_beds} beds occupied
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs font-semibold text-slate-500 uppercase">24-Hour Projected</span>
              <div className="text-2xl font-bold text-blue-600 mt-1">
                {forecastData.next_24h_projected_occupancy_pct}%
              </div>
              <p className="text-xs text-slate-500 mt-1">
                ML Predicted Next Day Demand
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs font-semibold text-slate-500 uppercase">Peak 7-Day Occupancy</span>
              <div className={`text-2xl font-bold mt-1 ${
                forecastData.peak_forecast_occupancy_pct >= 90 ? "text-red-600" : "text-amber-600"
              }`}>
                {forecastData.peak_forecast_occupancy_pct}%
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Highest anticipated surge level
              </p>
            </div>

            <div className={`p-4 rounded-xl border shadow-xs ${
              forecastData.overflow_warning 
                ? "bg-red-50 border-red-300 text-red-900" 
                : "bg-emerald-50 border-emerald-300 text-emerald-900"
            }`}>
              <div className="flex items-center space-x-1.5 text-xs font-bold uppercase">
                {forecastData.overflow_warning ? (
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                )}
                <span>{forecastData.overflow_warning ? "Shortage Warning" : "Capacity Optimal"}</span>
              </div>
              <div className="text-xs font-semibold mt-2">
                {forecastData.recommended_action}
              </div>
              {forecastData.overflow_warning && selectedHosp && (
                <button
                  onClick={() => onTriggerReferral(selectedHosp, selectedWard)}
                  className="mt-2.5 w-full py-1.5 px-2 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-bold flex items-center justify-center space-x-1"
                >
                  <span>Find Alternative Hospitals</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive Trajectory Chart */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Bed Occupancy Trajectory & AI Projections (Past 5 Days → Next 7 Days)
                </h3>
                <p className="text-xs text-slate-500">
                  Red dashed line at 90% indicates bed shortage overflow trigger threshold.
                </p>
              </div>
              <div className="flex items-center space-x-4 text-xs">
                <span className="flex items-center">
                  <span className="w-3 h-3 bg-blue-500 rounded-sm mr-1.5"></span>
                  Occupancy %
                </span>
                <span className="flex items-center">
                  <span className="w-3 h-0.5 bg-red-500 border-dashed mr-1.5"></span>
                  90% Danger Threshold
                </span>
              </div>
            </div>

            <div className="h-80 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={forecastData.timeline} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="occupancyGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis 
                    dataKey="display_label" 
                    stroke="#94a3b8" 
                    fontSize={11} 
                    tickLine={false} 
                  />
                  <YAxis 
                    domain={[20, 100]} 
                    stroke="#94a3b8" 
                    fontSize={11} 
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <ReferenceLine 
                    y={90} 
                    stroke="#ef4444" 
                    strokeDasharray="4 4" 
                    strokeWidth={2}
                    label={{ value: 'CRITICAL SHORTAGE (90%)', fill: '#ef4444', fontSize: 10, position: 'insideTopRight' }} 
                  />
                  <Area
                    type="monotone"
                    dataKey="occupancy_rate_pct"
                    stroke="#2563eb"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#occupancyGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* AI Explanation Callout */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-1.5">
              <div className="flex items-center space-x-1.5 font-bold text-slate-900">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <span>AI Forecasting Context:</span>
              </div>
              <p>
                The ML model evaluates multi-dimensional variables including historical 7-day rolling census, day-of-the-week admissions surge (e.g. Monday peak admissions vs weekend discharge trends), seasonal respiratory indices, and patient net flow. 
                When a ward forecasts &gt; 90% capacity, the system triggers <strong>Early Diversion Protocols</strong> to prevent emergency room gridlock.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
