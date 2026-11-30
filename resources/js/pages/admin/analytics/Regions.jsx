import React, { useState, useEffect } from 'react';
import { 
  Globe2, 
  MapPin, 
  TrendingUp, 
  CheckCircle2, 
  Layers,
  Compass,
  Mountain,
  ArrowUpRight
} from 'lucide-react';
import api from '../../../services/api';

export default function AdminAnalyticsRegions({ onSwitchTab }) {
  const [selectedWilayah, setSelectedWilayah] = useState('all');
  const [dbData, setDbData] = useState({
    summary: {
      total_locations: 0,
      total_resolved: 0,
      overall_rate: 0,
      top_cluster_name: 'Wilayah Barat',
      top_cluster_percent: 0,
    },
    clusters: []
  });

  useEffect(() => {
    let isMounted = true;
    api.getAdminRegions()
      .then((res) => {
        if (isMounted && res) {
          setDbData({
            summary: res.summary || {
              total_locations: 0,
              total_resolved: 0,
              overall_rate: 0,
              top_cluster_name: 'Semua Kluster',
              top_cluster_percent: 0,
            },
            clusters: Array.isArray(res.clusters) ? res.clusters : []
          });
        }
      })
      .catch((err) => console.log('Regions API error:', err));
    return () => {
      isMounted = false;
    };
  }, []);

  const regionalData = dbData.clusters;
  const summary = dbData.summary;

  const filtered = selectedWilayah === 'all' 
    ? regionalData 
    : regionalData.filter(r => r.id === selectedWilayah);

  return (
    <div className="space-y-5">
      
      {/* Top Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
          <div className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Total Titik Laporan Kab. Sumedang</div>
          <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">{summary.total_locations} Titik</div>
          <div className="text-[11px] text-teal-600 dark:text-teal-400 font-semibold mt-0.5">Terpetakan di {regionalData.length} Kluster Wilayah</div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
          <div className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Rasio Tuntas Rata-rata Pemkab</div>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1">{summary.overall_rate}%</div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">{summary.total_resolved} Kasus Berhasil Diselesaikan</div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
          <div className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Wilayah Paling Aktif</div>
          <div className="text-2xl font-black text-slate-800 dark:text-gray-100 mt-1">{summary.top_cluster_name}</div>
          <div className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">{summary.top_cluster_percent}% laporan dari total pengaduan</div>
        </div>
      </div>

      {/* Filter Wilayah Kecamatan */}
      <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-900 dark:text-white">Filter Kluster Wilayah Sumedang:</span>
          {onSwitchTab && (
            <button
              type="button"
              onClick={() => onSwitchTab('regions')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/40 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-800/60 transition-colors cursor-pointer inline-flex items-center gap-1"
            >
              <span>Master Wilayah</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            onClick={() => setSelectedWilayah('all')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
              selectedWilayah === 'all' 
                ? 'bg-gray-900 dark:bg-gray-700 text-white shadow-2xs' 
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Semua Kluster ({regionalData.length})
          </button>
          {regionalData.map(r => (
            <button
              key={r.id}
              onClick={() => setSelectedWilayah(r.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                selectedWilayah === r.id 
                  ? 'bg-teal-600 dark:bg-teal-700 text-white shadow-2xs' 
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {r.region.split(' (')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Regional Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item, idx) => (
          <div key={idx} className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2.5 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0 ring-2 ring-black/5"
                    style={{ backgroundColor: item.color || '#0ea5e9' }}
                  />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white truncate">{item.region}</h4>
                </div>
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/60 shrink-0">
                  {item.rate}% Tuntas
                </span>
              </div>

              {/* Stats Bar */}
              <div className="mt-3.5 space-y-1.5">
                <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 font-medium">
                  <span>Kontribusi Aduan Kab: <b className="text-gray-900 dark:text-white">{item.percent}%</b></span>
                  <span>{item.resolved} / {item.total} Selesai</span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2.5 overflow-hidden flex">
                  <div className="h-full bg-emerald-600" style={{ width: `${item.rate}%` }} />
                  <div className="h-full bg-amber-400" style={{ width: `${100 - item.rate}%` }} />
                </div>
              </div>

              {/* Status Breakdown Mini Grid */}
              <div className="grid grid-cols-3 gap-2 mt-3.5 text-center">
                <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs">
                  <div className="font-extrabold text-sm">{item.resolved}</div>
                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Tuntas</div>
                </div>
                <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-xs">
                  <div className="font-extrabold text-sm">{item.inProgress}</div>
                  <div className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold">Proses</div>
                </div>
                <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs">
                  <div className="font-extrabold text-sm">{item.pending}</div>
                  <div className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">Verifikasi</div>
                </div>
              </div>

              {/* Dominant issue & Top districts */}
              <div className="mt-3.5 text-xs text-gray-500 dark:text-gray-400 space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span>Kecamatan Tercakup:</span>
                  {item.topDistricts.map((dist, cIdx) => (
                    <span key={cIdx} className="bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-100 dark:border-teal-800/60 px-1.5 py-0.5 rounded text-[10px] font-medium">
                      {dist}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
