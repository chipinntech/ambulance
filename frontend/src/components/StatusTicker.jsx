import React from "react";
import { AlertCircle, CheckCircle, AlertTriangle, Radio } from "lucide-react";

export default function StatusTicker({ hospitals }) {
  if (!hospitals || hospitals.length === 0) return null;

  return (
    <div className="bg-slate-900 border-b border-slate-800 text-white text-xs py-2 px-4 shadow-inner overflow-hidden">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left Badge */}
        <div className="flex items-center space-x-2 shrink-0 pr-3 border-r border-slate-800">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
          </span>
          <span className="font-bold text-[11px] tracking-wider uppercase text-slate-300 flex items-center space-x-1">
            <Radio className="w-3.5 h-3.5 text-red-500 animate-pulse" />
            <span>Accra EMS Bed Feed:</span>
          </span>
        </div>

        {/* Scrollable / Responsive Hospitals Ticker */}
        <div className="flex items-center space-x-5 overflow-x-auto no-scrollbar py-0.5 text-xs">
          {hospitals.map((hosp) => {
            const icuData = hosp.wards?.["ICU"] || { total: 0, occupied: 0 };
            const freeICU = Math.max(0, icuData.total - icuData.occupied);
            const isFull = freeICU === 0;
            const isWarning = freeICU <= 2 && !isFull;

            return (
              <div
                key={hosp.id}
                className={`flex items-center space-x-1.5 shrink-0 px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
                  isFull 
                    ? "bg-red-500/15 border-red-500/40 text-red-300"
                    : (isWarning ? "bg-amber-500/15 border-amber-500/40 text-amber-300" : "bg-emerald-500/15 border-emerald-500/40 text-emerald-300")
                }`}
              >
                {isFull ? (
                  <AlertCircle className="w-3 h-3 text-red-400" />
                ) : (isWarning ? (
                  <AlertTriangle className="w-3 h-3 text-amber-400" />
                ) : (
                  <CheckCircle className="w-3 h-3 text-emerald-400" />
                ))}
                <span className="font-semibold text-white">{hosp.name.split(" ")[0]}</span>
                <span className="text-[10px] opacity-80">
                  ICU: {isFull ? "0 Beds (NO BED ALERT)" : `${freeICU} Free`}
                </span>
              </div>
            );
          })}
        </div>

        {/* Region Tag */}
        <div className="hidden lg:flex items-center space-x-1 shrink-0 pl-3 border-l border-slate-800 text-[10px] text-slate-400">
          <span>🇬🇭 Greater Accra Health Service</span>
        </div>
      </div>
    </div>
  );
}
