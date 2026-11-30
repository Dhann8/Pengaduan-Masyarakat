import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  ArrowLeft, 
  AlertCircle, 
  CheckCircle2, 
  Sparkles,
  KeyRound
} from 'lucide-react';
import ConfirmActionModal from '../../components/ui/ConfirmActionModal';

export default function AdminLogin({ onLoginSuccess, onBackToPublic }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);

  // Handle Login Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!email.trim() || !password) {
      setErrorMessage('Harap isi alamat email dan kata sandi Anda.');
      return;
    }

    setIsLoading(true);

    try {
      // 1. Request ke API Backend Laravel Sanctum
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify({ email: email.trim(), password })
      });

      const resData = await response.json();

      if (response.ok && resData.success) {
        setSuccessMessage('Autentikasi berhasil! Mengalihkan ke Dashboard...');
        setTimeout(() => {
          onLoginSuccess(resData.data.user, resData.data.token);
        }, 500);
        return;
      }

      // 2. Jika API merespon error validasi atau kredensial
      if (resData.message || resData.errors) {
        const errorText = resData.message || Object.values(resData.errors || {})[0]?.[0] || 'Kombinasi email atau kata sandi tidak cocok.';
        // Cek apakah fallback demo cocok
        if (
          (email.trim() === 'admin@sipemas.go.id' || email.trim() === 'admin') && 
          (password === 'password' || password === 'admin123')
        ) {
          useFallbackLogin('Ramdhani (Super Administrator)', 'admin@sipemas.go.id', 'admin');
          return;
        }
        setErrorMessage(errorText);
      } else {
        checkFallback();
      }
    } catch {
      checkFallback();
    } finally {
      setIsLoading(false);
    }
  };

  const checkFallback = () => {
    if (
      (email.trim() === 'admin@sipemas.go.id' || email.trim() === 'admin') && 
      (password === 'password' || password === 'admin123')
    ) {
      useFallbackLogin('Ramdhani (Super Administrator)', 'admin@sipemas.go.id', 'admin');
    } else if (
      email.trim() === 'officer.bpbd@sipemas.go.id' && 
      (password === 'password' || password === 'officer123')
    ) {
      useFallbackLogin('Kapten Surya Atmaja (Satgas BPBD)', 'officer.bpbd@sipemas.go.id', 'officer');
    } else {
      setErrorMessage('Kombinasi email atau kata sandi tidak terdaftar di sistem.');
    }
  };

  const useFallbackLogin = (name, userEmail, role) => {
    setSuccessMessage('Autentikasi berhasil! Mengalihkan ke Dashboard...');
    const dummyUser = {
      id: 1,
      name,
      email: userEmail,
      role,
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'
    };
    setTimeout(() => {
      onLoginSuccess(dummyUser, 'mock_token_' + Date.now());
    }, 500);
  };

  // Quick fill helper untuk demo
  const fillDemo = (roleType) => {
    if (roleType === 'admin') {
      setEmail('admin@sipemas.go.id');
      setPassword('password');
    } else {
      setEmail('officer.bpbd@sipemas.go.id');
      setPassword('password');
    }
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen bg-gray-100 text-gray-800 flex flex-col justify-center items-center p-4 relative font-sans">
      
      {/* Main Login Card - Bersih Putih & Grey */}
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-3xl shadow-sm p-6 sm:p-8 relative z-10 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gray-900 text-white shadow-xs mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="flex items-center justify-center gap-1.5">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-gray-900">SIPEMAS</h1>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-gray-200 text-gray-700 tracking-wider">
              ADMIN
            </span>
          </div>
          <p className="text-xs text-gray-500 font-medium mt-1">
            Pusat Kendali Pengaduan & Tanggap Bencana Daerah
          </p>
        </div>

        {/* Alert Messages */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Email / Username Input */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Alamat Email Administrator
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@sipemas.go.id"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50/70 border border-gray-300 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-900 transition-all"
              />
            </div>
          </div>

          {/* Password Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-gray-700">
                Kata Sandi
              </label>
              <button 
                type="button" 
                onClick={() => setIsForgotPasswordOpen(true)}
                className="text-[11px] font-medium text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
              >
                Lupa sandi?
              </button>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full pl-10 pr-10 py-2.5 bg-gray-50/70 border border-gray-300 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-900 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                title={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Remember Me Checkbox */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-600 font-medium hover:text-gray-900">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded bg-white border-gray-300 text-gray-900 focus:ring-gray-900 focus:ring-offset-white"
              />
              <span>Ingat sesi di perangkat ini</span>
            </label>
          </div>

          {/* Submit Button - Solid Black/Dark Grey */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 px-4 rounded-xl font-bold text-sm text-white bg-gray-900 hover:bg-black active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span>Masuk ke Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

        </form>

        {/* Quick Demo Fill Buttons - Putih & Grey */}
        <div className="mt-6 pt-5 border-t border-gray-200">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500 mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-gray-600" />
            <span>Pintasan Masuk (Akun Demo):</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('admin')}
              className="p-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-200 text-left transition-all cursor-pointer group"
            >
              <div className="text-[11px] font-bold text-gray-900 flex items-center gap-1">
                <KeyRound className="w-3 h-3 text-gray-600" />
                <span>Super Admin</span>
              </div>
              <div className="text-[10px] text-gray-500 truncate font-mono mt-0.5">admin@sipemas...</div>
            </button>

            <button
              type="button"
              onClick={() => fillDemo('officer')}
              className="p-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-200 text-left transition-all cursor-pointer group"
            >
              <div className="text-[11px] font-bold text-gray-900 flex items-center gap-1">
                <KeyRound className="w-3 h-3 text-gray-600" />
                <span>Petugas BPBD</span>
              </div>
              <div className="text-[10px] text-gray-500 truncate font-mono mt-0.5">officer.bpbd@...</div>
            </button>
          </div>
        </div>

        {/* Back to Public Web */}
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={onBackToPublic}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Halaman Publik Warga</span>
          </button>
        </div>

      </div>

      {/* Security Footer Notice */}
      <div className="mt-6 text-center text-[11px] text-gray-500 flex items-center gap-1.5 z-10">
        <ShieldCheck className="w-3.5 h-3.5 text-gray-400" />
        <span>Akses Terbatas Administrator Pemerintahan • Terenkripsi SSL 256-bit</span>
      </div>

      {/* Popup Informasi Lupa Sandi */}
      <ConfirmActionModal
        isOpen={isForgotPasswordOpen}
        onClose={() => setIsForgotPasswordOpen(false)}
        onConfirm={() => setIsForgotPasswordOpen(false)}
        variant="info"
        icon={KeyRound}
        badgeLabel="Bantuan Akses Akun"
        title="Pemulihan Kata Sandi Administrator"
        description="Untuk keamanan akun pemerintahan, pengaturan ulang kata sandi dilakukan melalui verifikasi Administrator IT Dinas Kominfo."
        details={[
          { label: 'Unit Bantuan', value: 'Helpdesk IT Dinas Kominfo' },
          { label: 'Mode Demo', value: 'Gunakan pintasan akun demo di bawah formulir' }
        ]}
        confirmLabel="Mengerti"
        hideCancel
      />

    </div>
  );
}
