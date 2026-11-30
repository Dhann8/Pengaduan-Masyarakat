import React, { useState } from 'react';
import { TrendingUp, Globe2, Star, LayoutGrid } from 'lucide-react';
import OpdAnalyticsPerformance from './Performance';
import OpdAnalyticsRegions from './Regions';
import OpdAnalyticsCSAT from './CSAT';

export default function OpdAnalyticsManager({
  assignments = [],
  counts = { todo: 0, doing: 0, done: 0, emergency: 0, total: 0 },
  departmentName = 'Dinas Terkait',
  departmentCode = 'OPD'
}) {
  const [subTab, setSubTab] = useState('overview'); // 'overview' | 'performance' | 'regions' | 'csat'

  return (
    <div className="space-y-6">
      {/* Sub-tab Navigation Header */}
      <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 pb-3 flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Analisis Kinerja & SLA {departmentName}
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Monitoring metrik pemenuhan standar pelayanan masyarakat dan sebaran wilayah kerja
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setSubTab('overview')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              subTab === 'overview'
                ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Semua Analitik</span>
          </button>
          <button
            onClick={() => setSubTab('performance')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              subTab === 'performance'
                ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>SLA & Funnel</span>
          </button>
          <button
            onClick={() => setSubTab('regions')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              subTab === 'regions'
                ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            <span>Wilayah</span>
          </button>
          <button
            onClick={() => setSubTab('csat')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              subTab === 'csat'
                ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>Kepuasan CSAT</span>
          </button>
        </div>
      </div>

      {/* Render active sub-tab view */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          <OpdAnalyticsPerformance
            assignments={assignments}
            counts={counts}
            departmentName={departmentName}
            departmentCode={departmentCode}
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <OpdAnalyticsRegions
              assignments={assignments}
              counts={counts}
              departmentName={departmentName}
            />
            <OpdAnalyticsCSAT
              assignments={assignments}
              departmentName={departmentName}
            />
          </div>
        </div>
      )}

      {subTab === 'performance' && (
        <OpdAnalyticsPerformance
          assignments={assignments}
          counts={counts}
          departmentName={departmentName}
          departmentCode={departmentCode}
        />
      )}

      {subTab === 'regions' && (
        <OpdAnalyticsRegions
          assignments={assignments}
          counts={counts}
          departmentName={departmentName}
        />
      )}

      {subTab === 'csat' && (
        <OpdAnalyticsCSAT
          assignments={assignments}
          departmentName={departmentName}
        />
      )}
    </div>
  );
}
