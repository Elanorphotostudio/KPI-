import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Edit3,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  formatPoints,
  getRoutineTemplatesForUser,
  shiftDateKey,
} from '../data/kpiTemplate';
import { AppData, AttendanceType, StaffUnit, UserAccount } from '../types';
import {
  computeEmployeeDailyKpi,
  computeMonthlyAttendanceStats,
  formatDateLongID,
  formatDateMediumID,
  formatMonthLongID,
  getCurrentMonthKey,
  getEmployeeTasksSplit,
  getKpiCategory,
  getTodayKey,
} from '../utils/storage';

export interface DirectorAttendanceCorrectionPayload {
  userId: string;
  date: string;
  type: AttendanceType;
  checkInTime: string;
  checkOutTime: string;
  note: string;
  correctionNote: string;
}

interface DirectorTeamViewProps {
  data: AppData;
  activeDate: string;
  onChangeDate: (dateKey: string) => void;
  onQuickAssignTask: (picId: string) => void;
  onCorrectAttendance: (payload: DirectorAttendanceCorrectionPayload) => void;
}

export const DirectorTeamView: React.FC<DirectorTeamViewProps> = ({
  data,
  activeDate,
  onChangeDate,
  onQuickAssignTask,
  onCorrectAttendance,
}) => {
  const today = getTodayKey();
  const [unitFilter, setUnitFilter] = useState<'Semua' | StaffUnit>('Semua');
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [recapMonth, setRecapMonth] = useState(getCurrentMonthKey());

  // Director-only "Koreksi Absensi" form state
  const [corrOpen, setCorrOpen] = useState(false);
  const [corrUserId, setCorrUserId] = useState<string>('');
  const [corrDate, setCorrDate] = useState<string>(activeDate);
  const [corrType, setCorrType] = useState<AttendanceType>('Hadir');
  const [corrIn, setCorrIn] = useState<string>('08:00');
  const [corrOut, setCorrOut] = useState<string>('17:00');
  const [corrLocNote, setCorrLocNote] = useState<string>('');
  const [corrReason, setCorrReason] = useState<string>('');
  const [corrError, setCorrError] = useState<string | null>(null);
  const [corrSuccess, setCorrSuccess] = useState<string | null>(null);

  const activeStaff = useMemo(
    () =>
      data.users.filter(
        (u) =>
          u.role === 'STAF' &&
          u.active &&
          (unitFilter === 'Semua' || u.unit === unitFilter),
      ),
    [data.users, unitFilter],
  );

  const allActiveUsers = useMemo(
    () => data.users.filter((u) => u.active),
    [data.users],
  );

  const openCorrectionFor = (emp: UserAccount, dateKey: string) => {
    const existing = data.attendance[`${emp.id}::${dateKey}`];
    setCorrUserId(emp.id);
    setCorrDate(dateKey);
    setCorrType(existing?.type ?? 'Hadir');
    setCorrIn(existing?.checkInTime ?? data.settings.workStartTime);
    setCorrOut(existing?.checkOutTime ?? data.settings.workEndTime);
    setCorrLocNote(existing?.note ?? '');
    setCorrReason(existing?.correctionNote ?? '');
    setCorrError(null);
    setCorrSuccess(null);
    setCorrOpen(true);
  };

  const handleSubmitCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    setCorrError(null);
    if (!corrUserId || !corrDate) {
      setCorrError('Pilih karyawan dan tanggal terlebih dahulu.');
      return;
    }
    if (corrReason.trim().length === 0) {
      setCorrError(
        'Catatan Koreksi wajib diisi (contoh: konfirmasi WA lupa absen, izin, atau penyesuaian jam).',
      );
      return;
    }

    onCorrectAttendance({
      userId: corrUserId,
      date: corrDate,
      type: corrType,
      checkInTime: corrType === 'Hadir' ? corrIn : '',
      checkOutTime: corrType === 'Hadir' ? corrOut : '',
      note: corrLocNote.trim(),
      correctionNote: corrReason.trim(),
    });

    const targetName =
      data.users.find((u) => u.id === corrUserId)?.name ?? corrUserId;
    setCorrSuccess(
      `Koreksi absensi ${targetName} untuk tanggal ${formatDateMediumID(corrDate)} berhasil disimpan.`,
    );
    setCorrOpen(false);
    window.setTimeout(() => setCorrSuccess(null), 3500);
  };

  const staffRows = useMemo(() => {
    return activeStaff.map((emp) => {
      const att = data.attendance[`${emp.id}::${activeDate}`];
      const routine = data.routines[`${emp.id}::${activeDate}`];
      const kpi = computeEmployeeDailyKpi(emp, activeDate, data);
      const split = getEmployeeTasksSplit(emp.id, activeDate, data.specialTasks);
      return { emp, att, routine, kpi, split };
    });
  }, [activeStaff, activeDate, data]);

  const teamAvgKpi =
    staffRows.length === 0
      ? 0
      : Math.round(
          (staffRows.reduce((s, r) => s + r.kpi.totalScore, 0) /
            staffRows.length) *
            10,
        ) / 10;
  const teamCategory = getKpiCategory(teamAvgKpi);

  const presentCount = staffRows.filter((r) => r.att?.type === 'Hadir').length;
  const lateCount = staffRows.filter(
    (r) => r.att?.type === 'Hadir' && r.att.isLate,
  ).length;
  const absentNoteCount = staffRows.filter(
    (r) => r.att && r.att.type !== 'Hadir',
  ).length;

  const totalOpenSpecial = staffRows.reduce(
    (acc, r) =>
      acc +
      [...r.split.carryOver, ...r.split.dueToday].filter(
        (t) => t.status !== 'SELESAI',
      ).length,
    0,
  );
  const totalCarryOver = staffRows.reduce(
    (acc, r) => acc + r.split.carryOver.length,
    0,
  );
  const totalRoutineDone = staffRows.reduce(
    (acc, r) => acc + r.kpi.routineDone,
    0,
  );
  const totalRoutineAll = staffRows.reduce(
    (acc, r) => acc + r.kpi.routineTotal,
    0,
  );

  return (
    <div className="space-y-4">
      {/* Correction Success Banner */}
      {corrSuccess && (
        <div
          role="status"
          className="p-3.5 rounded-[14px] border border-emerald-200 bg-emerald-50 text-xs sm:text-sm text-emerald-800 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{corrSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setCorrSuccess(null)}
            className="p-1 opacity-70 hover:opacity-100"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Date & Team Metrics Header */}
      <section className="v5-hero-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-[#D8E5F3]">
          <div>
            <div className="inline-block font-mono-num text-[11px] font-bold uppercase tracking-[0.06em] text-[#1565D8] bg-[#E8F1FC] border border-[#BCD5F5] px-2.5 py-1 rounded-[8px]">
              Monitoring Harian Tim · Jam Kerja {data.settings.workStartTime}–
              {data.settings.workEndTime} WIB
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#0D213A] mt-2">
              {formatDateLongID(activeDate)}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateKey(activeDate, -1))}
              className="h-10 w-10 inline-flex items-center justify-center rounded-[10px] border-[1.5px] border-[#D8E5F3] bg-white text-[#566D8B] hover:border-[#BCD5F5] hover:text-[#1565D8] transition-colors"
              aria-label="Hari sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <label className="h-10 inline-flex items-center gap-2 px-3.5 rounded-[10px] border-[1.5px] border-[#BCD5F5] bg-white cursor-pointer hover:border-[#1565D8] transition-colors">
              <Calendar className="w-4 h-4 text-[#1565D8]" />
              <input
                type="date"
                value={activeDate}
                onChange={(e) => {
                  if (e.target.value) onChangeDate(e.target.value);
                }}
                aria-label="Pilih tanggal monitoring tim"
                className="bg-transparent text-sm font-semibold text-[#0D213A] font-mono-num focus:outline-none cursor-pointer"
              />
            </label>

            <button
              type="button"
              onClick={() => onChangeDate(shiftDateKey(activeDate, 1))}
              className="h-10 w-10 inline-flex items-center justify-center rounded-[10px] border-[1.5px] border-[#D8E5F3] bg-white text-[#566D8B] hover:border-[#BCD5F5] hover:text-[#1565D8] transition-colors"
              aria-label="Hari berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {activeDate !== today && (
              <button
                type="button"
                onClick={() => onChangeDate(today)}
                className="h-10 px-3.5 text-xs font-bold text-[#1565D8] bg-[#E8F1FC] border-[1.5px] border-[#BCD5F5] hover:bg-[#DCE9FA] rounded-[10px] transition-colors"
              >
                Hari Ini
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const target = activeStaff[0] ?? allActiveUsers[0];
                if (target) openCorrectionFor(target, activeDate);
              }}
              className="v5-btn-primary h-10 px-4 inline-flex items-center gap-1.5 text-xs font-bold rounded-[10px] whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Koreksi Absensi</span>
            </button>
          </div>
        </div>

        {/* Director-Only Attendance Correction Drawer/Panel */}
        {corrOpen && (
          <form
            onSubmit={handleSubmitCorrection}
            className="p-5 rounded-[14px] border-[1.5px] border-[#BCD5F5] bg-[#F7FAFF] space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#0D213A] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#1565D8]" />
                  <span>Koreksi Absensi (Khusus Direktur)</span>
                </h3>
                <p className="text-xs text-[#566D8B] mt-0.5">
                  Tambah atau ubah absensi karyawan pada tanggal yang sudah
                  terkunci. Wajib mencantumkan Catatan Koreksi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCorrOpen(false)}
                aria-label="Tutup form koreksi"
                className="p-1.5 text-[#566D8B] hover:text-[#0D213A] rounded-[8px]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#0D213A] mb-1.5">
                  Karyawan
                </label>
                <select
                  value={corrUserId}
                  onChange={(e) => {
                    const uid = e.target.value;
                    setCorrUserId(uid);
                    const ex = data.attendance[`${uid}::${corrDate}`];
                    setCorrType(ex?.type ?? 'Hadir');
                    setCorrIn(ex?.checkInTime ?? data.settings.workStartTime);
                    setCorrOut(ex?.checkOutTime ?? data.settings.workEndTime);
                    setCorrLocNote(ex?.note ?? '');
                    setCorrReason(ex?.correctionNote ?? '');
                  }}
                  className="w-full h-10 px-3 text-xs sm:text-sm bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] focus:border-[#1565D8] focus:outline-none"
                >
                  {allActiveUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0D213A] mb-1.5">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={corrDate}
                  onChange={(e) => {
                    const dk = e.target.value;
                    setCorrDate(dk);
                    const ex = data.attendance[`${corrUserId}::${dk}`];
                    setCorrType(ex?.type ?? 'Hadir');
                    setCorrIn(ex?.checkInTime ?? data.settings.workStartTime);
                    setCorrOut(ex?.checkOutTime ?? data.settings.workEndTime);
                    setCorrLocNote(ex?.note ?? '');
                    setCorrReason(ex?.correctionNote ?? '');
                  }}
                  className="w-full h-10 px-3 text-xs sm:text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] focus:border-[#1565D8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0D213A] mb-1.5">
                  Status Kehadiran
                </label>
                <select
                  value={corrType}
                  onChange={(e) =>
                    setCorrType(e.target.value as AttendanceType)
                  }
                  className="w-full h-10 px-3 text-xs sm:text-sm bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] focus:border-[#1565D8] focus:outline-none"
                >
                  <option value="Hadir">Hadir</option>
                  <option value="Izin">Izin</option>
                  <option value="Sakit">Sakit</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0D213A] mb-1.5">
                  Jam Masuk
                </label>
                <input
                  type="time"
                  disabled={corrType !== 'Hadir'}
                  value={corrIn}
                  onChange={(e) => setCorrIn(e.target.value)}
                  className="w-full h-10 px-3 text-xs sm:text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] focus:border-[#1565D8] focus:outline-none disabled:opacity-40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0D213A] mb-1.5">
                  Jam Pulang
                </label>
                <input
                  type="time"
                  disabled={corrType !== 'Hadir'}
                  value={corrOut}
                  onChange={(e) => setCorrOut(e.target.value)}
                  className="w-full h-10 px-3 text-xs sm:text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] focus:border-[#1565D8] focus:outline-none disabled:opacity-40"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#0D213A] mb-1.5">
                  Lokasi / Keterangan (Opsional)
                </label>
                <input
                  type="text"
                  value={corrLocNote}
                  onChange={(e) => setCorrLocNote(e.target.value)}
                  placeholder="Contoh: Studio Utama / Site Bintaro"
                  className="w-full h-10 px-3 text-xs sm:text-sm bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0D213A] mb-1.5">
                  Catatan Koreksi{' '}
                  <span className="text-rose-600">* (Wajib)</span>
                </label>
                <input
                  type="text"
                  value={corrReason}
                  onChange={(e) => {
                    setCorrReason(e.target.value);
                    if (corrError) setCorrError(null);
                  }}
                  placeholder="Contoh: Konfirmasi WA lupa absen masuk / surat izin"
                  className="w-full h-10 px-3 text-xs sm:text-sm bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:outline-none"
                />
              </div>
            </div>

            {corrError && (
              <div className="p-3 rounded-[10px] border border-rose-200 bg-rose-50 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{corrError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCorrOpen(false)}
                className="h-10 px-4 text-xs font-semibold text-[#566D8B] bg-white border-[1.5px] border-[#D8E5F3] hover:border-[#BCD5F5] hover:text-[#0D213A] rounded-[10px] transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                className="v5-btn-primary h-10 px-5 text-xs font-bold rounded-[10px]"
              >
                Simpan Koreksi Absensi
              </button>
            </div>
          </form>
        )}

        {/* 4 Team KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-[14px] border-[1.5px] border-[#D8E5F3] bg-white shadow-[0_2px_6px_rgba(13,33,58,0.02)]">
            <div className="text-xs font-semibold text-[#566D8B]">
              Rata-rata KPI Tim
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-bold text-[#1565D8] font-mono-num">
                {formatPoints(teamAvgKpi)}
              </span>
              <span className="text-xs text-[#8FA6C4] font-mono-num">/100</span>
            </div>
            <div
              className={`mt-1 text-xs font-bold ${teamCategory.textClass}`}
            >
              {teamCategory.label}
            </div>
          </div>

          <div className="p-4 rounded-[14px] border-[1.5px] border-[#D8E5F3] bg-white shadow-[0_2px_6px_rgba(13,33,58,0.02)]">
            <div className="text-xs font-semibold text-[#566D8B]">
              Kehadiran Staf
            </div>
            <div className="mt-1.5 flex items-baseline gap-1">
              <span className="text-2xl sm:text-3xl font-bold text-[#0D213A] font-mono-num">
                {presentCount}
              </span>
              <span className="text-xs text-[#8FA6C4] font-mono-num">
                / {staffRows.length} hadir
              </span>
            </div>
            <div className="mt-1 text-xs text-[#566D8B] font-mono-num">
              {lateCount} terlambat · {absentNoteCount} izin/sakit
            </div>
          </div>

          <div className="p-4 rounded-[14px] border-[1.5px] border-[#D8E5F3] bg-white shadow-[0_2px_6px_rgba(13,33,58,0.02)]">
            <div className="text-xs font-semibold text-[#566D8B]">
              Tugas Khusus Terbuka
            </div>
            <div className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#0D213A] font-mono-num">
              {totalOpenSpecial}
            </div>
            <div
              className={`mt-1 text-xs font-mono-num ${
                totalCarryOver > 0
                  ? 'text-amber-700 font-bold'
                  : 'text-[#566D8B]'
              }`}
            >
              {totalCarryOver} carry-over melewati tenggat
            </div>
          </div>

          <div className="p-4 rounded-[14px] border-[1.5px] border-[#D8E5F3] bg-white shadow-[0_2px_6px_rgba(13,33,58,0.02)]">
            <div className="text-xs font-semibold text-[#566D8B]">
              Tugas Rutin Selesai
            </div>
            <div className="mt-1.5 flex items-baseline gap-1">
              <span className="text-2xl sm:text-3xl font-bold text-[#0D213A] font-mono-num">
                {totalRoutineDone}
              </span>
              <span className="text-xs text-[#8FA6C4] font-mono-num">
                / {totalRoutineAll}
              </span>
            </div>
            <div className="mt-1 text-xs text-[#566D8B] font-mono-num">
              {totalRoutineAll > 0
                ? `${Math.round((totalRoutineDone / totalRoutineAll) * 100)}% tuntas`
                : '0%'}
            </div>
          </div>
        </div>
      </section>

      {/* Per-Employee Performance & Attendance */}
      <section className="v5-card overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-[#F7FAFF] border-b border-[#D8E5F3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0D213A]">
              Kinerja &amp; Absensi Per Staf
            </h3>
            <p className="text-xs text-[#566D8B] mt-0.5">
              Klik <strong className="text-[#0D213A]">Koreksi</strong> untuk
              mengubah atau melengkapi absensi tanggal yang terlewat.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter unit kerja"
            className="inline-flex items-center p-1 bg-[#E9F1FB] border border-[#BCD5F5] rounded-[12px] self-start sm:self-center gap-1"
          >
            {(['Semua', 'Proyek', 'Studio', 'Kantor'] as const).map((unit) => (
              <button
                key={unit}
                type="button"
                role="tab"
                aria-selected={unitFilter === unit}
                onClick={() => setUnitFilter(unit)}
                className={`h-8 px-3 text-xs rounded-[8px] transition-all whitespace-nowrap ${
                  unitFilter === unit
                    ? 'bg-white text-[#1565D8] font-bold shadow-[0_2px_6px_rgba(21,101,216,0.14)]'
                    : 'text-[#566D8B] font-semibold hover:text-[#0D213A]'
                }`}
              >
                {unit}
              </button>
            ))}
          </div>
        </div>

        {staffRows.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#566D8B]">
            Tidak ada staf aktif pada filter unit ini.
          </div>
        ) : (
          <div className="divide-y divide-[#E9F1FA]">
            {staffRows.map(({ emp, att, routine, kpi, split }) => {
              const cat = getKpiCategory(kpi.totalScore);
              const isExpanded = expandedUserId === emp.id;
              const routineTemplates = getRoutineTemplatesForUser(emp);
              const activeTasks = [...split.carryOver, ...split.dueToday];

              return (
                <div key={emp.id} className="bg-white">
                  <div className="px-5 sm:px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 hover:bg-[#F7FAFF] transition-colors">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedUserId(isExpanded ? null : emp.id)
                      }
                      className="flex-1 text-left min-w-0"
                    >
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="text-sm sm:text-base font-bold text-[#0D213A]">
                          {emp.name}
                        </span>
                        <span className="text-xs text-[#566D8B]">
                          {emp.id} · {emp.position} · Unit {emp.unit}
                        </span>
                        {split.carryOver.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {split.carryOver.length} Carry-Over
                          </span>
                        )}
                        {kpi.adjustedNoSpecial && (
                          <span className="px-2 py-0.5 rounded-[6px] border border-[#D4E4F7] bg-[#EEF5FC] text-[11px] font-semibold text-[#24507C]">
                            Tanpa Mandat Khusus
                          </span>
                        )}
                        {att?.correctionNote && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] border border-[#BCD5F5] bg-[#E8F1FC] text-[11px] font-bold text-[#1565D8]">
                            <ShieldCheck className="w-3 h-3" />
                            Dikoreksi
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                        {att ? (
                          att.type === 'Hadir' ? (
                            <span
                              className={`font-semibold font-mono-num ${
                                att.isLate
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                              }`}
                            >
                              Masuk {att.checkInTime ?? '--:--'}
                              {att.checkOutTime
                                ? ` · Pulang ${att.checkOutTime}`
                                : ''}{' '}
                              ({att.isLate ? 'Terlambat' : 'Tepat Waktu'})
                            </span>
                          ) : (
                            <span className="font-semibold text-[#0D213A]">
                              {att.type}
                            </span>
                          )
                        ) : (
                          <span className="text-rose-600 font-semibold">
                            Belum Absen
                          </span>
                        )}

                        <span className="text-[#BCD5F5]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#566D8B] font-mono-num">
                          Rutin {kpi.routineDone}/{kpi.routineTotal} (
                          {formatPoints(kpi.routineEarnedPts)}/
                          {formatPoints(kpi.routineMaxPts)}p)
                        </span>
                        <span className="text-[#BCD5F5]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#566D8B] font-mono-num">
                          Khusus {kpi.specialDone}/{kpi.specialTotal}
                        </span>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center justify-between md:justify-end gap-2 shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-[#1565D8] font-mono-num">
                          {formatPoints(kpi.totalScore)}/100
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-[7px] border text-[11px] font-bold ${cat.bgClass} ${cat.textClass} ${cat.borderClass}`}
                        >
                          {cat.label}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => openCorrectionFor(emp, activeDate)}
                        className="h-9 px-3 inline-flex items-center gap-1 text-xs font-semibold text-[#566D8B] bg-white border-[1.5px] border-[#D8E5F3] hover:border-[#BCD5F5] hover:text-[#0D213A] rounded-[9px] transition-colors whitespace-nowrap"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Koreksi</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onQuickAssignTask(emp.id)}
                        className="h-9 px-3 inline-flex items-center gap-1 text-xs font-bold text-[#1565D8] bg-[#E8F1FC] border-[1.5px] border-[#BCD5F5] hover:bg-[#DCE9FA] rounded-[9px] transition-colors whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tugas</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedUserId(isExpanded ? null : emp.id)
                        }
                        aria-label="Toggle detail karyawan"
                        className="h-9 w-9 inline-flex items-center justify-center rounded-[9px] border-[1.5px] border-[#D8E5F3] bg-white text-[#566D8B] hover:border-[#BCD5F5] hover:text-[#1565D8] transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-5 sm:px-6 pb-5 pt-3.5 bg-[#F7FAFF] border-t border-[#D8E5F3] space-y-3">
                      {att?.correctionNote && (
                        <div className="p-3 rounded-[10px] border border-[#BCD5F5] bg-[#E8F1FC] text-xs text-[#0D213A] flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-[#1565D8] shrink-0" />
                          <span>
                            <strong className="text-[#0E4CAD]">
                              Catatan Koreksi Direktur:
                            </strong>{' '}
                            {att.correctionNote}
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="bg-white border-[1.5px] border-[#D8E5F3] rounded-[14px] p-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-xs font-bold text-[#0D213A]">
                              Checklist Rutin · {emp.position} (
                              {formatPoints(kpi.routineEarnedPts)}/
                              {formatPoints(kpi.routineMaxPts)} poin)
                            </h4>
                            {att?.note && (
                              <span className="text-xs text-[#566D8B] truncate max-w-[180px]">
                                Lokasi: {att.note}
                              </span>
                            )}
                          </div>
                          <ul className="space-y-2">
                            {routineTemplates.map((tpl) => {
                              const st = routine?.items?.[tpl.id];
                              return (
                                <li
                                  key={tpl.id}
                                  className="text-xs leading-relaxed"
                                >
                                  <div className="flex items-baseline justify-between gap-2">
                                    <div>
                                      <span
                                        className={`font-bold font-mono-num ${
                                          st?.checked
                                            ? 'text-emerald-700'
                                            : 'text-[#8FA6C4]'
                                        }`}
                                      >
                                        {st?.checked ? '[Selesai]' : '[Belum]'}
                                      </span>{' '}
                                      <span className="font-mono-num text-[11px] font-bold text-[#1565D8]">
                                        {tpl.id}
                                      </span>{' '}
                                      <span className="text-[#0D213A]">
                                        {tpl.title}
                                      </span>
                                    </div>
                                    <span className="font-mono-num text-[11px] font-bold text-[#0E4CAD] shrink-0">
                                      {tpl.points}p
                                    </span>
                                  </div>
                                  {st?.note?.trim() && (
                                    <div className="mt-0.5 pl-3 text-[#566D8B]">
                                      Catatan: {st.note}
                                    </div>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        </div>

                        <div className="bg-white border-[1.5px] border-[#D8E5F3] rounded-[14px] p-4 space-y-2.5">
                          <h4 className="text-xs font-bold text-[#0D213A]">
                            Tugas Khusus &amp; Carry-Over ({activeTasks.length})
                          </h4>
                          {activeTasks.length === 0 ? (
                            <p className="text-xs text-[#566D8B]">
                              Tanpa Mandat Khusus pada tanggal ini (bobot
                              dinormalisasi proporsional).
                            </p>
                          ) : (
                            <ul className="space-y-2.5">
                              {activeTasks.map((t) => {
                                const isCo =
                                  t.dueDate < activeDate &&
                                  t.status !== 'SELESAI';
                                return (
                                  <li
                                    key={t.id}
                                    className="text-xs space-y-1 pb-2.5 border-b border-[#E9F1FA] last:border-b-0 last:pb-0"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-bold text-[#0D213A]">
                                        {t.title}
                                      </span>
                                      <span
                                        className={`font-bold shrink-0 ${
                                          t.status === 'SELESAI'
                                            ? 'text-emerald-700'
                                            : isCo
                                              ? 'text-rose-600'
                                              : 'text-amber-700'
                                        }`}
                                      >
                                        {t.status}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-[#566D8B] font-mono-num">
                                      Tenggat {formatDateMediumID(t.dueDate)} ·{' '}
                                      {formatPoints(t.points)} poin
                                      {isCo ? ' · Carry-Over' : ''}
                                    </div>
                                    {t.resultNote.trim() ? (
                                      <div className="text-[#0D213A] bg-[#F7FAFF] border border-[#D8E5F3] rounded-[8px] px-2.5 py-1.5">
                                        <span className="font-bold text-[#0E4CAD]">
                                          Hasil PIC:
                                        </span>{' '}
                                        {t.resultNote}
                                      </div>
                                    ) : (
                                      <div className="text-[#8FA6C4] italic">
                                        Belum ada catatan hasil dari PIC.
                                      </div>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Monthly Attendance Recap (All 5 Users Including Director) */}
      <section className="v5-card overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-[#F7FAFF] border-b border-[#D8E5F3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0D213A]">
              Rekap Absensi Bulanan · {formatMonthLongID(recapMonth)}
            </h3>
            <p className="text-xs text-[#566D8B] mt-0.5">
              Akumulasi kehadiran seluruh akun aktif (patokan masuk{' '}
              {data.settings.workStartTime} WIB) yang tersinkron ke Slip Gaji.
            </p>
          </div>
          <label className="h-9 inline-flex items-center gap-2 px-3 rounded-[10px] border-[1.5px] border-[#BCD5F5] bg-white self-start sm:self-center cursor-pointer hover:border-[#1565D8] transition-colors">
            <Calendar className="w-3.5 h-3.5 text-[#1565D8]" />
            <input
              type="month"
              value={recapMonth}
              onChange={(e) => {
                if (e.target.value) setRecapMonth(e.target.value);
              }}
              aria-label="Pilih bulan rekap absensi"
              className="bg-transparent text-xs font-bold text-[#0D213A] font-mono-num focus:outline-none cursor-pointer"
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D8E5F3] bg-[#F8FBFF] text-xs font-bold text-[#566D8B]">
                <th className="py-3 px-5 sm:px-6">Nama &amp; Unit</th>
                <th className="py-3 px-4 text-right">Tepat Waktu</th>
                <th className="py-3 px-4 text-right">Terlambat</th>
                <th className="py-3 px-4 text-right">Izin</th>
                <th className="py-3 px-4 text-right">Sakit</th>
                <th className="py-3 px-5 sm:px-6 text-right">Total Hadir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9F1FA] text-sm">
              {allActiveUsers.map((emp) => {
                const st = computeMonthlyAttendanceStats(
                  emp.id,
                  recapMonth,
                  data,
                );
                const totalHadir = st.hadirTepat + st.hadirTerlambat;
                return (
                  <tr
                    key={emp.id}
                    className="hover:bg-[#F7FAFF] transition-colors"
                  >
                    <td className="py-3.5 px-5 sm:px-6">
                      <div className="font-bold text-[#0D213A]">
                        {emp.name}{' '}
                        <span className="text-xs font-semibold font-mono-num text-[#1565D8]">
                          ({emp.id})
                        </span>
                      </div>
                      <div className="text-xs text-[#566D8B]">
                        {emp.position} · Unit {emp.unit}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-bold text-emerald-700">
                      {st.hadirTepat}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-bold text-amber-700">
                      {st.hadirTerlambat}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-[#566D8B]">
                      {st.izin}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-[#566D8B]">
                      {st.sakit}
                    </td>
                    <td className="py-3.5 px-5 sm:px-6 text-right font-mono-num font-bold text-[#0D213A]">
                      {totalHadir} hari
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
