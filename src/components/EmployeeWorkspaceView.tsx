import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Clock,
  FileText,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import {
  formatPoints,
  getRoutineTemplatesForUser,
} from '../data/kpiTemplate';
import {
  AppData,
  AttendanceType,
  SpecialTask,
  SpecialTaskStatus,
  UserAccount,
} from '../types';
import {
  computeEmployeeDailyKpi,
  formatDateLongID,
  formatDateMediumID,
  getEmployeeTasksSplit,
  getKpiCategory,
  getTodayKey,
} from '../utils/storage';

interface EmployeeWorkspaceViewProps {
  user: UserAccount;
  data: AppData;
  activeDate: string;
  onClockIn: (date: string, note: string) => void;
  onClockOut: (date: string, note: string) => void;
  onMarkAbsence: (
    date: string,
    type: Exclude<AttendanceType, 'Hadir'>,
    note: string,
  ) => void;
  onUpdateAttendanceNote: (date: string, note: string) => void;
  onToggleRoutine: (date: string, itemId: string) => void;
  onUpdateRoutineNote: (date: string, itemId: string, note: string) => void;
  onUpdateSpecialTask: (
    taskId: string,
    patch: Partial<Pick<SpecialTask, 'status' | 'resultNote'>>,
  ) => void;
}

export const EmployeeWorkspaceView: React.FC<EmployeeWorkspaceViewProps> = ({
  user,
  data,
  activeDate,
  onClockIn,
  onClockOut,
  onMarkAbsence,
  onUpdateAttendanceNote,
  onToggleRoutine,
  onUpdateRoutineNote,
  onUpdateSpecialTask,
}) => {
  const today = getTodayKey();
  // Strict real-time lock: staff attendance is only permitted on today's date
  const effectiveDate = activeDate === today ? today : activeDate;
  const isPastDate = effectiveDate < today;
  const isAttendanceLocked = effectiveDate !== today;

  const attKey = `${user.id}::${effectiveDate}`;
  const attRec = data.attendance[attKey];
  const routineRec = data.routines[attKey];
  const routineTemplates = getRoutineTemplatesForUser(user);

  const [attNoteDraft, setAttNoteDraft] = useState(attRec?.note ?? '');
  const [noteSavedFlash, setNoteSavedFlash] = useState(false);
  const [openRoutineNotes, setOpenRoutineNotes] = useState<
    Record<string, boolean>
  >({});
  const [taskNoteErrors, setTaskNoteErrors] = useState<Record<string, string>>(
    {},
  );

  useEffect(() => {
    setAttNoteDraft(attRec?.note ?? '');
    setNoteSavedFlash(false);
  }, [attKey, attRec?.note]);

  const kpi = computeEmployeeDailyKpi(user, effectiveDate, data);
  const category = getKpiCategory(kpi.totalScore);
  const { carryOver, dueToday, upcoming } = getEmployeeTasksSplit(
    user.id,
    effectiveDate,
    data.specialTasks,
  );

  const handleStatusChange = (
    task: SpecialTask,
    nextStatus: SpecialTaskStatus,
  ) => {
    if (nextStatus === 'SELESAI' && task.resultNote.trim().length === 0) {
      setTaskNoteErrors((prev) => ({
        ...prev,
        [task.id]:
          'Wajib mengisi catatan hasil pekerjaan terlebih dahulu sebelum menandai SELESAI.',
      }));
      return;
    }
    setTaskNoteErrors((prev) => {
      if (!prev[task.id]) return prev;
      const next = { ...prev };
      delete next[task.id];
      return next;
    });
    onUpdateSpecialTask(task.id, { status: nextStatus });
  };

  const handleResultNoteChange = (taskId: string, value: string) => {
    if (value.trim().length > 0 && taskNoteErrors[taskId]) {
      setTaskNoteErrors((prev) => {
        const next = { ...prev };
        delete next[taskId];
        return next;
      });
    }
    onUpdateSpecialTask(taskId, { resultNote: value });
  };

  const handleSaveAttNote = () => {
    if (isAttendanceLocked) return;
    onUpdateAttendanceNote(effectiveDate, attNoteDraft);
    setNoteSavedFlash(true);
    window.setTimeout(() => setNoteSavedFlash(false), 1800);
  };

  const renderSpecialTaskCard = (task: SpecialTask, isCarryOver: boolean) => {
    const errMsg = taskNoteErrors[task.id];
    const isDone = task.status === 'SELESAI';
    const hasResultNote = task.resultNote.trim().length > 0;

    return (
      <div
        key={task.id}
        className={`p-4 rounded-[14px] border-[1.5px] transition-colors space-y-3 ${
          isDone
            ? 'bg-[#F7FAFF] border-[#D8E5F3]'
            : isCarryOver
              ? 'bg-amber-50/50 border-amber-200'
              : 'bg-[#F7FAFF] border-[#D8E5F3]'
        }`}
      >
        <div className="flex flex-col gap-2.5">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              {isCarryOver ? (
                <span className="font-semibold text-amber-700 inline-flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Carry-Over · Tenggat {formatDateMediumID(task.dueDate)}
                </span>
              ) : (
                <span className="text-[#566D8B] font-mono-num">
                  Tenggat {formatDateMediumID(task.dueDate)}
                </span>
              )}
              <span className="text-[#BCD5F5]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-num font-bold text-[#1565D8]">
                {formatPoints(task.points)} poin
              </span>
            </div>

            <h4
              className={`text-sm font-bold leading-snug ${
                isDone
                  ? 'text-[#8FA6C4] line-through decoration-[#BCD5F5]'
                  : 'text-[#0D213A]'
              }`}
            >
              {task.title}
            </h4>

            <p className="text-xs text-[#566D8B] leading-relaxed whitespace-pre-line">
              {task.description}
            </p>
          </div>

          <div
            role="group"
            aria-label={`Status tugas ${task.title}`}
            className="inline-flex items-center p-1 bg-[#E9F1FB] border border-[#BCD5F5] rounded-[10px] self-start shrink-0"
          >
            {(['PENDING', 'PROSES', 'SELESAI'] as SpecialTaskStatus[]).map(
              (st) => {
                const active = task.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStatusChange(task, st)}
                    className={`h-8 px-3 text-[11px] font-bold rounded-[7px] transition-all whitespace-nowrap ${
                      active
                        ? st === 'SELESAI'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : st === 'PROSES'
                            ? 'bg-[#1565D8] text-white shadow-xs'
                            : 'bg-white text-[#0D213A] shadow-xs'
                        : 'text-[#566D8B] hover:text-[#0D213A]'
                    }`}
                  >
                    {st}
                  </button>
                );
              },
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`res-note-${task.id}`}
              className="text-[11px] font-semibold text-[#0D213A]"
            >
              Catatan Hasil Pekerjaan{' '}
              <span className="font-normal text-[#566D8B]">
                (wajib sebelum SELESAI)
              </span>
            </label>
            {hasResultNote && (
              <span className="text-[11px] font-semibold text-emerald-700">
                Terisi
              </span>
            )}
          </div>
          <textarea
            id={`res-note-${task.id}`}
            rows={2}
            value={task.resultNote}
            onChange={(e) => handleResultNoteChange(task.id, e.target.value)}
            placeholder="Tuliskan hasil pengerjaan, bukti tindak lanjut, nominal, atau kendala..."
            className={`w-full px-3 py-2 text-xs rounded-[10px] border-[1.5px] transition-colors focus:outline-none focus:ring-2 focus:ring-[#1565D8]/15 resize-y leading-relaxed bg-white text-[#0D213A] placeholder:text-[#8FA6C4] ${
              errMsg
                ? 'border-rose-400 focus:border-rose-500'
                : hasResultNote
                  ? 'border-emerald-300 focus:border-[#1565D8]'
                  : 'border-[#BCD5F5] focus:border-[#1565D8]'
            }`}
          />
          {errMsg && (
            <p className="text-xs font-medium text-rose-700 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
              <span>{errMsg}</span>
            </p>
          )}
        </div>
      </div>
    );
  };

  const scorePct = Math.min(100, Math.round(kpi.totalScore));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[440px_1fr] xl:grid-cols-[480px_1fr] gap-5 items-stretch">
      {/* LEFT COLUMN STACK: Hero KPI Card + Attendance + Special Assignments */}
      <div className="flex flex-col gap-4 min-w-0">
        {/* 1. HERO KPI METRICS CARD */}
        <section className="v5-hero-card p-5 sm:p-6">
          <div className="inline-block font-mono-num text-[11px] font-bold uppercase tracking-[0.06em] text-[#1565D8] bg-[#E8F1FC] border border-[#BCD5F5] px-2.5 py-1 rounded-[8px]">
            {user.id} · {user.position} · Unit {user.unit}
          </div>

          <h2 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#0D213A] mt-2.5 mb-2">
            {formatDateLongID(effectiveDate)}
          </h2>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EDF5FF] border border-[#C8DFFA] rounded-[8px] text-xs font-semibold text-[#0E4CAD]">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isAttendanceLocked
                ? 'Terkunci · Hari Sebelumnya'
                : 'Hari Ini (Real-Time) · Tanggal Lewat Terkunci'}
            </span>
          </div>

          {/* Crisp Score Display Box */}
          <div className="mt-4 mb-3 p-4 bg-white border-[1.5px] border-[#D8E5F3] rounded-[14px] shadow-[0_3px_8px_rgba(13,33,58,0.03)] flex items-end justify-between gap-3">
            <div>
              <span className="block text-[11px] uppercase font-bold tracking-[0.06em] text-[#566D8B] mb-1">
                Skor KPI Harian
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-mono-num text-5xl sm:text-[54px] font-bold leading-none tracking-[-0.03em] text-[#1565D8]">
                  {formatPoints(kpi.totalScore)}
                </span>
                <span className="font-mono-num text-lg font-semibold text-[#8FA6C4]">
                  /100
                </span>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <span
                className={`px-3 py-1 rounded-[7px] border text-[11px] font-bold whitespace-nowrap ${category.bgClass} ${category.textClass} ${category.borderClass}`}
              >
                {category.label}
              </span>
              {kpi.adjustedNoSpecial && (
                <span className="px-3 py-1 rounded-[7px] border border-[#D4E4F7] bg-[#EEF5FC] text-[#24507C] text-[11px] font-semibold whitespace-nowrap">
                  Tanpa Mandat Khusus
                </span>
              )}
            </div>
          </div>

          {/* 3 Metric Breakdown Cells */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-white border-[1.5px] border-[#D8E5F3] rounded-[12px] p-3">
              <div className="text-[11px] font-semibold text-[#566D8B] truncate">
                Absensi ({user.kpiWeights.attendance}%)
              </div>
              <div className="font-mono-num text-[17px] font-bold text-[#0D213A] mt-1">
                {formatPoints(kpi.attendanceScore)}
                <span className="text-[11px] font-medium text-[#8FA6C4]">
                  /{formatPoints(kpi.attendanceMax)}
                </span>
              </div>
            </div>

            <div className="bg-white border-[1.5px] border-[#D8E5F3] rounded-[12px] p-3">
              <div className="text-[11px] font-semibold text-[#566D8B] truncate">
                Rutin ({formatPoints(kpi.routineEarnedPts)}/
                {formatPoints(kpi.routineMaxPts)}p)
              </div>
              <div className="font-mono-num text-[17px] font-bold text-[#0D213A] mt-1">
                {formatPoints(kpi.routineScore)}
                <span className="text-[11px] font-medium text-[#8FA6C4]">
                  /{formatPoints(kpi.routineMax)}
                </span>
              </div>
            </div>

            <div className="bg-white border-[1.5px] border-[#D8E5F3] rounded-[12px] p-3">
              <div className="text-[11px] font-semibold text-[#566D8B] truncate">
                Khusus ({kpi.specialDone}/{kpi.specialTotal})
              </div>
              <div className="mt-1 font-mono-num text-[17px] font-bold text-[#0D213A]">
                {kpi.adjustedNoSpecial ? (
                  <span className="font-sans text-[13px] font-bold text-[#1565D8]">
                    Normalisasi
                  </span>
                ) : (
                  <>
                    {formatPoints(kpi.specialScore)}
                    <span className="text-[11px] font-medium text-[#8FA6C4]">
                      /{formatPoints(kpi.specialMax)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Score Progress Track */}
          <div className="h-2 w-full bg-[#E2ECF7] rounded-full overflow-hidden mt-3.5 mb-2.5">
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{
                width: `${scorePct}%`,
                backgroundColor: category.hex,
              }}
            />
          </div>

          {kpi.adjustedNoSpecial && (
            <p className="text-xs text-[#566D8B] leading-relaxed bg-[#F8FBFF] border border-[#E9F1FA] px-3.5 py-2.5 rounded-[10px]">
              Status{' '}
              <strong className="font-bold text-[#0D213A]">
                Tanpa Mandat Khusus
              </strong>
              : tidak ada tugas khusus jatuh tempo hari ini, sehingga bobot
              Khusus ({user.kpiWeights.special}%) dinormalisasi proporsional ke
              Absensi &amp; Rutin agar skor tetap adil.
            </p>
          )}
        </section>

        {/* 2. ATTENDANCE PANEL */}
        <section className="v5-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[17px] font-bold tracking-[-0.01em] text-[#0D213A]">
                  Absensi Harian
                </h3>
                {isAttendanceLocked && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[7px] border border-[#D8E5F3] bg-[#F7FAFF] text-[11px] font-semibold text-[#566D8B]">
                    <Lock className="w-3 h-3" />
                    Terkunci
                  </span>
                )}
              </div>
              <p className="font-mono-num text-[11px] text-[#566D8B] mt-1">
                Jam kerja standar: {data.settings.workStartTime} –{' '}
                {data.settings.workEndTime} WIB · Berlaku hanya untuk hari ini
              </p>
            </div>

            {attRec && (
              <div className="text-[11px] font-bold">
                {attRec.type === 'Hadir' ? (
                  <span
                    className={`inline-block px-2.5 py-1 rounded-[7px] border ${
                      attRec.isLate
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {attRec.isLate
                      ? 'Hadir · Terlambat'
                      : 'Hadir · Tepat Waktu'}
                  </span>
                ) : (
                  <span className="inline-block px-2.5 py-1 rounded-[7px] border bg-[#E8F1FC] text-[#0E4CAD] border-[#BCD5F5]">
                    Tercatat: {attRec.type}
                  </span>
                )}
              </div>
            )}
          </div>

          {isPastDate && (
            <div className="mt-3 p-3 rounded-[10px] border border-amber-200 bg-amber-50 text-xs text-amber-900 flex items-start gap-2">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>
                Absensi hari yang sudah lewat terkunci. Silakan konfirmasi ke
                Direktur untuk koreksi.
              </span>
            </div>
          )}

          {!attRec ? (
            <div className="mt-3.5 space-y-3">
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#1565D8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  disabled={isAttendanceLocked}
                  value={attNoteDraft}
                  onChange={(e) => setAttNoteDraft(e.target.value)}
                  placeholder="Lokasi kerja atau keterangan izin/sakit (misal: Kantor Pusat / Studio / Site)..."
                  aria-label="Catatan lokasi atau izin absensi"
                  className="w-full h-12 pl-11 pr-4 text-[13px] bg-white border-[1.5px] border-[#BCD5F5] rounded-[12px] text-[#0D213A] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:ring-[3px] focus:ring-[#1565D8]/15 focus:outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1.6fr_1fr_1fr] gap-2.5">
                <button
                  type="button"
                  disabled={isAttendanceLocked}
                  onClick={() => onClockIn(effectiveDate, attNoteDraft)}
                  className="v5-btn-primary h-12 px-4 rounded-[12px] text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>Absen Masuk Sekarang</span>
                </button>

                <button
                  type="button"
                  disabled={isAttendanceLocked}
                  onClick={() =>
                    onMarkAbsence(effectiveDate, 'Izin', attNoteDraft)
                  }
                  className="h-12 px-3 bg-white border-[1.5px] border-[#D8E5F3] hover:border-[#BCD5F5] hover:bg-[#F7FAFF] text-[#0D213A] text-xs font-semibold rounded-[12px] transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Catat Izin
                </button>

                <button
                  type="button"
                  disabled={isAttendanceLocked}
                  onClick={() =>
                    onMarkAbsence(effectiveDate, 'Sakit', attNoteDraft)
                  }
                  className="h-12 px-3 bg-white border-[1.5px] border-[#D8E5F3] hover:border-[#BCD5F5] hover:bg-[#F7FAFF] text-[#0D213A] text-xs font-semibold rounded-[12px] transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Catat Sakit
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3.5">
              {attRec.type === 'Hadir' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3.5 rounded-[12px] border-[1.5px] border-[#D8E5F3] bg-[#F7FAFF] flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-semibold text-[#566D8B]">
                        Jam Masuk
                      </div>
                      <div className="text-xl font-bold text-[#0D213A] font-mono-num mt-0.5">
                        {attRec.checkInTime ?? '--:--'}
                      </div>
                    </div>
                    <Clock className="w-5 h-5 text-[#1565D8]" />
                  </div>

                  <div className="p-3.5 rounded-[12px] border-[1.5px] border-[#D8E5F3] bg-[#F7FAFF] flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold text-[#566D8B]">
                        Jam Pulang
                      </div>
                      <div className="text-xl font-bold text-[#0D213A] font-mono-num mt-0.5">
                        {attRec.checkOutTime ?? 'Belum'}
                      </div>
                    </div>
                    {!attRec.checkOutTime && !isAttendanceLocked && (
                      <button
                        type="button"
                        onClick={() => onClockOut(effectiveDate, attNoteDraft)}
                        className="v5-btn-primary h-9 px-3 inline-flex items-center gap-1.5 text-[11px] font-bold rounded-[10px] whitespace-nowrap shrink-0"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Pulang</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {attRec.correctionNote && (
                <div className="p-3 rounded-[10px] border border-[#BCD5F5] bg-[#E8F1FC] text-xs text-[#0D213A] flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#1565D8] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-[#0E4CAD]">
                      Koreksi Direktur:
                    </span>{' '}
                    {attRec.correctionNote}
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <MapPin className="w-4 h-4 text-[#1565D8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    disabled={isAttendanceLocked}
                    value={attNoteDraft}
                    onChange={(e) => setAttNoteDraft(e.target.value)}
                    placeholder="Catatan lokasi kerja / keterangan..."
                    aria-label="Edit catatan absensi"
                    className="w-full h-10 pl-10 pr-3 text-xs sm:text-sm bg-white border-[1.5px] border-[#BCD5F5] rounded-[10px] text-[#0D213A] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:outline-none disabled:opacity-50"
                  />
                </div>
                <button
                  type="button"
                  disabled={isAttendanceLocked}
                  onClick={handleSaveAttNote}
                  className="h-10 px-4 text-xs font-bold text-[#1565D8] bg-[#E8F1FC] border-[1.5px] border-[#BCD5F5] hover:bg-[#DCE9FA] rounded-[10px] transition-colors whitespace-nowrap shrink-0 disabled:opacity-40"
                >
                  {noteSavedFlash ? 'Tersimpan' : 'Simpan Catatan'}
                </button>
              </div>

              <p className="text-[11px] text-[#566D8B] leading-relaxed">
                Absensi hari ini sudah tercatat (anti-dobel aktif). Absensi hari
                yang sudah lewat terkunci. Silakan konfirmasi ke Direktur untuk
                koreksi.
              </p>
            </div>
          )}
        </section>

        {/* 3. CARRY-OVER SPECIAL TASKS (IF ANY) */}
        {carryOver.length > 0 && (
          <section className="v5-card border-amber-200 p-5 space-y-3">
            <div>
              <h3 className="text-[16px] font-bold text-amber-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Tanggungan Carry-Over ({carryOver.length})</span>
              </h3>
              <p className="text-xs text-amber-800/80 mt-0.5">
                Tugas khusus yang melewati tenggat dan belum SELESAI — otomatis
                muncul tanpa duplikasi.
              </p>
            </div>
            <div className="space-y-3">
              {carryOver.map((t) => renderSpecialTaskCard(t, true))}
            </div>
          </section>
        )}

        {/* 4. SPECIAL ASSIGNMENTS FROM DIRECTOR */}
        <section className="v5-card p-5">
          <h3 className="text-[17px] font-bold tracking-[-0.01em] text-[#0D213A]">
            Tugas Khusus dari Direktur
          </h3>
          <p className="text-xs text-[#566D8B] mt-1">
            Jatuh tempo {formatDateMediumID(effectiveDate)}:{' '}
            <span className="font-mono-num font-bold text-[#0D213A]">
              {dueToday.length} tugas
            </span>
            {upcoming.length > 0 && (
              <>
                {' '}
                · Mendatang:{' '}
                <span className="font-mono-num font-bold text-[#0D213A]">
                  {upcoming.length} tugas
                </span>
              </>
            )}
          </p>

          {dueToday.length === 0 && upcoming.length === 0 ? (
            <div className="mt-3 p-4 text-center text-xs sm:text-[13px] text-[#566D8B] bg-[#F6FAFF] border-[1.5px] border-dashed border-[#BCD5F5] rounded-[12px]">
              Belum ada tugas khusus baru untuk hari ini (Tanpa Mandat Khusus).
            </div>
          ) : (
            <div className="mt-3.5 space-y-3">
              {dueToday.map((t) => renderSpecialTaskCard(t, false))}
              {upcoming.length > 0 && (
                <div className="pt-2 space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#566D8B]">
                    Jadwal Mendatang ({upcoming.length})
                  </div>
                  {upcoming.map((t) => renderSpecialTaskCard(t, false))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* RIGHT COLUMN: ROUTINE DAILY CHECKLIST */}
      <div className="flex flex-col min-w-0">
        <section className="v5-card p-5 sm:p-6 flex-1 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b-[1.5px] border-[#D8E5F3]">
            <div className="min-w-0">
              <h3 className="text-[17px] sm:text-lg font-bold tracking-[-0.01em] text-[#0D213A]">
                Tugas Rutin Harian · {user.position} (Unit {user.unit})
              </h3>
              <p className="text-xs text-[#566D8B] mt-1.5 max-w-[650px] leading-relaxed">
                {user.scopeSummary}
              </p>
            </div>

            <div
              className={`shrink-0 self-start px-3.5 py-2 rounded-[10px] border-[1.5px] font-mono-num text-xs font-bold whitespace-nowrap ${
                kpi.routineDone === kpi.routineTotal
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-[#E8F1FC] border-[#BCD5F5] text-[#0E4CAD]'
              }`}
            >
              {kpi.routineDone}/{kpi.routineTotal} selesai ·{' '}
              {formatPoints(kpi.routineEarnedPts)}/
              {formatPoints(kpi.routineMaxPts)} poin
            </div>
          </div>

          <div className="flex flex-col gap-3 mt-4 flex-1">
            {routineTemplates.map((tpl) => {
              const st = routineRec?.items?.[tpl.id];
              const checked = Boolean(st?.checked);
              const note = st?.note ?? '';
              const hasNote = note.trim().length > 0;
              const showInput = Boolean(openRoutineNotes[tpl.id]) || hasNote;

              return (
                <div
                  key={tpl.id}
                  className={`rounded-[14px] border-[1.5px] p-4 sm:px-5 transition-colors shadow-[0_2px_6px_rgba(13,33,58,0.02)] ${
                    checked
                      ? 'bg-[#EEF5FD]/70 border-[#BCD5F5]'
                      : 'bg-[#F7FAFF] border-[#D8E5F3] hover:border-[#BCD5F5]'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3.5">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      aria-label={`Tandai selesai: ${tpl.title}`}
                      onClick={() => onToggleRoutine(effectiveDate, tpl.id)}
                      className="p-1.5 -m-1.5 shrink-0 active:scale-95 transition-transform"
                    >
                      <span
                        className={`w-[26px] h-[26px] rounded-[8px] border-2 flex items-center justify-center transition-colors ${
                          checked
                            ? 'bg-[#1565D8] border-[#1565D8] text-white shadow-[0_2px_6px_rgba(21,101,216,0.28)]'
                            : 'bg-white border-[#BCD5F5] hover:border-[#1565D8] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3.2]" />
                      </span>
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                        <button
                          type="button"
                          onClick={() => onToggleRoutine(effectiveDate, tpl.id)}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="font-mono-num text-[11px] font-bold tracking-[0.04em] text-[#1565D8]">
                            {tpl.id}
                          </div>
                          <div
                            className={`text-sm sm:text-[15px] font-semibold mt-0.5 leading-snug ${
                              checked
                                ? 'text-[#8FA6C4] line-through decoration-[#BCD5F5]'
                                : 'text-[#0D213A]'
                            }`}
                          >
                            {tpl.title}
                          </div>
                        </button>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span
                            className={`font-mono-num text-xs font-bold px-3 py-1.5 rounded-[8px] border whitespace-nowrap ${
                              checked
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-[#E8F1FC] border-[#BCD5F5] text-[#0E4CAD]'
                            }`}
                          >
                            {tpl.points} poin
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              setOpenRoutineNotes((prev) => ({
                                ...prev,
                                [tpl.id]: !prev[tpl.id],
                              }))
                            }
                            className={`h-[38px] px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-[10px] border-[1.5px] transition-colors whitespace-nowrap shrink-0 ${
                              hasNote
                                ? 'border-[#BCD5F5] bg-[#E8F1FC] text-[#1565D8]'
                                : 'border-[#D8E5F3] bg-white text-[#566D8B] hover:border-[#BCD5F5] hover:text-[#0D213A]'
                            }`}
                          >
                            <FileText className="w-3.5 h-3.5 shrink-0" />
                            <span>{hasNote ? 'Ada Catatan' : 'Catatan'}</span>
                          </button>
                        </div>
                      </div>

                      {showInput && (
                        <div className="mt-3">
                          <input
                            type="text"
                            value={note}
                            onChange={(e) =>
                              onUpdateRoutineNote(
                                effectiveDate,
                                tpl.id,
                                e.target.value,
                              )
                            }
                            placeholder="Catatan singkat progres, temuan, atau kendala..."
                            className={`w-full h-10 px-3.5 text-xs sm:text-sm rounded-[10px] border-[1.5px] transition-colors focus:outline-none focus:ring-2 focus:ring-[#1565D8]/15 bg-white text-[#0D213A] placeholder:text-[#94A8C1] ${
                              hasNote
                                ? 'border-[#1565D8]/50 focus:border-[#1565D8]'
                                : 'border-[#BCD5F5] focus:border-[#1565D8]'
                            }`}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
