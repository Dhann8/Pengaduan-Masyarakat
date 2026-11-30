import React from 'react';
import { PhoneCall, ShieldAlert, Flame, HeartPulse, Zap } from 'lucide-react';
const emergencyContacts = [
  { name: "Call Center Sumedang Simpati", number: "112", agency: "Posko Darurat & Pengaduan Terpadu Kab. Sumedang", icon: "PhoneCall", color: "rose" },
  { name: "Pusdalops BPBD Kab. Sumedang", number: "0811-2030-117", agency: "Badan Penanggulangan Bencana Daerah", icon: "ShieldAlert", color: "amber" },
  { name: "UPT Damkar Kab. Sumedang", number: "113 / 0261-201113", agency: "Pemadam Kebakaran & Evakuasi Satpol PP", icon: "Flame", color: "orange" },
  { name: "SPGDT Ambulans Dinkes 119", number: "119 / 0812-2200-0119", agency: "Gawat Darurat Medis 24 Jam Sumedang", icon: "HeartPulse", color: "emerald" },
  { name: "Contact Center PLN UP3 Sumedang", number: "123", agency: "Gangguan Listrik & Tiang Roboh", icon: "Zap", color: "sky" },
  { name: "Polres Sumedang (SPKT)", number: "110 / 0261-201110", agency: "Sentra Pelayanan Kepolisian Terpadu", icon: "PhoneCall", color: "rose" }
];

export default function EmergencyHotlines() {
  const getIcon = (iconName) => {
    switch (iconName) {
      case 'PhoneCall': return <PhoneCall className="w-5 h-5 text-rose-600" />;
      case 'ShieldAlert': return <ShieldAlert className="w-5 h-5 text-amber-600" />;
      case 'Flame': return <Flame className="w-5 h-5 text-orange-600" />;
      case 'HeartPulse': return <HeartPulse className="w-5 h-5 text-emerald-600" />;
      case 'Zap': return <Zap className="w-5 h-5 text-sky-600" />;
      default: return <PhoneCall className="w-5 h-5 text-slate-600" />;
    }
  };

  return (
    <section id="hotline-darurat" className="py-10 sm:py-16 bg-white border-t border-slate-200/60">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
        
        <div className="mb-6 sm:mb-8">
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-rose-600 bg-rose-50 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full border border-rose-200/80">
            Bantuan Cepat 24 Jam
          </span>
          <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
            Kontak Posko Darurat & Penyelamatan
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Akses cepat panggilan darurat medis, penanggulangan bencana, dan kebakaran yang mengancam keselamatan warga.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-5">
          {emergencyContacts.map((contact, index) => (
            <div
              key={index}
              className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:border-slate-300 hover:bg-white hover:shadow-xs transition-all flex sm:flex-col items-center sm:items-stretch justify-between gap-3"
            >
              <div className="flex sm:block items-center gap-3 min-w-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white shadow-2xs border border-slate-200/80 flex items-center justify-center shrink-0 sm:mb-3">
                  {getIcon(contact.icon)}
                </div>
                <div className="min-w-0">
                  <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider truncate">
                    {contact.agency}
                  </h4>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    {contact.name}
                  </p>
                  <p className="sm:hidden font-mono text-xs font-extrabold text-teal-800 mt-0.5">
                    {contact.number}
                  </p>
                </div>
              </div>

              {/* Desktop Number & Action */}
              <div className="hidden sm:flex mt-3 pt-3 border-t border-slate-200/70 items-center justify-between">
                <span className="font-mono text-sm sm:text-base font-extrabold text-slate-900">
                  {contact.number}
                </span>
                <a
                  href={`tel:${contact.number.replace(/[^0-9]/g, '')}`}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white hover:bg-slate-100 text-teal-700 border border-slate-200 shadow-2xs transition-colors"
                >
                  Panggil
                </a>
              </div>

              {/* Mobile Direct Dial Button */}
              <a
                href={`tel:${contact.number.replace(/[^0-9]/g, '')}`}
                className="sm:hidden px-3 py-1.5 rounded-lg text-xs font-bold bg-teal-600 active:bg-teal-700 text-white shrink-0 shadow-2xs"
              >
                Panggil
              </a>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
