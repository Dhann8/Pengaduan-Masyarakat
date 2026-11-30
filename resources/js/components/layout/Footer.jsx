import React from 'react';
import { ShieldCheck, Heart, ExternalLink } from 'lucide-react';

export default function Footer({ onScrollToSection, onOpenCreateModal, onOpenTrackModal }) {
  return (
    <footer className="bg-slate-900 text-slate-400 text-xs sm:text-sm border-t border-slate-800">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 py-10 sm:py-16">
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          
          {/* Brand & Description */}
          <div className="col-span-2 lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-teal-500 flex items-center justify-center text-white shadow-md shadow-teal-500/20">
                <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="text-lg sm:text-xl font-bold text-white tracking-tight">SIPEMAS</span>
            </div>
            <p className="mt-3 text-xs sm:text-sm text-slate-400 max-w-sm leading-relaxed">
              Sistem Informasi Pengaduan Masyarakat & Tanggap Bencana Daerah. Wadah aspirasi publik dan respon tanggap cepat terpadu bagi warga.
            </p>
          </div>

          {/* Quick Links */}
          <div className="col-span-1">
            <h4 className="text-[11px] sm:text-xs font-bold text-white uppercase tracking-wider mb-3">Navigasi</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <button onClick={() => onScrollToSection('pantauan-masalah')} className="hover:text-white transition-colors cursor-pointer text-left">
                  Pantauan Masalah
                </button>
              </li>
              <li>
                <button onClick={() => onScrollToSection('tanggap-bencana')} className="hover:text-white transition-colors cursor-pointer text-left">
                  Siaga Bencana
                </button>
              </li>
              <li>
                <button onClick={() => onScrollToSection('cara-kerja')} className="hover:text-white transition-colors cursor-pointer text-left">
                  Alur Kerja
                </button>
              </li>
              <li>
                <button onClick={() => onScrollToSection('hotline-darurat')} className="hover:text-white transition-colors cursor-pointer text-left">
                  Kontak Darurat
                </button>
              </li>
            </ul>
          </div>

          {/* Layanan Warga */}
          <div className="col-span-1">
            <h4 className="text-[11px] sm:text-xs font-bold text-white uppercase tracking-wider mb-3">Layanan</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <button onClick={onOpenCreateModal} className="hover:text-white transition-colors cursor-pointer text-left">
                  Buat Pengaduan
                </button>
              </li>
              <li>
                <button onClick={onOpenTrackModal} className="hover:text-white transition-colors cursor-pointer text-left">
                  Cek Status Tiket
                </button>
              </li>
              <li>
                <span className="text-slate-500">Kebijakan Privasi</span>
              </li>
            </ul>
          </div>

          {/* Instansi Terkait */}
          <div className="col-span-2 lg:col-span-1 hidden sm:block">
            <h4 className="text-[11px] sm:text-xs font-bold text-white uppercase tracking-wider mb-3">Instansi</h4>
            <ul className="space-y-1.5 text-xs text-slate-400">
              <li>BPBD Daerah</li>
              <li>Dinas PUPR & Tata Ruang</li>
              <li>Dinas Lingkungan Hidup</li>
              <li>Satpol PP & Damkar</li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] sm:text-xs text-slate-500">
          <p>© 2026 SIPEMAS. Pelayanan Aspirasi & Bencana Daerah.</p>
          <div className="flex items-center gap-1 text-slate-600">
            <span>Cepat • Transparan • Akuntabel</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
