import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  FileText,
  Lock,
  Printer,
  SlidersHorizontal,
  Wallet,
  X,
} from 'lucide-react';
import { formatRupiah } from '../data/kpiTemplate';
import { BrandLogo } from './BrandLogo';
import {
  AppData,
  PayrollAdjustmentPatch,
  PayrollCalculationRow,
  PayrollPaymentStatus,
  PayrollProfile,
  PayrollSnapshot,
  UserAccount,
} from '../types';
import {
  STANDARD_MONTHLY_WORK_HOURS,
  canAccessPayroll,
  computePayrollForRange,
  formatDateMediumID,
  getFirstDayOfCurrentMonthKey,
  getTodayKey,
} from '../utils/storage';

function formatHours(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return '0';
  return Number(hours.toFixed(2)).toString();
}

interface PayrollSlipPanelProps {
  currentUser: UserAccount;
  data: AppData;
  onUpdateStaffPayroll: (userId: string, payroll: PayrollProfile) => void;
  onUpdateAdjustment: (
    startDate: string,
    endDate: string,
    userId: string,
    patch: PayrollAdjustmentPatch,
  ) => void;
  onSavePayrollSnapshot: (snapshot: PayrollSnapshot) => void;
}

export const PayrollSlipPanel: React.FC<PayrollSlipPanelProps> = ({
  currentUser,
  data,
  onUpdateStaffPayroll,
  onUpdateAdjustment,
  onSavePayrollSnapshot,
}) => {
  const canEditPayroll = canAccessPayroll(currentUser);
  const [startDate, setStartDate] = useState(getFirstDayOfCurrentMonthKey());
  const [endDate, setEndDate] = useState(getTodayKey());
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [selectedSlipUserId, setSelectedSlipUserId] = useState<string | null>(
    null,
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const normalizedStart = startDate <= endDate ? startDate : endDate;
  const normalizedEnd = startDate <= endDate ? endDate : startDate;
  const periodKey = `${normalizedStart}__${normalizedEnd}`;

  // All 5 company members (Galih USR-001 + active staff USR-002..USR-005)
  const payrollUsers = useMemo(
    () => data.users.filter((u) => u.active),
    [data.users],
  );

  const rows = useMemo(
    () =>
      payrollUsers.map((user) => ({
        user,
        calc: computePayrollForRange(user, normalizedStart, normalizedEnd, data),
      })),
    [payrollUsers, normalizedStart, normalizedEnd, data],
  );

  const totalNet = rows.reduce((s, r) => s + r.calc.netSalary, 0);
  const totalAllowance = rows.reduce((s, r) => s + r.calc.totalAllowance, 0);
  const totalOvertimePay = rows.reduce((s, r) => s + r.calc.overtimePay, 0);
  const totalKasbon = rows.reduce((s, r) => s + r.calc.potonganKasbon, 0);
  const totalPiutang = rows.reduce((s, r) => s + r.calc.piutangPotongan, 0);
  const totalDeduction = totalKasbon + totalPiutang;
  const paidCount = rows.filter(
    (r) => r.calc.paymentStatus === 'LUNAS',
  ).length;

  const existingSnapshot = data.payrollSnapshots[periodKey];

  const selectedSlipRow: PayrollCalculationRow | null = useMemo(() => {
    if (!selectedSlipUserId) return null;
    return rows.find((r) => r.user.id === selectedSlipUserId)?.calc ?? null;
  }, [rows, selectedSlipUserId]);

  const savedSnapshotsList = useMemo(
    () =>
      Object.values(data.payrollSnapshots).sort((a, b) =>
        a.savedAt < b.savedAt ? 1 : -1,
      ),
    [data.payrollSnapshots],
  );

  const handleLockSnapshot = () => {
    const snapshot: PayrollSnapshot = {
      periodKey,
      startDate: normalizedStart,
      endDate: normalizedEnd,
      savedAt: new Date().toISOString(),
      savedBy: `${currentUser.name} (${currentUser.id})`,
      totalNetPay: totalNet,
      entries: rows.map((r) => r.calc),
    };
    onSavePayrollSnapshot(snapshot);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handlePrintSlip = () => {
    window.print();
  };

  if (!canEditPayroll) {
    return (
      <section className="v5-card p-6 text-sm text-[#566D8B]">
        Akses modul Slip Gaji &amp; Payroll dibatasi hanya untuk Direktur
        (USR-001) dan Keuangan (USR-004).
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {/* Period Filter & Summary Header */}
      <section className="v5-hero-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-[#D8E5F3]">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono-num text-[11px] font-bold uppercase tracking-[0.06em] text-[#1565D8] bg-[#E8F1FC] border border-[#BCD5F5] px-2.5 py-1 rounded-[8px]">
              <Wallet className="w-3.5 h-3.5" />
              <span>
                Slip Gaji &amp; Payroll · Akses Khusus Direktur &amp; Keuangan
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0D213A] tracking-[-0.02em] mt-2">
              Periode {formatDateMediumID(normalizedStart)} –{' '}
              {formatDateMediumID(normalizedEnd)}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="h-10 inline-flex items-center gap-2 px-3 rounded-[10px] border-[1.5px] border-[#BCD5F5] bg-white cursor-pointer hover:border-[#1565D8] transition-colors">
              <Calendar className="w-3.5 h-3.5 text-[#1565D8] shrink-0" />
              <span className="text-xs font-semibold text-[#566D8B]">Awal</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  if (e.target.value) setStartDate(e.target.value);
                }}
                aria-label="Tanggal awal periode gaji"
                className="bg-transparent text-xs sm:text-sm font-bold text-[#0D213A] font-mono-num focus:outline-none cursor-pointer"
              />
            </label>

            <label className="h-10 inline-flex items-center gap-2 px-3 rounded-[10px] border-[1.5px] border-[#BCD5F5] bg-white cursor-pointer hover:border-[#1565D8] transition-colors">
              <Calendar className="w-3.5 h-3.5 text-[#1565D8] shrink-0" />
              <span className="text-xs font-semibold text-[#566D8B]">
                Akhir
              </span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  if (e.target.value) setEndDate(e.target.value);
                }}
                aria-label="Tanggal akhir periode gaji"
                className="bg-transparent text-xs sm:text-sm font-bold text-[#0D213A] font-mono-num focus:outline-none cursor-pointer"
              />
            </label>

            <button
              type="button"
              onClick={handleLockSnapshot}
              className="v5-btn-primary h-10 px-4 inline-flex items-center gap-2 text-xs font-bold rounded-[10px] whitespace-nowrap"
            >
              {savedNotice ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Snapshot Tersimpan</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>
                    {existingSnapshot ? 'Perbarui Snapshot' : 'Simpan Snapshot'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-[14px] border-[1.5px] border-[#D8E5F3] bg-white shadow-[0_2px_6px_rgba(13,33,58,0.02)]">
            <div className="text-xs font-semibold text-[#566D8B]">
              Total Gaji Bersih (THP)
            </div>
            <div className="mt-1.5 text-xl sm:text-2xl font-bold text-[#1565D8] font-mono-num">
              {formatRupiah(totalNet)}
            </div>
            <div className="mt-1 text-xs text-[#566D8B] font-mono-num">
              {rows.length} karyawan aktif
            </div>
          </div>

          <div className="p-4 rounded-[14px] border-[1.5px] border-[#D8E5F3] bg-white shadow-[0_2px_6px_rgba(13,33,58,0.02)]">
            <div className="text-xs font-semibold text-[#566D8B]">
              Tunjangan &amp; Lembur
            </div>
            <div className="mt-1.5 text-xl sm:text-2xl font-bold text-emerald-700 font-mono-num">
              {formatRupiah(totalAllowance + totalOvertimePay)}
            </div>
            <div className="mt-1 text-xs text-[#566D8B] font-mono-num">
              Tunj {formatRupiah(totalAllowance)} · Lembur{' '}
              {formatRupiah(totalOvertimePay)}
            </div>
          </div>

          <div className="p-4 rounded-[14px] border-[1.5px] border-[#D8E5F3] bg-white shadow-[0_2px_6px_rgba(13,33,58,0.02)]">
            <div className="text-xs font-semibold text-[#566D8B]">
              Total Kasbon &amp; Potongan
            </div>
            <div className="mt-1.5 text-xl sm:text-2xl font-bold text-rose-700 font-mono-num">
              {formatRupiah(totalDeduction)}
            </div>
            <div className="mt-1 text-xs text-[#566D8B] font-mono-num">
              Kasbon {formatRupiah(totalKasbon)} · Lainnya{' '}
              {formatRupiah(totalPiutang)}
            </div>
          </div>

          <div className="p-4 rounded-[14px] border-[1.5px] border-[#D8E5F3] bg-white shadow-[0_2px_6px_rgba(13,33,58,0.02)]">
            <div className="text-xs font-semibold text-[#566D8B]">
              Status Pembayaran
            </div>
            <div className="mt-1.5 text-xl sm:text-2xl font-bold text-[#0D213A] font-mono-num">
              {paidCount}/{rows.length}{' '}
              <span className="text-xs font-sans font-bold text-emerald-700">
                LUNAS
              </span>
            </div>
            <div className="mt-1 text-xs text-[#566D8B] font-mono-num">
              {rows.length - paidCount} belum dibayar
            </div>
          </div>
        </div>
      </section>

      {/* Per-Employee Payroll List */}
      <section className="v5-card overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-[#F7FAFF] border-b border-[#D8E5F3]">
          <h3 className="text-base font-bold text-[#0D213A]">
            Daftar Payroll &amp; Slip Gaji Karyawan
          </h3>
          <p className="text-xs text-[#566D8B] mt-0.5">
            Tarif lembur per jam = pembulatan ke atas Rp1.000 dari GP ÷{' '}
            {STANDARD_MONTHLY_WORK_HOURS} jam (26 hr × 8 jam). Gaji Kotor = GP +
            Tunjangan + Lembur; THP = Gaji Kotor − (Kasbon + Piutang/Potongan).
          </p>
        </div>

        <div className="divide-y divide-[#E9F1FA]">
          {rows.map(({ user, calc }) => {
            const isEditing = editingUserId === user.id;
            const dailyTotalRate =
              calc.dailyAllowanceRate +
              calc.mealAllowanceRate +
              calc.transportAllowanceRate;

            return (
              <div key={user.id} className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-base font-bold text-[#0D213A]">
                        {user.name}
                      </span>
                      <span className="text-xs font-mono-num font-bold text-[#1565D8]">
                        {user.id}
                      </span>
                      <span className="text-xs text-[#566D8B]">
                        · {user.position} (Unit {user.unit})
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-[6px] border text-[11px] font-bold ${
                          calc.paymentStatus === 'LUNAS'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        {calc.paymentStatus}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono-num text-[#566D8B]">
                      <span className="font-bold text-[#0D213A]">
                        Hadir: {calc.hadirHari} hr
                      </span>
                      <span className="text-[#BCD5F5]">·</span>
                      <span>GP: {formatRupiah(calc.baseSalary)}</span>
                      <span className="text-[#BCD5F5]">·</span>
                      <span>Tunjangan: {formatRupiah(calc.totalAllowance)}</span>
                      <span className="text-[#BCD5F5]">·</span>
                      <span
                        className={
                          calc.overtimePay > 0
                            ? 'font-bold text-emerald-700'
                            : ''
                        }
                      >
                        Lembur: {formatHours(calc.jamLembur)} jam (
                        {formatRupiah(calc.overtimePay)})
                      </span>
                      <span className="text-[#BCD5F5]">·</span>
                      <span>Kotor: {formatRupiah(calc.grossSalary)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <div className="mr-2">
                      <div className="text-[11px] font-semibold text-[#566D8B]">
                        Gaji Bersih (THP)
                      </div>
                      <div className="text-xl font-bold text-[#1565D8] font-mono-num">
                        {formatRupiah(calc.netSalary)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedSlipUserId(user.id)}
                      className="v5-btn-primary h-10 px-4 inline-flex items-center gap-1.5 text-xs font-bold rounded-[10px] whitespace-nowrap"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Lihat Slip Gaji</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setEditingUserId(isEditing ? null : user.id)
                      }
                      className={`h-10 px-3.5 inline-flex items-center gap-1.5 text-xs font-bold rounded-[10px] border-[1.5px] transition-colors ${
                        isEditing
                          ? 'bg-[#E8F1FC] text-[#1565D8] border-[#BCD5F5]'
                          : 'bg-white text-[#566D8B] border-[#D8E5F3] hover:border-[#BCD5F5] hover:text-[#0D213A]'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>{isEditing ? 'Tutup' : 'Tarif'}</span>
                    </button>
                  </div>
                </div>

                {/* Manual Overtime, Kasbon, Piutang/Potongan & Payment Status Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                  <div>
                    <label
                      htmlFor={`lembur-${user.id}`}
                      className="block text-xs font-semibold text-[#0D213A] mb-1.5"
                    >
                      Jam Lembur (desimal OK)
                    </label>
                    <input
                      id={`lembur-${user.id}`}
                      type="number"
                      min={0}
                      step={0.5}
                      inputMode="decimal"
                      value={calc.jamLembur}
                      onChange={(e) =>
                        onUpdateAdjustment(
                          normalizedStart,
                          normalizedEnd,
                          user.id,
                          {
                            jamLembur: Math.max(
                              0,
                              Number(e.target.value) || 0,
                            ),
                          },
                        )
                      }
                      className="w-full h-10 px-3 text-xs sm:text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] focus:border-[#1565D8] focus:outline-none"
                    />
                    <div className="mt-1 text-[11px] font-mono-num text-[#566D8B]">
                      Tarif {formatRupiah(calc.overtimeHourlyRate)}/jam →{' '}
                      <span className="font-bold text-emerald-700">
                        {formatRupiah(calc.overtimePay)}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`kasbon-${user.id}`}
                      className="block text-xs font-semibold text-[#0D213A] mb-1.5"
                    >
                      Potongan Kasbon (Rp)
                    </label>
                    <input
                      id={`kasbon-${user.id}`}
                      type="number"
                      min={0}
                      step={10000}
                      value={calc.potonganKasbon}
                      onChange={(e) =>
                        onUpdateAdjustment(
                          normalizedStart,
                          normalizedEnd,
                          user.id,
                          {
                            potonganKasbon: Math.max(
                              0,
                              Number(e.target.value) || 0,
                            ),
                          },
                        )
                      }
                      className="w-full h-10 px-3 text-xs sm:text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] focus:border-[#1565D8] focus:outline-none"
                    />
                    <div className="mt-1 text-[11px] text-[#566D8B]">
                      Input manual kasbon karyawan
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`potongan-${user.id}`}
                      className="block text-xs font-semibold text-[#0D213A] mb-1.5"
                    >
                      Piutang / Potongan Lainnya (Rp)
                    </label>
                    <input
                      id={`potongan-${user.id}`}
                      type="number"
                      min={0}
                      step={10000}
                      value={calc.piutangPotongan}
                      onChange={(e) =>
                        onUpdateAdjustment(
                          normalizedStart,
                          normalizedEnd,
                          user.id,
                          {
                            piutangPotongan: Math.max(
                              0,
                              Number(e.target.value) || 0,
                            ),
                          },
                        )
                      }
                      className="w-full h-10 px-3 text-xs sm:text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] focus:border-[#1565D8] focus:outline-none"
                    />
                    <div className="mt-1 text-[11px] font-mono-num text-[#566D8B]">
                      Total potongan: {formatRupiah(calc.totalDeductions)}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`status-bayar-${user.id}`}
                      className="block text-xs font-semibold text-[#0D213A] mb-1.5"
                    >
                      Status Pembayaran
                    </label>
                    <select
                      id={`status-bayar-${user.id}`}
                      value={calc.paymentStatus}
                      onChange={(e) =>
                        onUpdateAdjustment(
                          normalizedStart,
                          normalizedEnd,
                          user.id,
                          {
                            paymentStatus: e.target
                              .value as PayrollPaymentStatus,
                          },
                        )
                      }
                      className={`w-full h-10 px-3 text-xs font-bold rounded-[10px] border-[1.5px] focus:outline-none ${
                        calc.paymentStatus === 'LUNAS'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-white border-[#BCD5F5] text-[#0D213A]'
                      }`}
                    >
                      <option value="BELUM DIBAYAR">BELUM DIBAYAR</option>
                      <option value="LUNAS">LUNAS</option>
                    </select>
                  </div>
                </div>

                {/* Optional Payroll Note + Allowance Reference Row */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                  <div className="lg:col-span-7">
                    <label
                      htmlFor={`catatan-payroll-${user.id}`}
                      className="block text-xs font-semibold text-[#0D213A] mb-1.5"
                    >
                      Catatan Payroll (opsional — keterangan lembur / kasbon)
                    </label>
                    <input
                      id={`catatan-payroll-${user.id}`}
                      type="text"
                      value={calc.payrollNote}
                      onChange={(e) =>
                        onUpdateAdjustment(
                          normalizedStart,
                          normalizedEnd,
                          user.id,
                          { note: e.target.value },
                        )
                      }
                      placeholder="Contoh: Lembur photoshoot 1.5 jam, kasbon tgl 15..."
                      className="w-full h-10 px-3 text-xs sm:text-sm bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:outline-none"
                    />
                  </div>

                  <div className="lg:col-span-5 p-3 rounded-[12px] bg-[#F7FAFF] border border-[#D8E5F3] text-xs flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[#566D8B]">
                        Tunjangan ({calc.hadirHari} hr ·{' '}
                        {formatRupiah(dailyTotalRate)}/hr)
                      </div>
                      <div className="mt-0.5 font-mono-num text-[#0D213A] font-medium">
                        Hrn {formatRupiah(calc.totalDailyAllowance)} · Mkn{' '}
                        {formatRupiah(calc.totalMealAllowance)} · Trs{' '}
                        {formatRupiah(calc.totalTransportAllowance)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[#566D8B]">Acuan 26 Hr</div>
                      <div className="mt-0.5 font-mono-num font-bold text-[#1565D8]">
                        {formatRupiah(calc.baseSalary + dailyTotalRate * 26)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Optional Inline Salary Rate Editor */}
                {isEditing && (
                  <div className="p-4 rounded-[12px] bg-[#F7FAFF] border-[1.5px] border-[#BCD5F5] grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#0D213A] mb-1">
                        Gaji Pokok / GP (Rp)
                      </label>
                      <input
                        type="number"
                        step={50000}
                        min={0}
                        value={user.payroll.baseSalary}
                        onChange={(e) =>
                          onUpdateStaffPayroll(user.id, {
                            ...user.payroll,
                            baseSalary: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full h-9 px-3 text-xs font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[8px] focus:border-[#1565D8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0D213A] mb-1">
                        Tunj. Harian / hari (Rp)
                      </label>
                      <input
                        type="number"
                        step={5000}
                        min={0}
                        value={user.payroll.dailyAllowance}
                        onChange={(e) =>
                          onUpdateStaffPayroll(user.id, {
                            ...user.payroll,
                            dailyAllowance: Math.max(
                              0,
                              Number(e.target.value) || 0,
                            ),
                          })
                        }
                        className="w-full h-9 px-3 text-xs font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[8px] focus:border-[#1565D8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0D213A] mb-1">
                        Tunj. Makan / hari (Rp)
                      </label>
                      <input
                        type="number"
                        step={5000}
                        min={0}
                        value={user.payroll.mealAllowance}
                        onChange={(e) =>
                          onUpdateStaffPayroll(user.id, {
                            ...user.payroll,
                            mealAllowance: Math.max(
                              0,
                              Number(e.target.value) || 0,
                            ),
                          })
                        }
                        className="w-full h-9 px-3 text-xs font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[8px] focus:border-[#1565D8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0D213A] mb-1">
                        Tunj. Transport / hari (Rp)
                      </label>
                      <input
                        type="number"
                        step={5000}
                        min={0}
                        value={user.payroll.transportAllowance}
                        onChange={(e) =>
                          onUpdateStaffPayroll(user.id, {
                            ...user.payroll,
                            transportAllowance: Math.max(
                              0,
                              Number(e.target.value) || 0,
                            ),
                          })
                        }
                        className="w-full h-9 px-3 text-xs font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[8px] focus:border-[#1565D8] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Saved Payroll Snapshots */}
      {savedSnapshotsList.length > 0 && (
        <section className="v5-card overflow-hidden">
          <div className="px-5 sm:px-6 py-4 bg-[#F7FAFF] border-b border-[#D8E5F3]">
            <h3 className="text-sm sm:text-base font-bold text-[#0D213A]">
              Arsip Snapshot Payroll Tersimpan
            </h3>
          </div>
          <div className="divide-y divide-[#E9F1FA]">
            {savedSnapshotsList.map((snap) => (
              <div
                key={snap.periodKey}
                className="px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Lock className="w-3.5 h-3.5 text-[#1565D8]" />
                  <span className="font-bold text-[#0D213A]">
                    {formatDateMediumID(snap.startDate)} –{' '}
                    {formatDateMediumID(snap.endDate)}
                  </span>
                  <span className="text-[#566D8B] text-xs">
                    · disimpan oleh {snap.savedBy}
                  </span>
                </div>
                <span className="font-mono-num font-bold text-[#1565D8]">
                  {formatRupiah(snap.totalNetPay)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SLIP GAJI MODAL + PRINTABLE WHITE-PAPER DOCUMENT */}
      {selectedSlipRow && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Slip Gaji ${selectedSlipRow.name}`}
          className="fixed inset-0 z-50 bg-[#0A1B33]/55 backdrop-blur-[3px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-2xl bg-white rounded-[18px] border border-[#D8E5F3] shadow-2xl overflow-hidden my-auto">
            {/* Modal Action Bar (hidden on print) */}
            <div className="no-print px-5 py-3.5 bg-[#F7FAFF] border-b border-[#D8E5F3] flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-[#566D8B]">
                Pratinjau Slip Gaji · Siap Cetak / Simpan PDF
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintSlip}
                  className="v5-btn-primary h-9 px-4 inline-flex items-center gap-1.5 text-xs font-bold rounded-[10px]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak / Simpan PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSlipUserId(null)}
                  aria-label="Tutup slip gaji"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-[10px] border-[1.5px] border-[#D8E5F3] bg-white text-[#566D8B] hover:border-[#BCD5F5] hover:text-[#0D213A] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* PRINTABLE PAYSLIP DOCUMENT */}
            <div
              id="payslip-print-area"
              className="p-6 sm:p-8 bg-white text-[#0D213A] space-y-6"
            >
              {/* Company Header */}
              <div className="pb-5 border-b-2 border-[#1565D8] flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <BrandLogo size="md" className="mt-0.5" />
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#1565D8]">
                      Elanor Diraya &amp; Elanor Photostudio
                    </div>
                    <h3 className="text-2xl font-bold tracking-tight text-[#0D213A] mt-0.5">
                      SLIP GAJI KARYAWAN
                    </h3>
                    <p className="text-xs text-[#566D8B] mt-0.5 font-mono-num">
                      Periode: {formatDateMediumID(selectedSlipRow.startDate)} –{' '}
                      {formatDateMediumID(selectedSlipRow.endDate)}
                    </p>
                  </div>
                </div>

                <div className="sm:text-right">
                  <span
                    className={`inline-block px-3 py-1 rounded-[7px] border text-xs font-bold tracking-wide ${
                      selectedSlipRow.paymentStatus === 'LUNAS'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-amber-50 border-amber-300 text-amber-800'
                    }`}
                  >
                    {selectedSlipRow.paymentStatus}
                  </span>
                  <div className="text-[11px] text-[#8FA6C4] font-mono-num mt-1.5">
                    Ref: PAY/{selectedSlipRow.userId}/{selectedSlipRow.endDate}
                  </div>
                </div>
              </div>

              {/* Employee Metadata */}
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-y-3 gap-x-4 text-xs sm:text-sm bg-[#F7FAFF] border border-[#D8E5F3] rounded-[12px] p-4">
                <div>
                  <dt className="text-[11px] text-[#566D8B]">Nama Karyawan</dt>
                  <dd className="font-bold text-[#0D213A] mt-0.5">
                    {selectedSlipRow.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#566D8B]">ID Karyawan</dt>
                  <dd className="font-mono-num font-bold text-[#0D213A] mt-0.5">
                    {selectedSlipRow.userId}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#566D8B]">Jumlah Hadir</dt>
                  <dd className="font-mono-num font-bold text-[#1565D8] mt-0.5">
                    {selectedSlipRow.hadirHari} hari
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#566D8B]">Jabatan</dt>
                  <dd className="font-semibold text-[#0D213A] mt-0.5">
                    {selectedSlipRow.position}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#566D8B]">Unit Kerja</dt>
                  <dd className="font-semibold text-[#0D213A] mt-0.5">
                    Unit {selectedSlipRow.unit}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#566D8B]">Tanggal Cetak</dt>
                  <dd className="font-mono-num text-[#566D8B] mt-0.5">
                    {formatDateMediumID(getTodayKey())}
                  </dd>
                </div>
              </dl>

              {/* Earnings & Deductions Table */}
              <div className="space-y-4">
                {/* Rincian Pendapatan */}
                <div className="border border-[#D8E5F3] rounded-[12px] overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F7FAFF] border-b border-[#D8E5F3] text-xs font-bold uppercase tracking-wider text-[#0E4CAD]">
                    Rincian Pendapatan
                  </div>
                  <div className="divide-y divide-[#E9F1FA] text-sm">
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                      <span className="text-[#566D8B]">Gaji Pokok (GP)</span>
                      <span className="font-mono-num font-semibold text-[#0D213A]">
                        {formatRupiah(selectedSlipRow.baseSalary)}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                      <span className="text-[#566D8B]">
                        Tunjangan Harian{' '}
                        <span className="text-xs font-mono-num text-[#8FA6C4]">
                          ({formatRupiah(selectedSlipRow.dailyAllowanceRate)} ×{' '}
                          {selectedSlipRow.hadirHari} hr)
                        </span>
                      </span>
                      <span className="font-mono-num font-semibold text-[#0D213A]">
                        {formatRupiah(selectedSlipRow.totalDailyAllowance)}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                      <span className="text-[#566D8B]">
                        Tunjangan Makan{' '}
                        <span className="text-xs font-mono-num text-[#8FA6C4]">
                          ({formatRupiah(selectedSlipRow.mealAllowanceRate)} ×{' '}
                          {selectedSlipRow.hadirHari} hr)
                        </span>
                      </span>
                      <span className="font-mono-num font-semibold text-[#0D213A]">
                        {formatRupiah(selectedSlipRow.totalMealAllowance)}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                      <span className="text-[#566D8B]">
                        Tunjangan Transport{' '}
                        <span className="text-xs font-mono-num text-[#8FA6C4]">
                          ({formatRupiah(selectedSlipRow.transportAllowanceRate)}{' '}
                          × {selectedSlipRow.hadirHari} hr)
                        </span>
                      </span>
                      <span className="font-mono-num font-semibold text-[#0D213A]">
                        {formatRupiah(selectedSlipRow.totalTransportAllowance)}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                      <span className="text-[#566D8B]">
                        Gaji Lembur{' '}
                        <span className="text-xs font-mono-num text-[#8FA6C4]">
                          ({formatHours(selectedSlipRow.jamLembur)} jam ×{' '}
                          {formatRupiah(selectedSlipRow.overtimeHourlyRate)})
                        </span>
                      </span>
                      <span className="font-mono-num font-semibold text-[#0D213A]">
                        {formatRupiah(selectedSlipRow.overtimePay)}
                      </span>
                    </div>
                    <div className="px-4 py-3 bg-[#F7FAFF] flex items-center justify-between gap-4 font-bold">
                      <span className="text-[#0D213A]">
                        Total Pendapatan (Gaji Kotor)
                      </span>
                      <span className="font-mono-num text-[#0D213A]">
                        {formatRupiah(selectedSlipRow.grossSalary)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Rincian Potongan */}
                <div className="border border-[#D8E5F3] rounded-[12px] overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F7FAFF] border-b border-[#D8E5F3] text-xs font-bold uppercase tracking-wider text-[#0E4CAD]">
                    Rincian Potongan
                  </div>
                  <div className="divide-y divide-[#E9F1FA] text-sm">
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                      <span className="text-[#566D8B]">Potongan Kasbon</span>
                      <span className="font-mono-num font-semibold text-rose-700">
                        - {formatRupiah(selectedSlipRow.potonganKasbon)}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                      <span className="text-[#566D8B]">
                        Piutang / Potongan Lainnya
                      </span>
                      <span className="font-mono-num font-semibold text-rose-700">
                        - {formatRupiah(selectedSlipRow.piutangPotongan)}
                      </span>
                    </div>
                    <div className="px-4 py-3 bg-[#F7FAFF] flex items-center justify-between gap-4 font-bold">
                      <span className="text-[#0D213A]">Total Potongan</span>
                      <span className="font-mono-num text-rose-700">
                        - {formatRupiah(selectedSlipRow.totalDeductions)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Optional Payroll Note on Slip */}
                {selectedSlipRow.payrollNote.trim() !== '' && (
                  <div className="px-4 py-3 rounded-[10px] bg-[#F7FAFF] border border-[#D8E5F3] text-xs text-[#566D8B]">
                    <span className="font-bold text-[#0D213A]">Catatan: </span>
                    <span>{selectedSlipRow.payrollNote}</span>
                  </div>
                )}

                {/* Take Home Pay Highlight */}
                <div className="p-5 rounded-[14px] bg-gradient-to-r from-[#1565D8] to-[#083C8A] text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-blue-100 font-bold">
                      Total Gaji Bersih (Take Home Pay)
                    </div>
                    <div className="text-[11px] text-blue-200 mt-0.5">
                      Gaji Kotor dikurangi Potongan Kasbon &amp;
                      Piutang/Potongan Lainnya
                    </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono-num tracking-tight text-white">
                    {formatRupiah(selectedSlipRow.netSalary)}
                  </div>
                </div>
              </div>

              {/* Signature Footer */}
              <div className="pt-4 grid grid-cols-2 gap-8 text-center text-xs text-[#566D8B]">
                <div>
                  <div>Mengetahui,</div>
                  <div className="font-bold text-[#0D213A] mt-0.5">
                    Direktur / Keuangan
                  </div>
                  <div className="h-14" />
                  <div className="border-t border-[#BCD5F5] pt-1.5 font-bold text-[#0D213A]">
                    Elanor Diraya &amp; Elanor Photostudio
                  </div>
                </div>
                <div>
                  <div>Diterima oleh,</div>
                  <div className="font-bold text-[#0D213A] mt-0.5">
                    {selectedSlipRow.position}
                  </div>
                  <div className="h-14" />
                  <div className="border-t border-[#BCD5F5] pt-1.5 font-bold text-[#0D213A]">
                    {selectedSlipRow.name}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
