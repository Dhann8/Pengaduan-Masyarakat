import React, { useState, useEffect } from 'react';
import { X, Mail, Lock, User, Phone, IdCard, AlertCircle, CheckCircle2, Loader2, ShieldCheck, Eye, EyeOff, ArrowLeft, RotateCw, KeyRound } from 'lucide-react';
import { api } from '../../services/api';
import ModalPortal from './ModalPortal';

const VALID_PROVINCE_CODES = [
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21,
  31, 32, 33, 34, 35, 36,
  51, 52, 53,
  61, 62, 63, 64, 65,
  71, 72, 73, 74, 75, 76,
  81, 82, 91, 92, 93, 94, 95, 96, 97,
];

const PHONE_PATTERN = /^(\+62|62|0)8[0-9]{7,12}$/;

/**
 * Verifikasi struktur NIK (sama dengan aturan backend) dan kembalikan info hasil dekode.
 */
export function verifyNik(nik) {
  if (!/^\d{16}$/.test(nik)) {
    return { isValid: false, message: `NIK harus 16 digit angka (${nik.length}/16).` };
  }
  if (!VALID_PROVINCE_CODES.includes(Number(nik.slice(0, 2)))) {
    return { isValid: false, message: 'Kode provinsi pada NIK tidak dikenal.' };
  }
  if (nik.slice(2, 4) === '00' || nik.slice(4, 6) === '00') {
    return { isValid: false, message: 'Kode kabupaten/kecamatan pada NIK tidak valid.' };
  }

  let birthDay = Number(nik.slice(6, 8));
  const isFemale = birthDay > 40;
  if (isFemale) birthDay -= 40;
  const birthMonth = Number(nik.slice(8, 10));
  const birthYearShort = Number(nik.slice(10, 12));
  const testDate = new Date(2000, birthMonth - 1, birthDay);
  if (birthMonth < 1 || birthMonth > 12 || testDate.getDate() !== birthDay || testDate.getMonth() !== birthMonth - 1) {
    return { isValid: false, message: 'Tanggal lahir yang terkandung dalam NIK tidak valid.' };
  }
  if (nik.slice(12, 16) === '0000') {
    return { isValid: false, message: 'Nomor urut pada NIK tidak valid.' };
  }

  const currentYearShort = new Date().getFullYear() % 100;
  const birthYear = birthYearShort > currentYearShort ? 1900 + birthYearShort : 2000 + birthYearShort;

  return {
    isValid: true,
    message: `Wilayah ${nik.slice(0, 2)}.${nik.slice(2, 4)}.${nik.slice(4, 6)} • Lahir ${String(birthDay).padStart(2, '0')}-${String(birthMonth).padStart(2, '0')}-${birthYear} • ${isFemale ? 'Perempuan' : 'Laki-laki'}`,
  };
}

const emptyRegisterForm = {
  name: '',
  email: '',
  phone: '',
  nik: '',
  password: '',
  password_confirmation: '',
};

const inputClassName = 'w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-all';

function FieldIcon({ icon: Icon }) {
  return <Icon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />;
}

export default function CitizenAuthModal({ isOpen, onClose, onAuthenticated }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [registerStep, setRegisterStep] = useState('form'); // 'form' | 'otp'
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState(emptyRegisterForm);
  const [otpCode, setOtpCode] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [otpSentMessage, setOtpSentMessage] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  // Timer hitung mundur untuk kirim ulang OTP
  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [countdown]);

  if (!isOpen) return null;

  const nikVerification = registerForm.nik ? verifyNik(registerForm.nik) : null;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setRegisterStep('form');
    setOtpCode('');
    setCountdown(0);
    setErrorMessage('');
    setFieldErrors({});
  };

  const handleClose = () => {
    setErrorMessage('');
    setFieldErrors({});
    setRegisterForm(emptyRegisterForm);
    setLoginForm({ email: '', password: '' });
    setMode('login');
    setRegisterStep('form');
    setOtpCode('');
    setCountdown(0);
    onClose();
  };

  const handleApiError = (err) => {
    if (err?.status === 422 && err.data?.errors) {
      setFieldErrors(err.data.errors);
      setErrorMessage(Object.values(err.data.errors)[0]?.[0] || 'Data belum valid.');
    } else {
      setErrorMessage(err?.message || 'Terjadi kesalahan. Silakan coba lagi.');
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const data = await api.loginCitizen(loginForm);
      onAuthenticated(data.user, data.token);
      handleClose();
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 1 Registrasi: Validasi form dan kirim kode OTP ke email
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldErrors({});

    const cleanPhone = registerForm.phone.replace(/[\s-]/g, '');
    if (!PHONE_PATTERN.test(cleanPhone)) {
      setErrorMessage('Format nomor HP tidak valid (contoh: 081234567890).');
      return;
    }
    if (!nikVerification?.isValid) {
      setErrorMessage(nikVerification?.message || 'NIK wajib diisi.');
      return;
    }
    if (registerForm.password.length < 8) {
      setErrorMessage('Kata sandi minimal 8 karakter.');
      return;
    }
    if (registerForm.password !== registerForm.password_confirmation) {
      setErrorMessage('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.sendRegisterOtp({ ...registerForm, phone: cleanPhone });
      setRegisterStep('otp');
      setOtpCode('');
      setCountdown(60);
      setOtpSentMessage(res.message || `Kode OTP 6-digit telah dikirimkan ke email ${registerForm.email}`);
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Kirim ulang kode OTP
  const handleResendOtp = async () => {
    if (countdown > 0 || isSubmitting) return;
    setErrorMessage('');
    setIsSubmitting(true);
    const cleanPhone = registerForm.phone.replace(/[\s-]/g, '');
    try {
      const res = await api.sendRegisterOtp({ ...registerForm, phone: cleanPhone });
      setCountdown(60);
      setOtpSentMessage('Kode OTP baru telah berhasil dikirim ulang ke email Anda.');
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2 Registrasi: Verifikasi OTP 6 digit & selesaikan pembuatan akun
  const handleVerifyOtpAndRegister = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldErrors({});

    if (!/^\d{6}$/.test(otpCode)) {
      setErrorMessage('Masukkan 6 digit angka kode OTP yang valid.');
      return;
    }

    setIsSubmitting(true);
    const cleanPhone = registerForm.phone.replace(/[\s-]/g, '');
    try {
      const data = await api.registerCitizen({
        ...registerForm,
        phone: cleanPhone,
        otp: otpCode,
      });
      onAuthenticated(data.user, data.token);
      handleClose();
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const fieldError = (name) => fieldErrors[name]?.[0] && (
    <p className="text-[11px] text-rose-600 mt-1">{fieldErrors[name][0]}</p>
  );

  return (
    <ModalPortal isOpen={isOpen}>
      <div className="fixed inset-0 z-[9999] overflow-y-auto bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
        <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">

          {/* Header */}
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-teal-50 to-emerald-50/60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white shadow-md shadow-teal-500/20">
                {mode === 'register' && registerStep === 'otp' ? (
                  <KeyRound className="w-5 h-5" />
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {mode === 'login'
                    ? 'Masuk Akun Warga'
                    : registerStep === 'otp'
                    ? 'Verifikasi Email OTP'
                    : 'Daftar Akun Warga'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {mode === 'login'
                    ? 'Wajib login sebelum mengirim pengaduan'
                    : registerStep === 'otp'
                    ? 'Masukkan 6 digit kode yang dikirim ke email'
                    : 'Lengkapi identitas warga untuk akun baru'}
                </p>
              </div>
            </div>
            <button
              id="citizen-auth-close"
              onClick={handleClose}
              className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form Content */}
          {mode === 'login' ? (
            /* ================= LOGIN FORM ================= */
            <form onSubmit={handleLogin} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Terdaftar <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <FieldIcon icon={Mail} />
                  <input
                    id="citizen-login-email"
                    type="email"
                    required
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                    placeholder="nama@email.com"
                    className={inputClassName}
                  />
                </div>
                {fieldError('email')}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kata Sandi <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <FieldIcon icon={Lock} />
                  <input
                    id="citizen-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    placeholder="••••••••"
                    className={inputClassName}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldError('password')}
              </div>

              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                id="citizen-login-submit"
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-md shadow-teal-600/20 transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSubmitting ? 'Memproses...' : 'Masuk & Lanjut Lapor'}
              </button>

              <p className="text-center text-xs text-slate-500">
                Belum punya akun?{' '}
                <button type="button" onClick={() => switchMode('register')} className="font-bold text-teal-700 hover:underline cursor-pointer">
                  Daftar sekarang
                </button>
              </p>
            </form>
          ) : registerStep === 'otp' ? (
            /* ================= STEP 2: OTP VERIFICATION FORM ================= */
            <form onSubmit={handleVerifyOtpAndRegister} className="p-6 space-y-4">
              <div className="text-center space-y-1.5">
                <div className="w-13 h-13 rounded-2xl bg-teal-50 border border-teal-200/80 text-teal-600 flex items-center justify-center mx-auto shadow-xs">
                  <Mail className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-slate-900">Periksa Email Anda</h4>
                <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                  Kami telah mengirimkan kode OTP 6-digit ke alamat email:
                  <br />
                  <span className="font-semibold text-teal-800 break-all">{registerForm.email}</span>
                </p>
              </div>

              {otpSentMessage && (
                <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200 text-teal-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-teal-600" />
                  <span className="leading-snug">{otpSentMessage}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 text-center mb-2">
                  Masukkan 6 Digit Kode OTP
                </label>
                <div className="relative max-w-[280px] mx-auto">
                  <input
                    id="citizen-register-otp"
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className="w-full py-3 px-4 bg-slate-50 border-2 border-teal-500/40 focus:border-teal-600 rounded-2xl text-center font-mono text-2xl font-black tracking-[0.45em] focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/15 transition-all text-slate-900 placeholder:tracking-widest placeholder:text-slate-300"
                  />
                </div>
                <p className="text-[11px] text-slate-400 text-center mt-1.5">
                  Kode ini berlaku selama 10 menit
                </p>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                id="citizen-verify-otp-submit"
                type="submit"
                disabled={isSubmitting || otpCode.length !== 6}
                className="w-full py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-md shadow-teal-600/20 transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSubmitting ? 'Memverifikasi...' : 'Verifikasi & Selesaikan Pendaftaran'}
              </button>

              <div className="flex items-center justify-between gap-2 pt-1 text-xs border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setRegisterStep('form');
                    setErrorMessage('');
                  }}
                  className="text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Ubah Data</span>
                </button>

                <button
                  type="button"
                  disabled={countdown > 0 || isSubmitting}
                  onClick={handleResendOtp}
                  className={`font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                    countdown > 0
                      ? 'text-slate-400 cursor-not-allowed'
                      : 'text-teal-700 hover:text-teal-800 underline'
                  }`}
                >
                  <RotateCw className={`w-3.5 h-3.5 ${isSubmitting ? 'animate-spin' : ''}`} />
                  <span>{countdown > 0 ? `Kirim ulang (${countdown}s)` : 'Kirim Ulang OTP'}</span>
                </button>
              </div>
            </form>
          ) : (
            /* ================= STEP 1: REGISTRATION DATA FORM ================= */
            <form onSubmit={handleRequestOtp} className="p-6 space-y-3.5 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Lengkap (sesuai KTP) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <FieldIcon icon={User} />
                  <input
                    id="citizen-register-name"
                    type="text"
                    required
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                    placeholder="Nama lengkap"
                    className={inputClassName}
                  />
                </div>
                {fieldError('name')}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email (untuk menerima OTP) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <FieldIcon icon={Mail} />
                  <input
                    id="citizen-register-email"
                    type="email"
                    required
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                    placeholder="nama@email.com"
                    className={inputClassName}
                  />
                </div>
                {fieldError('email')}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nomor HP / WhatsApp <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <FieldIcon icon={Phone} />
                  <input
                    id="citizen-register-phone"
                    type="tel"
                    inputMode="tel"
                    required
                    value={registerForm.phone}
                    onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                    placeholder="081234567890"
                    className={inputClassName}
                  />
                </div>
                {fieldError('phone')}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  NIK (Nomor Induk Kependudukan) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <FieldIcon icon={IdCard} />
                  <input
                    id="citizen-register-nik"
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={16}
                    value={registerForm.nik}
                    onChange={(e) => setRegisterForm({ ...registerForm, nik: e.target.value.replace(/\D/g, '') })}
                    placeholder="16 digit sesuai KTP"
                    className={`${inputClassName} font-mono tracking-wider ${
                      nikVerification ? (nikVerification.isValid ? 'border-emerald-400 focus:ring-emerald-500/30' : 'border-rose-300 focus:ring-rose-500/30') : ''
                    }`}
                  />
                </div>
                {nikVerification && (
                  <p className={`text-[11px] mt-1 flex items-center gap-1 ${nikVerification.isValid ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {nikVerification.isValid ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
                    <span>{nikVerification.isValid ? `NIK terverifikasi: ${nikVerification.message}` : nikVerification.message}</span>
                  </p>
                )}
                {fieldError('nik')}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kata Sandi <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <FieldIcon icon={Lock} />
                    <input
                      id="citizen-register-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={registerForm.password}
                      onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                      placeholder="Min. 8 karakter"
                      className={inputClassName}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ulangi Sandi <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <FieldIcon icon={Lock} />
                    <input
                      id="citizen-register-password-confirmation"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={registerForm.password_confirmation}
                      onChange={(e) => setRegisterForm({ ...registerForm, password_confirmation: e.target.value })}
                      placeholder="Ulangi sandi"
                      className={inputClassName}
                    />
                  </div>
                </div>
              </div>
              {fieldError('password')}

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input type="checkbox" checked={showPassword} onChange={() => setShowPassword(!showPassword)} className="rounded border-slate-300" />
                Tampilkan kata sandi
              </label>

              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                id="citizen-register-submit"
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-md shadow-teal-600/20 transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSubmitting ? 'Mengirim Kode OTP...' : 'Lanjut Verifikasi Email (OTP)'}
              </button>

              <p className="text-center text-xs text-slate-500 pt-1">
                Sudah punya akun?{' '}
                <button type="button" onClick={() => switchMode('login')} className="font-bold text-teal-700 hover:underline cursor-pointer">
                  Masuk di sini
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </ModalPortal>
  );
}
