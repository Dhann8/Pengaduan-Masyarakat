import React from 'react';
import { FileText, CheckCircle2, Clock, AlertTriangle, ThumbsUp } from 'lucide-react';

export default function StatsSection({ stats }) {
  const statItems = [
    {
      label: "Total Laporan",
      value: stats.total.toLocaleString(),
      color: "text-slate-900",
      accent: "text-slate-500",
      icon: FileText
    },
    {
      label: "Tuntas Ditangani",
      value: stats.resolved.toLocaleString(),
      color: "text-emerald-700",
      accent: "text-emerald-500",
      icon: CheckCircle2
    },
    {
      label: "Dalam Proses",
      value: stats.in_progress.toLocaleString(),
      color: "text-amber-700",
      accent: "text-amber-500",
      icon: Clock
    },
    {
      label: "Kasus Siaga",
      value: stats.disaster_cases.toLocaleString(),
      color: "text-rose-700",
      accent: "text-rose-500",
      icon: AlertTriangle
    },
    {
      label: "Kepuasan Warga",
      value: stats.satisfaction_rate,
      color: "text-teal-700",
      accent: "text-teal-500",
      icon: ThumbsUp
    }
  ];

  return (
    <section className="py-6 sm:py-8 bg-slate-50/70 border-y border-slate-200/60">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {statItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={index}
                className="p-3.5 sm:p-4 rounded-xl bg-white border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-colors"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
                  <span className="truncate">{item.label}</span>
                  <Icon className={`w-3.5 h-3.5 ${item.accent} shrink-0`} />
                </div>
                <div className={`text-xl sm:text-2xl font-black tracking-tight ${item.color}`}>
                  {item.value}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
