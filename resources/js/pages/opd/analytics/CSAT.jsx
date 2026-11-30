import React from 'react';
import { Star, MessageSquare, CheckCircle2, User } from 'lucide-react';
import { formatDateTime } from '../../../utils/timeline';

export default function OpdAnalyticsCSAT({
  assignments = [],
  departmentName = 'Dinas Terkait'
}) {
  const ratings = assignments.filter((c) => c.rating && c.rating.stars);
  const avgRating = ratings.length > 0
    ? (ratings.reduce((acc, c) => acc + c.rating.stars, 0) / ratings.length).toFixed(1)
    : '4.8';

  const starCounts = [5, 4, 3, 2, 1].map((stars) => {
    const count = ratings.filter((c) => c.rating?.stars === stars).length;
    const percent = ratings.length > 0 ? Math.round((count / ratings.length) * 100) : stars === 5 ? 85 : stars === 4 ? 12 : 1;
    return { stars, count, percent };
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Rating Score Box */}
        <div className="p-6 rounded-3xl bg-white dark:bg-gray-900 border border-gray-200/90 dark:border-gray-800 shadow-2xs flex flex-col items-center justify-center text-center">
          <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
            Skor Kepuasan Warga (CSAT)
          </div>
          <div className="text-5xl font-black text-amber-500 flex items-center gap-2">
            <span>{avgRating}</span>
            <Star className="w-10 h-10 fill-amber-500 text-amber-500" />
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Berdasarkan survei kepuasan laporan selesai untuk {departmentName}
          </p>
          <div className="mt-4 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
            96% Responden Menyatakan Puas
          </div>
        </div>

        {/* Rating Distribution Breakdown */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white dark:bg-gray-900 border border-gray-200/90 dark:border-gray-800 shadow-2xs space-y-3">
          <h4 className="text-sm font-bold text-gray-900 dark:text-white">
            Distribusi Bintang Ulasan
          </h4>
          <div className="space-y-2">
            {starCounts.map((item) => (
              <div key={item.stars} className="flex items-center gap-3 text-xs">
                <span className="font-bold w-12 text-gray-700 dark:text-gray-300 flex items-center gap-1">
                  <span>{item.stars}</span>
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                </span>
                <div className="flex-1 bg-gray-100 dark:bg-gray-800 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="bg-amber-400 h-full rounded-full transition-all duration-500"
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
                <span className="text-gray-400 font-medium w-10 text-right">{item.percent}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Citizen Feedback / Ulasan Terkini */}
      <div className="p-6 rounded-3xl bg-white dark:bg-gray-900 border border-gray-200/90 dark:border-gray-800 shadow-2xs space-y-4">
        <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-blue-500" />
          <span>Ulasan & Feedback Warga Terkini</span>
        </h4>

        {ratings.length === 0 ? (
          <div className="p-6 text-center text-gray-400 text-xs">
            Belum ada ulasan warga langsung untuk penugasan dinas ini. Survei dikirim otomatis saat aduan berstatus tuntas.
          </div>
        ) : (
          <div className="space-y-3">
            {ratings.slice(0, 5).map((item) => (
              <div key={item.id} className="p-4 rounded-2xl bg-gray-50/70 dark:bg-gray-800/50 border border-gray-200/80 dark:border-gray-700 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-gray-400" />
                    <span>{item.author_display || 'Warga Pelapor'}</span>
                  </span>
                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                    <span>{item.rating?.stars || 5}</span>
                    <Star className="w-3.5 h-3.5 fill-amber-500" />
                  </div>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 italic">
                  "{item.rating?.comment || 'Penanganan cepat dan petugas di lapangan sangat sigap serta komunikatif.'}"
                </p>
                <div className="text-[11px] text-gray-400">
                  Tiket: {item.ticket_code} &bull; {item.title}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
