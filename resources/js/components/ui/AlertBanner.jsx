import React from 'react';
import { AlertCircle, ChevronRight } from 'lucide-react';

export default function AlertBanner({ activeAlert, onSelectComplaint }) {
  if (!activeAlert) return null;

  return (
    <div id="tanggap-bencana" className="bg-rose-50/90 border-b border-rose-200/70 py-2 sm:py-2.5 transition-all">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
        <div className="flex items-center justify-between gap-3 text-xs">
          
          {/* Left: Minimal Tag & Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 text-white font-bold text-[10px] tracking-wide shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
              SIAGA
            </span>
            <span className="text-slate-800 font-semibold truncate">
              {activeAlert.title}
            </span>
            <span className="hidden md:inline text-slate-400">•</span>
            <span className="hidden md:inline text-slate-500 truncate">
              {activeAlert.location_name}
            </span>
          </div>

          {/* Right: Quick Action */}
          <button
            onClick={() => onSelectComplaint(activeAlert)}
            className="inline-flex items-center gap-1 text-rose-700 hover:text-rose-800 font-bold shrink-0 hover:underline cursor-pointer ml-auto"
          >
            <span>Lihat Info</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

        </div>
      </div>
    </div>
  );
}
