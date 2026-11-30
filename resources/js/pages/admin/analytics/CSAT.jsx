import React, { useState, useEffect } from 'react';
import { 
  Star, 
  PieChart, 
  MessageSquare, 
  CheckCircle2, 
  RefreshCw
} from 'lucide-react';
import { api } from '../../../services/api';

export default function AdminAnalyticsCSAT({ onSwitchTab }) {
  const [loading, setLoading] = useState(false);
  const [csatMetrics, setCsatMetrics] = useState({
    csat_score: 0,
    positive_rate: 0,
    total_reviews: 0,
    top_category: '-',
    top_category_percent: 0
  });

  const [categoryStats, setCategoryStats] = useState([]);
  const [ratingDistribution, setRatingDistribution] = useState([]);
  const [citizenReviews, setCitizenReviews] = useState([]);

  // Fetch real database records via API
  const loadCSATData = () => {
    setLoading(true);
    api.getAdminCSAT()
      .then((res) => {
        if (res) {
          setCsatMetrics({
            csat_score: res.csat_score ?? 0,
            positive_rate: res.positive_rate ?? 0,
            total_reviews: res.total_reviews ?? 0,
            top_category: res.top_category || '-',
            top_category_percent: res.top_category_percent ?? 0
          });
          setCategoryStats(Array.isArray(res.category_stats) ? res.category_stats : []);
          setRatingDistribution(Array.isArray(res.rating_distribution) ? res.rating_distribution : []);
          setCitizenReviews(Array.isArray(res.citizen_reviews) ? res.citizen_reviews : []);
        }
      })
      .catch((err) => console.log('CSAT API error:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCSATData();
  }, []);

  const totalTickets = categoryStats.reduce((acc, cat) => acc + (Number(cat.count) || 0), 0);

  return (
    <div className="space-y-5">
      
      {/* Top Banner KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
          <div className="text-xs text-gray-500 dark:text-gray-400 font-semibold flex items-center justify-between">
            <span>Skor Kepuasan Publik (CSAT)</span>
            {loading && <RefreshCw className="w-3.5 h-3.5 text-teal-600 animate-spin" />}
          </div>
          <div className="text-2xl font-black text-amber-500 flex items-center gap-1.5 mt-1">
            <span>{csatMetrics.csat_score}</span>
            <span className="text-sm text-gray-400 font-medium">/ 5.0</span>
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
            {csatMetrics.positive_rate}% Pengguna Memberikan Respon Positif
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
          <div className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Total Ulasan Masuk</div>
          <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">{csatMetrics.total_reviews} Ulasan</div>
          <div className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">Tervalidasi setelah status laporan tuntas</div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
          <div className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Kategori Terbanyak Ditangani</div>
          <div className="text-2xl font-black text-rose-600 mt-1 line-clamp-1">{totalTickets > 0 ? csatMetrics.top_category : '-'}</div>
          <div className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
            {totalTickets > 0 ? `${csatMetrics.top_category_percent}% dari keseluruhan aduan warga` : 'Belum ada aduan masuk'}
          </div>
        </div>
      </div>

      {/* Grid: Donut Kategori & CSAT Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* DONUT CHART KATEGORI */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <PieChart className="w-4 h-4 text-slate-700 dark:text-gray-300" />
                <span>Distribusi Kategori Pengaduan</span>
              </h3>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 items-center gap-5">
              <div className="relative flex items-center justify-center">
                <svg className="w-40 h-40 -rotate-90 transform" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="38" fill="transparent" stroke="#f3f4f6" strokeWidth="12" className="dark:stroke-gray-800" />
                  {totalTickets > 0 && (() => {
                    let accumulated = 0;
                    const circumference = 238.76;
                    return categoryStats.filter(c => (c.count || 0) > 0).map((cat, i) => {
                      const strokeLength = (cat.percent / 100) * circumference;
                      const offset = (accumulated / 100) * circumference;
                      accumulated += cat.percent;
                      return (
                        <circle
                          key={i}
                          cx="50"
                          cy="50"
                          r="38"
                          fill="transparent"
                          stroke={cat.color}
                          strokeWidth="12"
                          strokeDasharray={`${strokeLength} ${circumference - strokeLength}`}
                          strokeDashoffset={-offset}
                        />
                      );
                    });
                  })()}
                </svg>

                <div className="absolute text-center">
                  <div className="text-2xl font-black text-gray-900 dark:text-white">
                    {totalTickets}
                  </div>
                  <div className="text-[10px] uppercase font-bold text-gray-400 dark:text-gray-500">Total Tiket</div>
                </div>
              </div>

              <div className="space-y-2">
                {categoryStats.map((cat, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                      <span className="font-medium text-gray-700 dark:text-gray-300 line-clamp-1">{cat.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <span className="font-bold text-gray-900 dark:text-white">{cat.percent}%</span>
                      <span className="text-[10px] text-gray-400 font-mono">({cat.count})</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>
              Kategori dominan:{' '}
              {totalTickets > 0 && csatMetrics.top_category && csatMetrics.top_category !== '-' ? (
                <b className="text-rose-700 dark:text-rose-400 font-bold">
                  {csatMetrics.top_category} ({csatMetrics.top_category_percent}%)
                </b>
              ) : (
                <span className="text-gray-400 font-medium">Belum ada aduan</span>
              )}
            </span>
            <button 
              onClick={() => onSwitchTab('categories')}
              className="text-gray-800 dark:text-gray-200 font-bold hover:underline cursor-pointer"
            >
              Master Kategori &rarr;
            </button>
          </div>
        </div>

        {/* CSAT 5 BINTANG RATINGS */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                <span>Distribusi Bintang Kepuasan (CSAT)</span>
              </h3>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/60">
                {csatMetrics.positive_rate}% Sangat Puas
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {ratingDistribution.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 text-xs">
                  <div className="w-16 flex items-center gap-1 font-semibold text-gray-700 dark:text-gray-300 shrink-0">
                    <span>{item.stars}</span>
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                  </div>

                  <div className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-full h-2.5 overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${item.percent}%`, backgroundColor: item.color }}
                    />
                  </div>

                  <div className="w-24 text-right font-mono shrink-0">
                    <span className="font-bold text-gray-900 dark:text-white">{item.percent}%</span>
                    <span className="text-[10px] text-gray-400 ml-1">({item.count})</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>Rata-rata rating kepuasan: <b className="text-amber-600 dark:text-amber-400 font-bold">⭐ {csatMetrics.csat_score} / 5.0</b></span>
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{csatMetrics.total_reviews > 0 ? 'Tervalidasi Pelapor' : 'Belum Ada Penilaian'}</span>
          </div>
        </div>

      </div>

      {/* Tabel Kategori Lengkap & Sampel Ulasan */}
      <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800 mb-3">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">Ulasan & Testimoni Masyarakat Terkini</h3>
          <span className="text-xs text-gray-400 dark:text-gray-400">Verifikasi transparansi penanganan</span>
        </div>

        {citizenReviews.length === 0 ? (
          <div className="py-8 text-center text-gray-400 dark:text-gray-500 text-xs font-medium">
            Belum ada ulasan masyarakat yang masuk.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {citizenReviews.map((rev, idx) => (
              <div key={idx} className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="font-bold text-xs text-gray-900 dark:text-white">{rev.author}</div>
                    <div className="flex items-center text-amber-400">
                      {[...Array(rev.stars)].map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-amber-400" />
                      ))}
                    </div>
                  </div>
                  <div className="text-[10px] font-mono text-gray-500 dark:text-gray-400 mb-2">Tiket: {rev.ticket}</div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed italic">
                    "{rev.comment}"
                  </p>
                </div>
                <div className="text-[10px] text-gray-400 dark:text-gray-500 mt-3 pt-2 border-t border-gray-200/60 dark:border-gray-700">
                  {rev.date}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
