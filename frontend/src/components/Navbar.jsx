import React from "react";
import { Ambulance, Sparkles, Phone, RotateCcw } from "lucide-react";

export default function Navbar({ activeTab, setActiveTab, onRefresh }) {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-100 shadow-xs">
      <div className="max-w-md sm:max-w-2xl mx-auto px-4 py-3">
        {/* Top Minimalist Brand Row */}
        <div className="flex items-center justify-between">
          {/* Brand: billybed */}
          <div 
            onClick={() => setActiveTab("dispatch")}
            className="flex items-center space-x-2 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm">
              <Ambulance className="w-4 h-4" />
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="text-xl font-black tracking-tight text-slate-900">
                billy<span className="text-blue-600">bed</span>
              </span>
            </div>
          </div>

          {/* Right Action: NAS 193 Emergency Call & Refresh */}
          <div className="flex items-center space-x-2">
            <a
              href="tel:193"
              className="flex items-center space-x-1 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition-colors"
            >
              <Phone className="w-3 h-3" />
              <span>193</span>
            </a>
            <button
              onClick={onRefresh}
              title="Refresh Live Beds"
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sleek 2-View Switcher: Ambulance Dispatch vs AI Predictions */}
        <div className="mt-3 flex p-1 bg-slate-100 rounded-xl">
          <button
            onClick={() => setActiveTab("dispatch")}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-all ${
              activeTab === "dispatch"
                ? "bg-white text-blue-600 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Ambulance className="w-3.5 h-3.5" />
            <span>Ambulance Dispatch</span>
          </button>

          <button
            onClick={() => setActiveTab("predictions")}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-all ${
              activeTab === "predictions"
                ? "bg-white text-blue-600 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Predictions</span>
          </button>
        </div>
      </div>
    </header>
  );
}
