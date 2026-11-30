import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  Timer,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  BellRing,
  Eye,
  ShieldCheck,
  X
} from 'lucide-react';
import api from '../../../services/api';

const PERIOD_OPTIONS = [
  { key: 'weekly', label: 'Mingguan' },
  { key: 'monthly', label: 'Bulanan' },
  { key: 'yearly', label: 'Tahunan' }
];

const URGENCY_BADGE_MAP = {
  red: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
  amber: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
  blue: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/70',
  slate: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700'
};

export default function AdminAnalyticsTrends({
  complaints = [],
  onFilterByUrgency,
  onSelectComplaint,
  onWarningSent
}) {
  const [period, setPeriod] = useState('monthly');
  const [isLoading, setIsLoading] = useState(true);
  const [sendingTicket, setSendingTicket] = useState(null);
  const [warnedTickets, setWarnedTickets] = useState({});
  const [toast, setToast] = useState(null);

  const [trendData, setTrendData] = useState({
    total_complaints: 0,
    completion_rate: 0,
    avg_response_hours: 0,
    target_initial_response_hours: '4.0',
    sla_compliance: '0%',
    sla_compliance_rate: 0,
    pipeline_funnel: [],
    sla_tiers: [],
    sla_watchlist: []
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchTrends = useCallback((selectedPeriod) => {
    let isMounted = true;
    setIsLoading(true);

    api.getAdminTrends(selectedPeriod)
      .then((res) => {
        if (isMounted && res) {
          setTrendData({
            total_complaints: res.total_complaints ?? 0,
            completion_rate: res.completion_rate ?? 0,
            avg_response_hours: res.avg_response_hours ?? 0,
            target_initial_response_hours: res.target_initial_response_hours ?? '4.0',
            sla_compliance: res.sla_compliance ?? '0%',
            sla_compliance_rate: res.sla_compliance_rate ?? 0,
            pipeline_funnel: res.pipeline_funnel || [],
            sla_tiers: res.sla_tiers || [],
            sla_watchlist: res.sla_watchlist || []
          });
        }
      })
      .catch((err) => console.log('Trends API fetch error:', err))
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    return fetchTrends(period);
  }, [period, fetchTrends]);

  const handleSendWarning = async (ticket) => {
    if (sendingTicket === ticket.ticket_code) return;
    setSendingTicket(ticket.ticket_code);

    try {
      const res = await api.sendSlaWarning(ticket.ticket_code);
      setWarnedTickets((prev) => ({ ...prev, [ticket.ticket_code]: true }));
      showToast(res?.message || `Peringatan eskalasi SLA berhasil dikirim untuk ${ticket.ticket_code}.`, 'success');
      if (onWarningSent) onWarningSent();
    } catch (err) {
      showToast(err?.message || 'Gagal mengirim peringatan SLA.', 'error');
    } finally {
      setSendingTicket(null);
    }
  };

  const pipelineFunnel = trendData.pipeline_funnel;
  const slaTiers = trendData.sla_tiers;
  const slaWatchlist = trendData.sla_watchlist;

  const isResponseWithinTarget = Number(trendData.avg_response_hours) <= Number(trendData.target_initial_response_hours);

  return (
    <div className="space-y-5">
      {/* Toast Feedback */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-[120] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border ${
            toast.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/90 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
              : 'bg-emerald-50 dark:bg-emerald-950/90 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span className="text-xs font-bold">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Bar + Filter Periode Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-gray-900 px-5 py-3.5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
        <div>
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">
            Evaluasi Pipeline Tiket & Kepatuhan SLA
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Pemantauan real-time efisiensi alur penanganan dan kepatuhan tenggat waktu OPD ({trendData.total_complaints} aduan pada periode terpilih)
          </p>
        </div>

        {/* Toggle Mingguan | Bulanan | Tahunan */}
        <div
          className="inline-flex items-center p-1 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 self-start sm:self-auto"
          role="group"
          aria-label="Filter Periode SLA"
        >
          {PERIOD_OPTIONS.map((opt) => {
            const active = period === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setPeriod(opt.key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 shadow-2xs border border-gray-200/80 dark:border-gray-700'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Banner KPI (3 Kartu Utama) */}
      <div className={`grid grid-cols-1 sm:grid-cols-3 gap-3.5 transition-opacity ${isLoading ? 'opacity-60' : 'opacity-100'}`}>
        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
          <div className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Tingkat Kelolosan Penanganan</div>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1">{trendData.completion_rate}%</div>
          <div className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">Persentase aduan tuntas dari total laporan</div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
          <div className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Rata-rata Waktu Respon Awal</div>
          <div className={`text-2xl font-black mt-1 ${isResponseWithinTarget ? 'text-blue-700 dark:text-blue-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {trendData.avg_response_hours} Jam
          </div>
          <div className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
            Target batas waktu maksimal: {trendData.target_initial_response_hours} Jam
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
          <div className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Tingkat Kepatuhan SLA</div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{trendData.sla_compliance}</div>
          <div className={`text-[11px] font-bold mt-0.5 ${trendData.sla_compliance_rate >= 85 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
            {trendData.sla_compliance_rate >= 85 ? '▲' : '▼'} Berdasarkan pemantauan tenggat SLA real-time
          </div>
        </div>
      </div>

      {/* 1. PIPELINE & FUNNEL KONVERSI PENANGANAN PENGADUAN */}
      <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800 gap-3">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Pipeline & Funnel Konversi Penanganan Pengaduan</span>
            </h3>
            <span className="text-xs text-gray-400 dark:text-gray-400">
              Tahapan proses dan rata-rata waktu tempuh dari laporan masuk hingga penyelesaian tuntas
            </span>
          </div>
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800/60 shrink-0">
            Efisiensi {trendData.completion_rate}%
          </span>
        </div>

        <div className="mt-5 space-y-3.5">
          {pipelineFunnel.map((step, idx) => (
            <div key={idx} className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/70 dark:border-gray-700">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-gray-800 dark:text-gray-200 mb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span>{step.stage}</span>
                  {idx > 0 && step.avg_duration_label && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60">
                      <Clock className="w-3 h-3" />
                      Rata-rata: {step.avg_duration_label}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-gray-500 dark:text-gray-400 text-[11px]">{step.count} Laporan</span>
                  <span className="text-gray-900 dark:text-white font-bold w-12 text-right">{step.percent}%</span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${step.color}`}
                  style={{ width: `${step.percent}%` }}
                />
              </div>

              <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5">
                {step.note}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. MATRIKS TINGKAT KEDARURATAN & TARGET WAKTU TANGGAP (SLA) */}
      <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Timer className="w-4 h-4 text-slate-700 dark:text-gray-300" />
              <span>Matriks Tingkat Kedaruratan & Target Waktu Tanggap (SLA)</span>
            </h3>
            <span className="text-xs text-gray-400 dark:text-gray-400">
              Klik kartu untuk melihat daftar pengaduan terfilter berdasarkan tingkat kedaruratan
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {slaTiers.map((tier, idx) => (
            <button
              key={tier.code || idx}
              type="button"
              onClick={() => onFilterByUrgency && onFilterByUrgency(tier.code)}
              className="group text-left p-4 rounded-xl bg-gray-50 dark:bg-gray-800/60 hover:bg-white dark:hover:bg-gray-800 border border-gray-200/80 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
            >
              <div className="w-full">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-gray-900 dark:text-white mb-1">
                  <span className="flex items-center gap-1.5 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    <span>{tier.label}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${tier.badge} dark:bg-opacity-20`}>
                    Batas: {tier.target}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mt-2.5 mb-2 font-medium">
                  <span>
                    Volume: <b className="text-gray-800 dark:text-gray-200">{tier.count} Kasus</b> ({tier.percent}%)
                  </span>
                  <span
                    className={`font-bold ${
                      tier.overdue_count > 0
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {tier.compliance}
                  </span>
                </div>

                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-500 ${tier.color}`} style={{ width: `${tier.percent}%` }} />
                </div>

                <div className="mt-2 flex items-center justify-between text-[10px] text-gray-400 dark:text-gray-500">
                  <span>Target Tuntas: &lt; {tier.max_resolution_hours || 24} Jam</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400 group-hover:underline">
                    Lihat Data Pengaduan →
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 3. DAFTAR TIKET MELANGGAR BATAS SLA (SLA BREACH & WATCHLIST) */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs overflow-hidden">
        <div className="p-5 pb-3.5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>Daftar Tiket Melanggar Batas SLA (SLA Breach & Watchlist)</span>
            </h3>
            <span className="text-xs text-gray-400 dark:text-gray-400">
              Tiket aktif berstatus Overdue atau Kritis (sisa waktu &lt; 20% dari batas SLA)
            </span>
          </div>

          {slaWatchlist.length > 0 && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
              {slaWatchlist.length} Tiket Perlu Perhatian
            </span>
          )}
        </div>

        {slaWatchlist.length === 0 ? (
          <div className="p-8 text-center bg-emerald-50/40 dark:bg-emerald-950/20">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3 border border-emerald-200 dark:border-emerald-800">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
              Seluruh Penanganan OPD Berjalan Sesuai Target SLA
            </p>
            <p className="text-xs text-emerald-600/80 dark:text-emerald-400/80 mt-1">
              Tidak ada tiket aktif yang melewati batas waktu atau memasuki zona kritis pada periode ini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-gray-50/90 dark:bg-gray-800/80 border-b border-gray-200/70 dark:border-gray-700 text-gray-500 dark:text-gray-400 font-extrabold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-5">Nomor Tiket</th>
                  <th className="py-3 px-4">Tingkat Kedaruratan</th>
                  <th className="py-3 px-4">Instansi OPD Penanggung Jawab</th>
                  <th className="py-3 px-4">Durasi Berjalan vs Batas SLA</th>
                  <th className="py-3 px-5 text-right">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {slaWatchlist.map((item) => {
                  const isOverdue = item.breach_status === 'overdue';
                  const urgencyBadge = URGENCY_BADGE_MAP[item.urgency?.badge_color] || URGENCY_BADGE_MAP.blue;
                  const alreadyWarned = Boolean(warnedTickets[item.ticket_code]);
                  const isSending = sendingTicket === item.ticket_code;

                  return (
                    <tr key={item.ticket_code} className="hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-mono font-bold text-gray-900 dark:text-white">{item.ticket_code}</div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-1 max-w-[240px]" title={item.title}>
                          {item.title}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${urgencyBadge}`}>
                          {item.urgency?.name}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-gray-800 dark:text-gray-200">
                          {item.department?.name || 'Belum Didisposisi'}
                        </div>
                        <div className="text-[10px] text-gray-400 dark:text-gray-500">
                          Status: {item.status_label || item.status}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              isOverdue
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                            }`}
                          >
                            {isOverdue ? 'Overdue' : 'Kritis'}
                          </span>
                          <span className="font-bold text-gray-800 dark:text-gray-200">
                            {item.elapsed_label} / {item.sla_limit_label}
                          </span>
                        </div>
                        <div className={`text-[11px] font-semibold mt-0.5 ${isOverdue ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'}`}>
                          {item.remaining_label}
                        </div>
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectComplaint && onSelectComplaint(item.ticket_code)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detail</span>
                          </button>

                          <button
                            type="button"
                            disabled={isSending || alreadyWarned}
                            onClick={() => handleSendWarning(item)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                              alreadyWarned
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 cursor-default'
                                : 'bg-rose-600 hover:bg-rose-700 text-white border-rose-600 cursor-pointer disabled:opacity-60'
                            }`}
                          >
                            <BellRing className="w-3.5 h-3.5" />
                            <span>
                              {isSending ? 'Mengirim...' : alreadyWarned ? 'Terkirim' : 'Kirim Peringatan'}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
