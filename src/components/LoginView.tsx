import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  KeyRound,
  Lock,
  ShieldCheck,
  User,
  UserCheck,
} from 'lucide-react';
import { UserAccount } from '../types';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginViewProps {
  users: UserAccount[];
  onLogin: (user: UserAccount) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ users, onLogin }) => {
  const [identifier, setIdentifier] = useState('');
  const [pin, setPin] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pinInputRef = useRef<HTMLInputElement | null>(null);

  const activeUsers = users.filter((u) => u.active);
  const directorUser = activeUsers.find((u) => u.role === 'DIREKTUR');
  const staffUsers = activeUsers.filter((u) => u.role === 'STAF');
  const selectedUser = selectedUserId
    ? activeUsers.find((u) => u.id === selectedUserId) ?? null
    : null;

  const handleSelectAccount = (account: UserAccount) => {
    setIdentifier(account.username);
    setSelectedUserId(account.id);
    setPin('');
    setError(null);
    requestAnimationFrame(() => {
      pinInputRef.current?.focus();
      pinInputRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanId = identifier.trim().toLowerCase();
    const cleanPin = pin.trim();

    if (!cleanId || !cleanPin) {
      setError('Masukkan username / user_id dan PIN untuk masuk.');
      return;
    }

    const matched = users.find(
      (u) =>
        u.username.toLowerCase() === cleanId ||
        u.id.toLowerCase() === cleanId ||
        u.name.toLowerCase() === cleanId,
    );

    if (!matched || matched.pin !== cleanPin) {
      setError('Username atau PIN tidak cocok. Silakan periksa kembali.');
      return;
    }

    if (!matched.active) {
      setError('Akun ini sedang dinonaktifkan oleh Direktur.');
      return;
    }

    onLogin(matched);
  };

  return (
    <div className="min-h-screen text-[#0D213A] flex flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
      <div className="w-full max-w-5xl mx-auto my-auto space-y-7">
        {/* Variation 5 Executive Brand Header */}
        <div className="text-center space-y-2.5">
          <div className="flex justify-center">
            <BrandLogo size="xl" />
          </div>
          <div className="text-xs font-mono-num font-bold tracking-[0.06em] uppercase text-[#1565D8]">
            Elanor Diraya · Elanor Photostudio
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-[#0D213A]">
            Elanor Command &amp; KPI
          </h1>
          <p className="text-sm text-[#566D8B] max-w-md mx-auto">
            Dashboard Operasional, Absensi, KPI &amp; Slip Gaji Terpadu
          </p>
          <div className="pt-1 flex justify-center">
            <PWAInstallButton variant="login" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Login Form */}
          <section className="lg:col-span-6 v5-hero-card p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0D213A] tracking-tight">
                Masuk ke Workspace
              </h2>
              <p className="text-xs sm:text-sm text-[#566D8B] mt-1">
                Masuk menggunakan username (atau ID akun) dan PIN pribadi Anda.
              </p>

              {selectedUser && (
                <div className="mt-4 px-3.5 py-2.5 rounded-[10px] bg-[#E8F1FC] border border-[#BCD5F5] text-xs text-[#0E4CAD] flex items-center justify-between gap-2">
                  <span className="truncate">
                    Akun dipilih:{' '}
                    <strong className="font-bold">{selectedUser.name}</strong> (
                    @{selectedUser.username})
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold shrink-0">
                    <Lock className="w-3 h-3" />
                    <span>Isi PIN</span>
                  </span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="login-id"
                    className="block text-xs font-semibold text-[#0D213A] mb-1.5"
                  >
                    Username atau User ID
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#1565D8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-id"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        setSelectedUserId(null);
                        if (error) setError(null);
                      }}
                      placeholder="direktur / naya / riki / khanistya / anah"
                      className="w-full h-12 pl-11 pr-4 text-sm bg-white border-[1.5px] border-[#BCD5F5] rounded-[12px] text-[#0D213A] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:ring-[3px] focus:ring-[#1565D8]/15 focus:outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-pin"
                    className="block text-xs font-semibold text-[#0D213A] mb-1.5"
                  >
                    PIN / Kata Sandi
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#1565D8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={pinInputRef}
                      id="login-pin"
                      type="password"
                      inputMode="numeric"
                      autoComplete="current-password"
                      value={pin}
                      onChange={(e) => {
                        setPin(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Masukkan PIN pribadi Anda"
                      className="w-full h-12 pl-11 pr-4 text-sm bg-white border-[1.5px] border-[#BCD5F5] rounded-[12px] text-[#0D213A] placeholder:text-[#94A8C1] font-mono-num focus:border-[#1565D8] focus:ring-[3px] focus:ring-[#1565D8]/15 focus:outline-none transition-all"
                    />
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-[10px] border border-rose-200 bg-rose-50 text-xs sm:text-sm text-rose-700 flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="v5-btn-primary w-full h-12 mt-2 inline-flex items-center justify-center gap-2 text-sm font-bold rounded-[12px]"
                >
                  <span>Masuk</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

            <div className="mt-6 pt-4 border-t border-[#E9F1FA] flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num text-[#566D8B]">
              <span>Jam kerja: 08:00 – 17:00 WIB</span>
              <span className="text-[#1565D8] font-semibold">
                localStorage · 7-Tab Sheets
              </span>
            </div>
          </section>

          {/* Right: Quick Account Directory (PINs Strictly Hidden) */}
          <section className="lg:col-span-6 v5-card p-6 sm:p-8 flex flex-col">
            <div>
              <h2 className="text-lg font-bold text-[#0D213A] tracking-tight">
                Pilih Akun Login
              </h2>
              <p className="text-xs text-[#566D8B] mt-1 leading-relaxed">
                Ketuk akun Anda untuk mengisi username otomatis, lalu masukkan
                PIN di form masuk. Daftar PIN bersifat rahasia dan hanya dapat
                dilihat oleh{' '}
                <span className="font-bold text-[#1565D8]">Direktur</span>.
              </p>
            </div>

            <div className="mt-5 space-y-3 flex-1">
              {directorUser && (
                <button
                  type="button"
                  onClick={() => handleSelectAccount(directorUser)}
                  className={`w-full text-left p-4 rounded-[14px] border-[1.5px] group transition-all ${
                    selectedUserId === directorUser.id
                      ? 'border-[#1565D8] bg-[#E8F1FC] ring-2 ring-[#1565D8]/15'
                      : 'border-[#BCD5F5] bg-[#E8F1FC]/70 hover:bg-[#E8F1FC] hover:border-[#1565D8]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-[10px] bg-gradient-to-br from-[#1565D8] to-[#083C8A] text-white flex items-center justify-center shrink-0 shadow-[0_3px_10px_rgba(21,101,216,0.28)]">
                        <ShieldCheck className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#0D213A] truncate">
                          {directorUser.name} ·{' '}
                          <span className="text-[#1565D8]">
                            {directorUser.role}
                          </span>
                        </div>
                        <div className="text-xs text-[#566D8B] truncate">
                          Unit {directorUser.unit} · Tim, Tugas, KPI &amp;
                          Payroll
                        </div>
                      </div>
                    </div>
                    <Lock className="w-4 h-4 text-[#1565D8] shrink-0" />
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-[#BCD5F5]/70 flex items-center justify-between text-xs font-mono-num font-semibold text-[#0E4CAD]">
                    <span>
                      {directorUser.id} · @{directorUser.username}
                    </span>
                    <span className="text-[11px] font-sans font-semibold text-[#566D8B]">
                      PIN Terlindungi
                    </span>
                  </div>
                </button>
              )}

              <div className="pt-2">
                <div className="text-xs font-bold text-[#566D8B] mb-2.5 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#1565D8]" />
                  <span>Akun Staf / Karyawan</span>
                </div>
                <div className="space-y-2">
                  {staffUsers.map((emp) => {
                    const isSelected = selectedUserId === emp.id;
                    return (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => handleSelectAccount(emp)}
                        className={`w-full text-left p-3 rounded-[12px] border-[1.5px] transition-all group ${
                          isSelected
                            ? 'border-[#1565D8] bg-[#E8F1FC]/75 ring-2 ring-[#1565D8]/15'
                            : 'border-[#D8E5F3] bg-[#F7FAFF] hover:bg-white hover:border-[#1565D8]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-9 h-9 rounded-[9px] border flex items-center justify-center shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-[#1565D8] border-[#1565D8] text-white'
                                  : 'bg-white border-[#D8E5F3] text-[#566D8B] group-hover:text-[#1565D8] group-hover:border-[#BCD5F5]'
                              }`}
                            >
                              <UserCheck className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[#0D213A] truncate">
                                {emp.name}
                              </div>
                              <div className="text-xs text-[#566D8B] truncate">
                                {emp.position} · Unit {emp.unit}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-mono-num font-bold text-[#1565D8]">
                              {emp.id}
                            </div>
                            <div className="text-[11px] font-mono-num text-[#566D8B]">
                              @{emp.username}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Variation 5 Floating Footer */}
      <footer className="w-full max-w-5xl mx-auto mt-8 bg-white/95 border border-[#D8E5F3] rounded-[14px] px-5 py-3 shadow-[0_4px_12px_rgba(13,33,58,0.04)] flex flex-wrap items-center justify-between gap-2 text-xs text-[#566D8B]">
        <span>Elanor Diraya &amp; Elanor Photostudio</span>
        <span className="font-mono-num font-semibold text-[#1565D8]">
          Penyimpanan Lokal Aktif · {new Date().getFullYear()}
        </span>
      </footer>
    </div>
  );
};
