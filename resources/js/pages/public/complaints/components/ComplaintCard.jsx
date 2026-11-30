import React from 'react';
import { Heart, ArrowUpRight } from 'lucide-react';

export default function ComplaintCard({ complaint, onSelect, onToggleSupport, isSupported }) {
  const isResolved = complaint.status === 'resolved';

  return (
    <div 
      onClick={() => onSelect(complaint)}
      className="group bg-white rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer hover:border-slate-300"
    >
      <div>
        {/* Card Image */}
        <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
          <img
            src={complaint.thumbnail || complaint.before_image || (complaint.attachments && complaint.attachments[0]?.file_path) || 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80'}
            alt={complaint.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80';
            }}
            loading="lazy"
          />

          {/* Top Floating Badges */}
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-white/95 text-slate-800 backdrop-blur-xs shadow-2xs">
              {complaint.category?.name || 'Umum'}
            </span>

            <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold shadow-2xs ${
              isResolved 
                ? 'bg-emerald-600 text-white' 
                : 'bg-amber-500 text-white'
            }`}>
              {isResolved ? 'Selesai' : 'Proses'}
            </span>
          </div>

          {/* Bottom Floating Ticket Code */}
          <div className="absolute bottom-2 left-2.5">
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/60 text-white backdrop-blur-xs">
              {complaint.ticket_code}
            </span>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-4 sm:p-5">
          {/* Department */}
          <span className="text-[11px] font-semibold text-teal-700 block mb-1">
            {complaint.department?.name || 'Dinas Terkait'}
          </span>

          {/* Title */}
          <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-2 leading-snug">
            {complaint.title}
          </h3>

          {/* Description Snippet */}
          <p className="mt-1.5 text-xs text-slate-500 line-clamp-2 leading-relaxed">
            {complaint.description}
          </p>

          {/* Location & Date */}
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="truncate pr-2">{complaint.location_name}</span>
            <span className="shrink-0 text-slate-400">{complaint.incident_date}</span>
          </div>
        </div>
      </div>

      {/* Card Footer Actions */}
      <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-0 flex items-center justify-between gap-2 border-t border-slate-50">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSupport(complaint.id);
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            isSupported
              ? "bg-rose-50 text-rose-700 border border-rose-200"
              : "bg-slate-50 text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isSupported ? "fill-rose-500 text-rose-500" : ""}`} />
          <span>{complaint.support_count} Terdampak</span>
        </button>

        <span className="text-xs font-bold text-teal-700 flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
          <span>Detail</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </div>

    </div>
  );
}
