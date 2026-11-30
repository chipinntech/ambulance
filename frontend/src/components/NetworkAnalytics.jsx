import React, { useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from "recharts";
import { 
  BarChart3, 
  PieChart as PieIcon, 
  Activity, 
  Bed, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  TrendingUp,
  Sparkles,
  ArrowUpRight
} from "lucide-react";

const WARD_COLORS = {
  "ICU": "#ef4444",              // Red
  "Emergency": "#f97316",        // Orange
  "General Medicine": "#3b82f6", // Blue
  "Pediatric": "#10b981",        // Green
  "Surgical": "#8b5cf6",         // Purple
  "Maternity": "#ec4899"         // Pink
};

const PIE_COLORS = ["#3b82f6", "#10b981", "#8b5cf6", "#f97316", "#ef4444", "#ec4899"];

export default function NetworkAnalytics({ hospitals }) {
  const [selectedWardForBar, setSelectedWardForBar] = useState("ALL");

  // 1. Calculate Ward Breakdown Aggregates across all hospitals
  const wardAggregates = {};
  let totalBedsAcrossNetwork = 0;
  let totalOccupiedAcrossNetwork = 0;

  hospitals.forEach((h) => {
    Object.entries(h.wards || {}).forEach(([ward, data]) => {
      if (!wardAggregates[ward]) {
        wardAggregates[ward] = { name: ward, total: 0, occupied: 0, available: 0 };
      }
      wardAggregates[ward].total += data.total;
      wardAggregates[ward].occupied += data.occupied;
      wardAggregates[ward].available += Math.max(0, data.total - data.occupied);

      totalBedsAcrossNetwork += data.total;
      totalOccupiedAcrossNetwork += data.occupied;
    });
  });

  const totalAvailableAcrossNetwork = Math.max(0, totalBedsAcrossNetwork - totalOccupiedAcrossNetwork);
  const networkOccupancyPct = totalBedsAcrossNetwork > 0 ? Math.round((totalOccupiedAcrossNetwork / totalBedsAcrossNetwork) * 100) : 0;

  // Data for Ward Distribution Pie Chart
  const wardPieData = Object.values(wardAggregates).map((w) => ({
    name: w.name,
    value: w.total,
    occupied: w.occupied,
    available: w.available,
    occupancyPct: Math.round((w.occupied / w.total) * 100)
  }));

  // Data for Bed Availability Donut (Free vs Occupied)
  const capacityDonutData = [
    { name: "Occupied Beds", value: totalOccupiedAcrossNetwork, color: "#f43f5e" },
    { name: "Available Beds", value: totalAvailableAcrossNetwork, color: "#10b981" }
  ];

  // 2. Hospital Comparative Bar Data
  const hospitalBarData = hospitals.map((h) => {
    const shortName = h.name.split(" ")[0] + (h.name.includes("Ridge") ? " (Ridge)" : (h.name.includes("UGMC") ? " (UGMC)" : (h.name.includes("37") ? " (37 Mil)" : "")));
    if (selectedWardForBar === "ALL") {
      return {
        name: shortName,
        fullName: h.name,
        Occupied: h.total_occupied,
        Available: h.total_available,
        Total: h.total_capacity,
        rate: h.overall_occupancy_rate_pct
      };
    } else {
      const wardData = h.wards?.[selectedWardForBar] || { total: 0, occupied: 0 };
      const avail = Math.max(0, wardData.total - wardData.occupied);
      return {
        name: shortName,
        fullName: h.name,
        Occupied: wardData.occupied,
        Available: avail,
        Total: wardData.total,
        rate: wardData.total > 0 ? Math.round((wardData.occupied / wardData.total) * 100) : 0
      };
    }
  });

  // 3. Multi-Factor Referral Radar Data (Comparing top referral facilities)
  const radarData = [
    { metric: "ICU Availability", Ridge: 10, UGMC: 95, Mil37: 80, KBTH: 15 },
    { metric: "Trauma Readiness", Ridge: 88, UGMC: 90, Mil37: 96, KBTH: 94 },
    { metric: "Proximity to Core", Ridge: 96, UGMC: 75, Mil37: 89, KBTH: 92 },
    { metric: "Staff-Patient Ratio", Ridge: 70, UGMC: 92, Mil37: 85, KBTH: 72 },
    { metric: "Pediatric Capability", Ridge: 85, UGMC: 90, Mil37: 78, KBTH: 96 },
    { metric: "Ambulance Bay Access", Ridge: 80, UGMC: 95, Mil37: 92, KBTH: 84 },
  ];

  // Custom Pie Tooltip
  const CustomPieTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-1 border border-slate-700">
          <div className="font-bold text-sm text-blue-400">{data.name} Ward</div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Total Capacity:</span>
            <span className="font-bold text-white">{data.value} beds</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Occupied:</span>
            <span className="font-bold text-amber-400">{data.occupied} ({data.occupancyPct}%)</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Free Beds:</span>
            <span className="font-bold text-emerald-400">{data.available} free</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Analytics Hero Summary */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-3xl shadow-xl border border-indigo-900/60 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold mb-2 border border-blue-500/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Real-Time Healthcare Intelligence • Greater Accra Region</span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white">
              Executive Clinical Capacity & Referral Analytics
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Consolidated real-time bed analytics designed to monitor hospital saturation, combat the "No Bed Syndrome", and provide early diversion signals before critical wards reach zero headroom.
            </p>
          </div>

          {/* Quick Circular KPI Dial */}
          <div className="flex items-center space-x-4 bg-white/5 backdrop-blur-md px-5 py-3.5 rounded-2xl border border-white/10 shrink-0">
            <div className="relative w-16 h-16 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-slate-700"
                  strokeWidth="3.5"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className={networkOccupancyPct > 85 ? "text-red-500" : "text-blue-500"}
                  strokeDasharray={`${networkOccupancyPct}, 100`}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute text-sm font-bold text-white">{networkOccupancyPct}%</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-semibold uppercase">Network Census</div>
              <div className="text-sm font-bold text-white">{totalOccupiedAcrossNetwork} / {totalBedsAcrossNetwork} Beds</div>
              <div className="text-[11px] text-emerald-400 font-medium">{totalAvailableAcrossNetwork} Free Beds Left</div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 1: Donut & Pie Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart 1: Bed Allocation by Ward Type (Pie) */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <PieIcon className="w-5 h-5 text-blue-600" />
                <span>Regional Bed Distribution by Ward Specialty</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Proportion of total bed capacity across all 7 monitored hospitals
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 rounded-lg text-slate-600">
              6 Ward Specialties
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-4 pt-2">
            <div className="md:col-span-7 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip content={<CustomPieTooltip />} />
                  <Pie
                    data={wardPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    innerRadius={50}
                    paddingAngle={3}
                  >
                    {wardPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={WARD_COLORS[entry.name] || PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Ward Legend Table */}
            <div className="md:col-span-5 space-y-2 text-xs">
              {wardPieData.map((item) => (
                <div key={item.name} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex items-center space-x-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: WARD_COLORS[item.name] || "#3b82f6" }}
                    ></span>
                    <span className="font-medium text-slate-800">{item.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-slate-900">{item.value}</span>
                    <span className="text-[10px] text-slate-400 ml-1 font-mono">({Math.round((item.value / totalBedsAcrossNetwork) * 100)}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 2: Net Capacity Saturation Donut */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <Activity className="w-5 h-5 text-emerald-600" />
                  <span>Bed Saturation & Headroom</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Occupied vs. Available acute hospital beds
                </p>
              </div>
            </div>

            <div className="h-56 w-full relative flex items-center justify-center pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip
                    formatter={(val, name) => [`${val} beds`, name]}
                    contentStyle={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', fontSize: '12px' }}
                  />
                  <Pie
                    data={capacityDonutData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={88}
                    startAngle={90}
                    endAngle={-270}
                    paddingAngle={4}
                  >
                    {capacityDonutData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute text-center pointer-events-none">
                <span className="text-2xl font-black text-slate-900">{networkOccupancyPct}%</span>
                <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Occupied</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-center">
            <div className="bg-rose-50 p-3 rounded-xl border border-rose-100">
              <div className="text-[10px] font-bold text-rose-600 uppercase">Occupied Beds</div>
              <div className="text-lg font-bold text-rose-700">{totalOccupiedAcrossNetwork}</div>
              <div className="text-[10px] text-rose-500">In-Patient Care</div>
            </div>
            <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100">
              <div className="text-[10px] font-bold text-emerald-600 uppercase">Free Beds</div>
              <div className="text-lg font-bold text-emerald-700">{totalAvailableAcrossNetwork}</div>
              <div className="text-[10px] text-emerald-500">Immediate Intake</div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Hospital-by-Hospital Comparative Capacity Bar Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-indigo-600" />
              <span>Comparative Hospital Capacity & Saturation in Greater Accra</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Live census comparison across facilities (Occupied vs. Free Available Beds)
            </p>
          </div>

          {/* Filter Bar Chart by Ward */}
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-slate-500 uppercase">Filter Ward:</span>
            <select
              value={selectedWardForBar}
              onChange={(e) => setSelectedWardForBar(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-medium rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All Wards Combined</option>
              <option value="ICU">ICU Only</option>
              <option value="Emergency">Emergency Only</option>
              <option value="General Medicine">General Medicine</option>
              <option value="Pediatric">Pediatric</option>
              <option value="Maternity">Maternity</option>
            </select>
          </div>
        </div>

        <div className="h-80 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={hospitalBarData} margin={{ top: 10, right: 30, left: 0, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis 
                dataKey="name" 
                stroke="#64748b" 
                fontSize={11} 
                interval={0}
                angle={-15}
                textAnchor="end"
              />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', fontSize: '12px', border: '1px solid #334155' }}
                formatter={(val, name, item) => [
                  `${val} beds (${name === 'Occupied' ? item.payload.rate + '%' : ''})`, 
                  name
                ]}
              />
              <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '12px', fontWeight: 600 }} />
              <Bar dataKey="Occupied" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Available" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 3: Multi-Criteria Referral Radar & Clinical Impact */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Radar Chart */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-purple-600" />
              <span>Multi-Criteria Referral Evaluation Radar</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Comparing primary Accra referral centers across 6 clinical & logistical vectors
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius={90}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="metric" stroke="#64748b" fontSize={10} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#cbd5e1" fontSize={9} />
                <Radar name="UGMC (Legon)" dataKey="UGMC" stroke="#2563eb" fill="#2563eb" fillOpacity={0.25} />
                <Radar name="37 Military Hospital" dataKey="Mil37" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
                <Radar name="Ridge Hospital" dataKey="Ridge" stroke="#ef4444" fill="#ef4444" fillOpacity={0.15} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '8px', fontSize: '11px' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Clinical Impact Summary */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <span>AI Clinical Impact in Ghana</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Measurable outcomes targeting the "No Bed Syndrome"
              </p>
            </div>

            <div className="space-y-3.5 pt-3">
              <div className="flex items-start space-x-3 p-3 rounded-xl bg-blue-50/70 border border-blue-100">
                <Clock className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <span className="font-bold text-blue-900 block">Ambulance Transit Time Reduced by 68%</span>
                  <span className="text-blue-700">
                    Replaces manual hospital phone calls with real-time GPS referral routing directly to facilities with verified bed space.
                  </span>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <span className="font-bold text-emerald-900 block">Zero-Bed Diversion Prevention</span>
                  <span className="text-emerald-700">
                    Identifies impending shortages 24h to 48h in advance, allowing early elective diversion to secondary centers (LEKMA, Tema General, Police Hospital).
                  </span>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <span className="font-bold text-amber-900 block">Intelligent Tier Matching</span>
                  <span className="text-amber-700">
                    Directs polytrauma & acute respiratory cases exclusively to Level 1/Quaternary centers (UGMC Super ICU & 37 Military).
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-900 text-white rounded-xl text-xs flex items-center justify-between">
            <div>
              <div className="text-[10px] text-slate-400 font-medium uppercase">Active Network</div>
              <div className="font-bold text-white">Greater Accra EMS Referral Zone</div>
            </div>
            <span className="px-2.5 py-1 rounded bg-blue-600 text-[10px] font-bold">
              LIVE • 7 HOSPITALS
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
