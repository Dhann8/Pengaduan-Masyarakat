import React from 'react';
import { FileEdit, ShieldCheck, Wrench, CheckCircle, ArrowRight } from 'lucide-react';

export default function HowItWorks({ onOpenCreateModal }) {
  const steps = [
    {
      step: "01",
      title: "Kirim Laporan & Foto Bukti",
      desc: "Tuliskan keluhan atau insiden dengan detail. Sertakan foto dokumentasi lokasi kejadian dan pilih mode privasi (Publik/Anonim).",
      icon: FileEdit,
      color: "teal"
    },
    {
      step: "02",
      title: "Verifikasi & Disposisi",
      desc: "Admin memvalidasi keabsahan laporan dalam waktu kurang dari 30 menit dan meneruskannya ke dinas/satuan kerja teknis (BPBD, PUPR, DLH).",
      icon: ShieldCheck,
      color: "emerald"
    },
    {
      step: "03",
      title: "Tindakan di Lapangan",
      desc: "Petugas terjun langsung ke titik lokasi, melakukan investigasi perbaikan, serta mengunggah pembaruan status dan foto progres penanganan.",
      icon: Wrench,
      color: "amber"
    },
    {
      step: "04",
      title: "Penyelesaian & Ulasan",
      desc: "Laporan dinyatakan tuntas dengan bukti foto before-after. Anda menerima notifikasi dan dapat memberikan rating kepuasan pelayanan.",
      icon: CheckCircle,
      color: "sky"
    }
  ];

  return (
    <section id="cara-kerja" className="py-10 sm:py-16 bg-slate-50/60 border-t border-slate-200/60">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
          <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Bagaimana Pengaduan Diproses?
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-500">
            Alur kerja transparan dari pelaporan awal hingga verifikasi bukti penanganan di lapangan.
          </p>
        </div>

        {/* 4 Steps Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {steps.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={index}
                className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-2xl font-black text-slate-300">
                      {item.step}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>

                  <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1.5">
                    {item.title}
                  </h3>

                  <p className="text-xs text-slate-500 leading-relaxed">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-semibold text-teal-700">
                  Tahap {item.step} dari 04
                </div>
              </div>
            );
          })}
        </div>

        {/* CTA Card */}
        <div className="mt-10 p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-teal-700 to-emerald-700 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md shadow-teal-900/10">
          <div>
            <h3 className="text-base sm:text-xl font-bold">Punya Laporan Masalah di Sekitar Anda?</h3>
            <p className="mt-1 text-xs sm:text-sm text-teal-100 max-w-xl">
              Laporan Anda langsung diteruskan ke instansi dinas penanggung jawab.
            </p>
          </div>
          <button
            onClick={onOpenCreateModal}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white text-teal-800 font-bold text-xs sm:text-sm shadow-xs hover:bg-teal-50 transition-colors shrink-0 cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>Mulai Buat Pengaduan</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </section>
  );
}
