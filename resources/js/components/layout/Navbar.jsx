import React, { useState } from 'react';
import { ShieldCheck, Search, PlusCircle, Menu, X, BellRing, PhoneCall, LogIn, LogOut, UserCircle2 } from 'lucide-react';

export default function Navbar({ onOpenCreateModal, onOpenTrackModal, onScrollToSection, onOpenAdmin, citizenUser, onOpenCitizenAuth, onCitizenLogout }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 transition-all">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
        <div className="flex items-center justify-between h-16 sm:h-20">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white shadow-md shadow-teal-500/20 shrink-0">
              <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">SIPEMAS</span>
              </div>
              <p className="hidden sm:block text-xs text-slate-500 font-medium">Sistem Pengaduan & Tanggap Bencana</p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 lg:gap-8 text-sm font-medium text-slate-600">
            <button 
              onClick={() => onScrollToSection('pantauan-masalah')} 
              className="hover:text-teal-700 transition-colors cursor-pointer"
            >
              Pantauan Masalah
            </button>
            <button 
              onClick={() => onScrollToSection('tanggap-bencana')} 
              className="hover:text-rose-600 transition-colors flex items-center gap-1.5 cursor-pointer text-slate-700"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
              </span>
              Siaga Bencana
            </button>
            <button 
              onClick={() => onScrollToSection('cara-kerja')} 
              className="hover:text-teal-700 transition-colors cursor-pointer"
            >
              Alur Kerja
            </button>
            <button 
              onClick={() => onScrollToSection('hotline-darurat')} 
              className="hover:text-teal-700 transition-colors cursor-pointer"
            >
              Kontak Darurat
            </button>
          </nav>

          {/* Action Buttons (Desktop) */}
          <div className="hidden sm:flex items-center gap-2.5">
            <button
              onClick={onOpenTrackModal}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100/90 hover:bg-slate-200/80 transition-all border border-slate-200/70 cursor-pointer"
            >
              <Search className="w-4 h-4 text-slate-500" />
              Lacak Tiket
            </button>

            {citizenUser ? (
              <div className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-xl bg-teal-50 border border-teal-200/70">
                <UserCircle2 className="w-4 h-4 text-teal-600" />
                <span className="text-sm font-semibold text-teal-800 max-w-[120px] truncate" title={citizenUser.name}>
                  {citizenUser.name}
                </span>
                <button
                  id="navbar-citizen-logout"
                  onClick={onCitizenLogout}
                  className="p-1.5 rounded-lg text-teal-700 hover:bg-white hover:text-rose-600 transition-colors cursor-pointer"
                  title="Keluar"
                  aria-label="Keluar dari akun warga"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                id="navbar-citizen-login"
                onClick={onOpenCitizenAuth}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-teal-700 bg-white hover:bg-teal-50 transition-all border border-teal-200 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Masuk Warga
              </button>
            )}
            <button
              onClick={onOpenCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-md shadow-teal-600/20 hover:shadow-lg hover:shadow-teal-600/30 transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              Buat Pengaduan
            </button>
          </div>

          {/* Mobile Actions & Menu Trigger */}
          <div className="flex sm:hidden items-center gap-2">
            <button
              onClick={onOpenCreateModal}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-teal-600 active:bg-teal-700 shadow-2xs cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Lapor</span>
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-slate-200 bg-white/98 px-4 pt-3 pb-5 space-y-2.5 shadow-lg animate-in slide-in-from-top-2 duration-150">
          <button 
            onClick={() => { onScrollToSection('pantauan-masalah'); setMobileMenuOpen(false); }}
            className="block w-full text-left py-2 text-sm font-semibold text-slate-700 hover:text-teal-700"
          >
            Pantauan Masalah Publik
          </button>
          <button 
            onClick={() => { onScrollToSection('tanggap-bencana'); setMobileMenuOpen(false); }}
            className="w-full text-left py-2 text-sm font-semibold text-rose-600 flex items-center gap-2"
          >
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
            Siaga Bencana Aktif
          </button>
          <button 
            onClick={() => { onScrollToSection('cara-kerja'); setMobileMenuOpen(false); }}
            className="block w-full text-left py-2 text-sm font-semibold text-slate-700 hover:text-teal-700"
          >
            Alur & Cara Kerja
          </button>
          <button 
            onClick={() => { onScrollToSection('hotline-darurat'); setMobileMenuOpen(false); }}
            className="block w-full text-left py-2 text-sm font-semibold text-slate-700 hover:text-teal-700"
          >
            Kontak Posko Darurat
          </button>
          
          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
            {citizenUser ? (
              <button
                onClick={() => { onCitizenLogout(); setMobileMenuOpen(false); }}
                className="col-span-2 justify-center inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 active:bg-rose-100 border border-rose-200/60"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar ({citizenUser.name})
              </button>
            ) : (
              <button
                onClick={() => { onOpenCitizenAuth(); setMobileMenuOpen(false); }}
                className="col-span-2 justify-center inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-teal-700 bg-teal-50 active:bg-teal-100 border border-teal-200/60"
              >
                <UserCircle2 className="w-3.5 h-3.5" />
                Masuk / Daftar Akun Warga
              </button>
            )}
            <button
              onClick={() => { onOpenTrackModal(); setMobileMenuOpen(false); }}
              className="justify-center inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 active:bg-slate-200"
            >
              <Search className="w-3.5 h-3.5" />
              Lacak Tiket
            </button>
            <button
              onClick={() => { onOpenAdmin(); setMobileMenuOpen(false); }}
              className="justify-center inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-blue-700 bg-blue-50 active:bg-blue-100 border border-blue-200/50"
            >
              <LogIn className="w-3.5 h-3.5" />
              Login Admin
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
