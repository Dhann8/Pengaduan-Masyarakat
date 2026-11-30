import React, { useMemo } from 'react';
import { MapPin, Globe2 } from 'lucide-react';

export default function OpdAnalyticsRegions({
  assignments = [],
  counts = { total: 0 },
  departmentName = 'Dinas Terkait'
}) {
  // Breakdown penugasan berdasarkan wilayah / kecamatan
  const regionBreakdown = useMemo(() => {
    const map = {};
    assignments.forEach((c) => {
      const reg = c.region || c.location_name?.split(',')[1]?.trim() || c.location_name || 'Wilayah Sumedang';
      map[reg] = (map[reg] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [assignments]);

  return (
    <div className="p-6 rounded-3xl bg-white dark:bg-gray-900 border border-gray-200/90 dark:border-gray-800 shadow-2xs space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Globe2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>Sebaran Wilayah Penugasan di Kabupaten Sumedang</span>
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Konsentrasi titik penanganan laporan masyarakat oleh {departmentName}
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
          {regionBreakdown.length} Titik Kecamatan
        </span>
      </div>

      <div className="space-y-3">
        {regionBreakdown.length === 0 ? (
          <p className="text-xs text-gray-400 py-8 text-center">Belum ada data wilayah penugasan yang tercatat.</p>
        ) : (
          regionBreakdown.map((reg, idx) => {
            const percent = counts.total > 0 ? Math.round((reg.count / counts.total) * 100) : 0;
            return (
              <div key={idx} className="space-y-1.5 p-3 rounded-2xl hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition-colors">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-blue-500" />
                    <span>{reg.name}</span>
                  </span>
                  <span className="font-semibold text-gray-500">{reg.count} Kasus ({percent}%)</span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-gray-800 h-2.5 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full rounded-full transition-all duration-500" style={{ width: `${percent}%` }} />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
