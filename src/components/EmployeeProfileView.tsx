import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  LogOut,
  User,
} from 'lucide-react';
import { UserAccount } from '../types';

interface EmployeeProfileViewProps {
  user: UserAccount;
  onChangeOwnPin: (newPin: string) => void;
  onLogout: () => void;
}

export const EmployeeProfileView: React.FC<EmployeeProfileViewProps> = ({
  user,
  onChangeOwnPin,
  onLogout,
}) => {
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  const handleUpdatePin = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (oldPin.trim() !== user.pin) {
      setFeedback({ type: 'error', text: 'PIN lama tidak sesuai.' });
      return;
    }
    if (newPin.trim().length < 4) {
      setFeedback({
        type: 'error',
        text: 'PIN baru minimal 4 karakter/digit.',
      });
      return;
    }
    if (newPin.trim() !== confirmPin.trim()) {
      setFeedback({
        type: 'error',
        text: 'Konfirmasi PIN baru tidak cocok.',
      });
      return;
    }

    onChangeOwnPin(newPin.trim());
    setOldPin('');
    setNewPin('');
    setConfirmPin('');
    setFeedback({
      type: 'success',
      text: 'PIN akun Anda berhasil diperbarui.',
    });
  };

  return (
    <div className="space-y-4 max-w-2xl">
      {/* Account Summary */}
      <section className="v5-hero-card p-6 space-y-5">
        <div className="flex items-center gap-4 pb-5 border-b border-[#D8E5F3]">
          <div className="w-12 h-12 rounded-[12px] bg-[#E8F1FC] border border-[#BCD5F5] text-[#1565D8] flex items-center justify-center shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[#0D213A] tracking-tight truncate">
              {user.name}
            </h2>
            <p className="text-xs sm:text-sm text-[#566D8B]">
              {user.position} · Unit {user.unit}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-xs font-semibold text-[#566D8B]">
              User ID &amp; Username
            </dt>
            <dd className="mt-1 font-bold text-[#0D213A] font-mono-num">
              {user.id} · @{user.username}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[#566D8B]">
              Peran &amp; Unit
            </dt>
            <dd className="mt-1 font-bold text-[#0D213A]">
              {user.role} · Unit {user.unit}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-semibold text-[#566D8B]">
              Cakupan Tugas Utama
            </dt>
            <dd className="mt-1 text-[#566D8B] leading-relaxed">
              {user.scopeSummary}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-semibold text-[#566D8B]">
              Bobot KPI Harian (Ditetapkan Direktur)
            </dt>
            <dd className="mt-1 font-mono-num text-sm font-bold text-[#1565D8]">
              Absensi {user.kpiWeights.attendance}% · Rutin{' '}
              {user.kpiWeights.routine}% · Tugas Khusus{' '}
              {user.kpiWeights.special}%
            </dd>
          </div>
        </dl>
      </section>

      {/* Change Own PIN */}
      <section className="v5-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#1565D8]" />
          <h3 className="text-base font-bold text-[#0D213A]">Ubah PIN Masuk</h3>
        </div>

        <form onSubmit={handleUpdatePin} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="pin-old"
                className="block text-xs font-semibold text-[#0D213A] mb-1.5"
              >
                PIN Lama
              </label>
              <input
                id="pin-old"
                type="password"
                inputMode="numeric"
                value={oldPin}
                onChange={(e) => setOldPin(e.target.value)}
                placeholder="PIN saat ini"
                className="w-full h-11 px-3 text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:ring-[3px] focus:ring-[#1565D8]/15 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="pin-new"
                className="block text-xs font-semibold text-[#0D213A] mb-1.5"
              >
                PIN Baru
              </label>
              <input
                id="pin-new"
                type="password"
                inputMode="numeric"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Min. 4 digit"
                className="w-full h-11 px-3 text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:ring-[3px] focus:ring-[#1565D8]/15 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="pin-confirm"
                className="block text-xs font-semibold text-[#0D213A] mb-1.5"
              >
                Ulangi PIN Baru
              </label>
              <input
                id="pin-confirm"
                type="password"
                inputMode="numeric"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                placeholder="Konfirmasi PIN"
                className="w-full h-11 px-3 text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:ring-[3px] focus:ring-[#1565D8]/15 focus:outline-none"
              />
            </div>
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-[10px] border text-xs flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            className="v5-btn-primary h-11 px-5 text-xs font-bold rounded-[10px]"
          >
            Simpan PIN Baru
          </button>
        </form>
      </section>

      {/* Logout Card */}
      <section className="v5-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#0D213A]">Sesi Masuk</h3>
          <p className="text-xs text-[#566D8B] mt-0.5">
            Keluar untuk beralih ke akun staf lain atau akun Direktur.
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="h-10 px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-[10px] transition-colors self-start sm:self-center"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar dari Akun</span>
        </button>
      </section>
    </div>
  );
};
