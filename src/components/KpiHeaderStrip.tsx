import React from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  Unlock,
} from 'lucide-react';
import {
  DAILY_PILLARS,
  MIN_NOTES_BY_PERIOD,
  formatPoints,
  getSaturdayKeyForDate,
  shiftDateKey,
  shiftMonthKey,
} from '../data/kpiTemplate';
import {
  HolidayEntry,
  PeriodMode,
  PeriodRecord,
  PillarId,
} from '../types';
import {
  PeriodSummary,
  formatDateLongID,
  formatDateMediumID,
  formatDateShortID,
  formatMonthLongID,
  formatWeekRangeID,
  getCurrentMonthKey,
  getCurrentSaturdayKey,
  getEffectiveMonthlyDate,
  getKpiCategory,
  getTodayKey,
  isSundayDate,
} from '../utils/storage';

interface KpiHeaderStripProps {
  periodMode: PeriodMode;
  onChangePeriodMode: (mode: PeriodMode) => void;
  activeKey: string;
  onChangeKey: (key: string) => void;
  record?: PeriodRecord;
  summary: PeriodSummary;
  holidays: HolidayEntry[];
  activePillarFilter: 'all' | PillarId;
  onSelectPillar: (pillar: PillarId) => void;
  onSaveSnapshot: () => void;
  onUnlockSnapshot: () => void;
}

export const KpiHeaderStrip: React.FC<KpiHeaderStripProps> = ({
  periodMode,
  onChangePeriodMode,
  activeKey,
  onChangeKey,
  record,
  summary,
  holidays,
  activePillarFilter,
  onSelectPillar,
  onSaveSnapshot,
  onUnlockSnapshot,
}) => {
  const category = getKpiCategory(summary.totalScore);
  const isLocked = Boolean(record?.snapshotAt);
  const scorePct =
    summary.maxScore > 0
      ? Math.min(100, Math.round((summary.totalScore / summary.maxScore) * 100))
      : 0;

  const minNotesReq = MIN_NOTES_BY_PERIOD[periodMode];
  const isDailySunday = periodMode === 'daily' && isSundayDate(activeKey);
  const monthlyEffective =
    periodMode === 'monthly'
      ? getEffectiveMonthlyDate(activeKey, holidays)
      : null;

  const isCurrentPeriod =
    periodMode === 'daily'
      ? activeKey === getTodayKey()
      : periodMode === 'weekly'
        ? activeKey === getCurrentSaturdayKey()
        : activeKey === getCurrentMonthKey();

  const handleStep = (delta: number) => {
    if (periodMode === 'daily') {
      onChangeKey(shiftDateKey(activeKey, delta));
    } else if (periodMode === 'weekly') {
      onChangeKey(shiftDateKey(activeKey, delta * 7));
    } else {
      onChangeKey(shiftMonthKey(activeKey, delta));
    }
  };

  const handleJumpCurrent = () => {
    if (periodMode === 'daily') onChangeKey(getTodayKey());
    else if (periodMode === 'weekly') onChangeKey(getCurrentSaturdayKey());
    else onChangeKey(getCurrentMonthKey());
  };

  const periodHeading =
    periodMode === 'daily'
      ? formatDateLongID(activeKey)
      : periodMode === 'weekly'
        ? `Sabtu, ${formatDateMediumID(activeKey)}`
        : formatMonthLongID(activeKey);

  return (
    <aside
      aria-label="Ringkasan KPI Periode Aktif"
      className="v5-hero-card p-5 sm:p-6 flex flex-col gap-4 lg:sticky lg:top-24"
    >
      {/* 3-Mode Period Switcher */}
      <div
        role="tablist"
        aria-label="Mode Periode KPI"
        className="flex bg-[#E9F1FB] rounded-[12px] p-1 border border-[#BCD5F5] gap-1"
      >
        {(
          [
            { id: 'daily', label: 'Harian' },
            { id: 'weekly', label: 'Mingguan' },
            { id: 'monthly', label: 'Bulanan' },
          ] as const
        ).map((mode) => {
          const active = periodMode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangePeriodMode(mode.id)}
              className={`flex-1 h-9 text-xs rounded-[9px] transition-all whitespace-nowrap ${
                active
                  ? 'bg-white text-[#1565D8] font-bold shadow-[0_3px_8px_rgba(21,101,216,0.15)]'
                  : 'text-[#566D8B] font-semibold hover:text-[#0D213A]'
              }`}
            >
              {mode.label}
            </button>
          );
        })}
      </div>

      {/* Period Date Stepper */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-2.5 py-1.5 bg-white border-[1.5px] border-[#D8E5F3] rounded-[12px]">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label="Periode sebelumnya"
            className="h-8 w-8 inline-flex items-center justify-center rounded-[8px] text-[#566D8B] hover:text-[#1565D8] hover:bg-[#E8F1FC] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {periodMode === 'monthly' ? (
            <input
              type="month"
              value={activeKey}
              onChange={(e) => {
                if (e.target.value) onChangeKey(e.target.value);
              }}
              aria-label="Pilih bulan"
              className="bg-transparent border-none font-mono-num text-sm font-bold text-[#0D213A] focus:outline-none cursor-pointer text-center"
            />
          ) : (
            <input
              type="date"
              value={activeKey}
              onChange={(e) => {
                if (!e.target.value) return;
                if (periodMode === 'weekly') {
                  onChangeKey(getSaturdayKeyForDate(e.target.value));
                } else {
                  onChangeKey(e.target.value);
                }
              }}
              aria-label={
                periodMode === 'weekly'
                  ? 'Pilih pekan (otomatis ke Sabtu)'
                  : 'Pilih tanggal'
              }
              className="bg-transparent border-none font-mono-num text-sm font-bold text-[#0D213A] focus:outline-none cursor-pointer text-center"
            />
          )}

          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="Periode berikutnya"
            className="h-8 w-8 inline-flex items-center justify-center rounded-[8px] text-[#566D8B] hover:text-[#1565D8] hover:bg-[#E8F1FC] transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {!isCurrentPeriod && (
          <button
            type="button"
            onClick={handleJumpCurrent}
            className="w-full h-9 text-xs font-bold text-[#1565D8] bg-[#E8F1FC] border border-[#BCD5F5] hover:bg-[#DCE9FA] rounded-[10px] transition-colors"
          >
            Kembali ke{' '}
            {periodMode === 'daily'
              ? 'Hari Ini'
              : periodMode === 'weekly'
                ? 'Pekan Ini'
                : 'Bulan Ini'}
          </button>
        )}
      </div>

      {/* Primary KPI Score Readout */}
      <div className="bg-white border-[1.5px] border-[#D8E5F3] rounded-[14px] p-4 shadow-[0_3px_8px_rgba(13,33,58,0.03)] text-center">
        <div className="text-xs font-semibold text-[#566D8B]">
          {periodHeading}
        </div>
        <div
          className="mt-2 font-mono-num text-5xl sm:text-[54px] leading-none font-bold tracking-[-0.03em]"
          style={{ color: '#1565D8' }}
        >
          {formatPoints(summary.totalScore)}
          <span className="text-lg text-[#8FA6C4] font-semibold">/100</span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span
            className={`inline-flex items-center text-[11px] font-bold px-3 py-1 rounded-[7px] border ${category.bgClass} ${category.textClass} ${category.borderClass}`}
          >
            {category.label}{' '}
            {summary.totalScore >= 90
              ? '(>= 90)'
              : summary.totalScore >= 75
                ? '(75–89)'
                : '(< 75)'}
          </span>
          {isDailySunday && (
            <span className="text-xs font-medium text-[#566D8B]">
              · Minggu (Libur)
            </span>
          )}
          {monthlyEffective?.shifted && (
            <span className="inline-flex items-center text-[11px] font-bold px-2.5 py-1 rounded-[7px] border border-amber-200 bg-amber-50 text-amber-800">
              Tergeser dari Tgl 25
            </span>
          )}
        </div>

        <div className="h-2 w-full bg-[#E2ECF7] mt-4 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{
              width: `${scorePct}%`,
              backgroundColor: category.hex,
            }}
          />
        </div>
      </div>

      {/* Schedule Context & Progress Metadata */}
      <div className="bg-[#F8FBFF] border border-[#E9F1FA] rounded-[12px] p-3.5 text-xs leading-relaxed text-[#566D8B] space-y-2">
        {periodMode === 'weekly' && (
          <p>
            <strong className="text-[#0D213A]">Pekan Aktif:</strong>{' '}
            {formatWeekRangeID(activeKey)} (Sabtu · Minggu libur)
          </p>
        )}

        {monthlyEffective && (
          <div className="space-y-1">
            <p className="flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5 text-[#1565D8] shrink-0" />
              <span>
                <strong className="text-[#0D213A]">
                  {monthlyEffective.shifted
                    ? 'Tergeser dari Tgl 25:'
                    : 'Jadwal Efektif:'}
                </strong>{' '}
                {monthlyEffective.shifted
                  ? `Tgl 25 → ${formatDateMediumID(monthlyEffective.effectiveDate)}`
                  : formatDateMediumID(monthlyEffective.effectiveDate)}
              </span>
            </p>
            {monthlyEffective.shifted && (
              <p className="text-amber-700 font-semibold">
                Alasan: {monthlyEffective.reasons.join(', ')}
              </p>
            )}
          </div>
        )}

        <p className="font-mono-num text-[#0D213A] font-semibold pt-1.5 border-t border-[#E9F1FA]">
          {summary.completedCount}/{summary.totalItems} item terhitung ·{' '}
          {summary.notesCount} catatan
        </p>

        {summary.blockedByNoteCount > 0 && (
          <p className="flex items-start gap-1.5 text-amber-700 font-semibold">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              {summary.blockedByNoteCount} item menunggu catatan &gt;={' '}
              {minNotesReq} kar
            </span>
          </p>
        )}

        {isLocked && (
          <p className="flex items-center gap-1.5 text-emerald-700 font-mono-num font-bold">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>
              Snapshot tersimpan (
              {formatPoints(record?.snapshotScore ?? summary.totalScore)}/100)
            </span>
          </p>
        )}

        {periodMode === 'monthly' && monthlyEffective && (
          <p className="text-[11px] text-[#566D8B] pt-1 border-t border-[#E9F1FA]">
            Jadwal standar tutup buku: Tgl 25 setiap bulan (otomatis geser jika
            Minggu/libur). Basis {formatDateShortID(monthlyEffective.baseDate)}{' '}
            → Efektif {formatDateShortID(monthlyEffective.effectiveDate)}.
          </p>
        )}
      </div>

      {/* Daily Mode Only: Interactive 4-Pillar Mini Ledger */}
      {periodMode === 'daily' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#566D8B]">
            <span>Ringkasan 4 Pilar</span>
            {activePillarFilter !== 'all' && (
              <button
                type="button"
                onClick={() => onSelectPillar(activePillarFilter)}
                className="text-[#1565D8] hover:underline"
              >
                Reset Filter
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            {DAILY_PILLARS.map((pillar) => {
              const stat = summary.pillars[pillar.id];
              const pct =
                stat.maxScore > 0
                  ? Math.round((stat.score / stat.maxScore) * 100)
                  : 0;
              const isSelected = activePillarFilter === pillar.id;
              const isDone = stat.completedCount === stat.totalItems;

              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => onSelectPillar(pillar.id)}
                  className={`text-left p-3 rounded-[12px] border-[1.5px] transition-all ${
                    isSelected
                      ? 'border-[#1565D8] bg-[#E8F1FC]/70 shadow-[0_3px_8px_rgba(21,101,216,0.1)]'
                      : 'border-[#D8E5F3] bg-white hover:border-[#BCD5F5]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0D213A] truncate">
                      Pilar {pillar.number} · {pillar.shortTitle}
                    </span>
                    <span
                      className={`text-xs font-bold font-mono-num shrink-0 ${
                        isDone ? 'text-emerald-700' : 'text-[#1565D8]'
                      }`}
                    >
                      {formatPoints(stat.score)}/{formatPoints(stat.maxScore)}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full bg-[#E2ECF7] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isDone ? '#059669' : '#1565D8',
                      }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] font-mono-num text-[#566D8B]">
                    <span>
                      {stat.completedCount}/{stat.totalItems} item
                      {pillar.requiresMinNotes
                        ? ` · Min ${MIN_NOTES_BY_PERIOD.daily} kar`
                        : ''}
                    </span>
                    <span>{pct}%</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Primary Save Snapshot Action */}
      <div className="mt-auto pt-1 flex items-center gap-2">
        <button
          type="button"
          onClick={onSaveSnapshot}
          className="v5-btn-primary flex-1 h-11 px-4 text-xs sm:text-sm font-bold rounded-[12px] inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          {isLocked ? (
            <>
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Perbarui Snapshot</span>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4 shrink-0" />
              <span>Simpan Snapshot</span>
            </>
          )}
        </button>

        {isLocked && (
          <button
            type="button"
            onClick={onUnlockSnapshot}
            title="Buka kunci snapshot"
            className="h-11 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#566D8B] bg-white border-[1.5px] border-[#D8E5F3] hover:border-[#BCD5F5] hover:text-[#0D213A] rounded-[12px] transition-colors whitespace-nowrap shrink-0"
          >
            <Unlock className="w-3.5 h-3.5" />
            <span>Buka</span>
          </button>
        )}
      </div>
    </aside>
  );
};
