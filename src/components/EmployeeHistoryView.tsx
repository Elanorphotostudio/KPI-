import React, { useMemo, useState } from 'react';
import { Calendar, Lock, ShieldCheck } from 'lucide-react';
import { formatLocalDateKey, formatPoints } from '../data/kpiTemplate';
import { AppData, UserAccount } from '../types';
import {
  computeEmployeeDailyKpi,
  computeMonthlyAttendanceStats,
  formatDateMediumID,
  formatDateShortID,
  formatMonthLongID,
  getCurrentMonthKey,
  getKpiCategory,
  getTodayKey,
} from '../utils/storage';

interface EmployeeHistoryViewProps {
  user: UserAccount;
  data: AppData;
}

export const EmployeeHistoryView: React.FC<EmployeeHistoryViewProps> = ({
  user,
  data,
}) => {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const today = getTodayKey();

  const monthStats = useMemo(
    () => computeMonthlyAttendanceStats(user.id, selectedMonth, data),
    [user.id, selectedMonth, data],
  );

  // Build working dates (Mon-Sat) in selectedMonth up to today so missed past days show clearly as locked
  const rows = useMemo(() => {
    const dateSet = new Set<string>();
    const [y, m] = selectedMonth.split('-').map(Number);
    if (y && m) {
      const daysInMonth = new Date(y, m, 0).getDate();
      for (let d = 1; d <= daysInMonth; d++) {
        const dt = new Date(y, m - 1, d);
        const dk = formatLocalDateKey(dt);
        if (dk > today) break;
        if (dt.getDay() !== 0) {
          dateSet.add(dk);
        }
      }
    }

    for (const rec of Object.values(data.attendance)) {
      if (rec.userId === user.id && rec.date.startsWith(selectedMonth)) {
        dateSet.add(rec.date);
      }
    }
    for (const rec of Object.values(data.routines)) {
      if (rec.userId === user.id && rec.date.startsWith(selectedMonth)) {
        dateSet.add(rec.date);
      }
    }

    const sortedDates = Array.from(dateSet).sort((a, b) => (a < b ? 1 : -1));
    return sortedDates.map((dateKey) => {
      const att = data.attendance[`${user.id}::${dateKey}`];
      const kpi = computeEmployeeDailyKpi(user, dateKey, data);
      return { dateKey, att, kpi, isLocked: dateKey < today };
    });
  }, [user, data, selectedMonth, today]);

  const avgKpi =
    rows.length === 0
      ? 0
      : Math.round(
          (rows.reduce((s, r) => s + r.kpi.totalScore, 0) / rows.length) * 10,
        ) / 10;

  const chartPoints = useMemo(() => [...rows].reverse().slice(-12), [rows]);

  const svgW = 700;
  const svgH = 200;
  const padL = 36;
  const padR = 24;
  const padT = 18;
  const padB = 32;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const yFor = (v: number) =>
    padT + plotH - (Math.max(0, Math.min(100, v)) / 100) * plotH;
  const xFor = (i: number, n: number) =>
    n <= 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW;

  const polylinePts = chartPoints
    .map((p, i) => `${xFor(i, chartPoints.length)},${yFor(p.kpi.totalScore)}`)
    .join(' ');

  return (
    <div className="space-y-4">
      {/* Month Filter Bar */}
      <section className="v5-hero-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0D213A] tracking-tight">
            Riwayat KPI &amp; Absensi · {formatMonthLongID(selectedMonth)}
          </h2>
          <p className="text-xs text-[#566D8B] mt-1">
            Absensi hari yang sudah lewat terkunci. Silakan konfirmasi ke
            Direktur untuk koreksi.
          </p>
        </div>
        <label className="h-10 inline-flex items-center gap-2 px-3.5 rounded-[10px] border-[1.5px] border-[#BCD5F5] bg-white self-start sm:self-center cursor-pointer hover:border-[#1565D8] transition-colors">
          <Calendar className="w-4 h-4 text-[#1565D8]" />
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => {
              if (e.target.value) setSelectedMonth(e.target.value);
            }}
            aria-label="Pilih bulan riwayat"
            className="bg-transparent text-sm font-semibold text-[#0D213A] font-mono-num focus:outline-none cursor-pointer"
          />
        </label>
      </section>

      {/* 4 Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="v5-card p-4 sm:p-5">
          <div className="text-xs font-semibold text-[#566D8B]">
            Rata-rata KPI Bulan Ini
          </div>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-bold text-[#1565D8] font-mono-num">
              {formatPoints(avgKpi)}
            </span>
            <span className="text-xs text-[#8FA6C4] font-mono-num">/100</span>
          </div>
          <div className="mt-1 text-xs text-[#566D8B] font-mono-num">
            {rows.length} hari kerja
          </div>
        </div>

        <div className="v5-card p-4 sm:p-5">
          <div className="text-xs font-semibold text-[#566D8B]">
            Hadir Tepat Waktu
          </div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-bold text-emerald-700 font-mono-num">
            {monthStats.hadirTepat}
          </div>
          <div className="mt-1 text-xs text-[#566D8B]">hari</div>
        </div>

        <div className="v5-card p-4 sm:p-5">
          <div className="text-xs font-semibold text-[#566D8B]">Terlambat</div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-bold text-amber-700 font-mono-num">
            {monthStats.hadirTerlambat}
          </div>
          <div className="mt-1 text-xs text-[#566D8B]">hari</div>
        </div>

        <div className="v5-card p-4 sm:p-5">
          <div className="text-xs font-semibold text-[#566D8B]">
            Izin / Sakit
          </div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#0D213A] font-mono-num">
            {monthStats.izin + monthStats.sakit}
          </div>
          <div className="mt-1 text-xs text-[#566D8B] font-mono-num">
            {monthStats.izin} izin · {monthStats.sakit} sakit
          </div>
        </div>
      </section>

      {/* Crisp Light Trend Chart */}
      <section className="v5-card p-5 sm:p-6">
        <h3 className="text-base font-bold text-[#0D213A]">
          Tren Skor KPI Harian
        </h3>
        <p className="text-xs text-[#566D8B] mt-0.5">
          Garis putus-putus menandai batas Optimal (90) dan Cukup (75).
        </p>

        {chartPoints.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#566D8B]">
            Belum ada catatan skor pada bulan ini.
          </div>
        ) : (
          <div className="mt-4 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[440px] h-auto"
              role="img"
              aria-label="Grafik tren KPI pribadi"
            >
              {[0, 50, 75, 90, 100].map((v) => {
                const y = yFor(v);
                const is90 = v === 90;
                const is75 = v === 75;
                return (
                  <g key={v}>
                    <line
                      x1={padL}
                      x2={svgW - padR}
                      y1={y}
                      y2={y}
                      stroke={is90 ? '#10B981' : is75 ? '#F59E0B' : '#D8E5F3'}
                      strokeOpacity={is90 || is75 ? 0.65 : 1}
                      strokeWidth={is90 || is75 ? 1.1 : 1}
                      strokeDasharray={is90 || is75 ? '4 4' : undefined}
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill={is90 ? '#059669' : is75 ? '#D97706' : '#566D8B'}
                      className="font-mono-num"
                    >
                      {v}
                    </text>
                  </g>
                );
              })}

              {chartPoints.length >= 2 && (
                <polyline
                  fill="none"
                  stroke="#1565D8"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePts}
                />
              )}

              {chartPoints.map((pt, i) => {
                const cx = xFor(i, chartPoints.length);
                const cy = yFor(pt.kpi.totalScore);
                const cat = getKpiCategory(pt.kpi.totalScore);
                return (
                  <g key={pt.dateKey}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={4.5}
                      fill={cat.hex}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      x={cx}
                      y={cy - 10}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="#0D213A"
                      className="font-mono-num"
                    >
                      {formatPoints(pt.kpi.totalScore)}
                    </text>
                    <text
                      x={cx}
                      y={svgH - 8}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#566D8B"
                    >
                      {formatDateShortID(pt.dateKey)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </section>

      {/* Locked Daily Attendance & KPI History Log */}
      <section className="v5-card overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-[#F7FAFF] border-b border-[#D8E5F3]">
          <h3 className="text-base font-bold text-[#0D213A]">
            Riwayat Absensi &amp; KPI Harian
          </h3>
          <p className="text-xs text-[#566D8B] mt-0.5">
            Seluruh tanggal yang sudah terlewat otomatis berstatus{' '}
            <strong className="text-[#0D213A]">Terkunci</strong>.
          </p>
        </div>

        {rows.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#566D8B]">
            Belum ada data pada bulan ini.
          </div>
        ) : (
          <div className="divide-y divide-[#E9F1FA]">
            {rows.map(({ dateKey, att, kpi, isLocked }) => {
              const cat = getKpiCategory(kpi.totalScore);
              const missedPast = isLocked && !att;

              return (
                <div
                  key={dateKey}
                  className={`px-5 sm:px-6 py-4 space-y-2 ${
                    missedPast ? 'bg-amber-50/40' : 'bg-white'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-sm font-bold text-[#0D213A]">
                          {formatDateMediumID(dateKey)}
                        </span>

                        {isLocked && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] border border-[#D8E5F3] bg-[#F7FAFF] text-[11px] font-semibold text-[#566D8B]">
                            <Lock className="w-3 h-3" />
                            Terkunci
                          </span>
                        )}

                        {att?.correctionNote && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] border border-[#BCD5F5] bg-[#E8F1FC] text-[11px] font-semibold text-[#1565D8]">
                            <ShieldCheck className="w-3 h-3" />
                            Dikoreksi Direktur
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                        {att ? (
                          att.type === 'Hadir' ? (
                            <span
                              className={`font-semibold font-mono-num ${
                                att.isLate
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {att.checkInTime ?? '--:--'}–
                              {att.checkOutTime ?? '..:..'} (
                              {att.isLate ? 'Terlambat' : 'Tepat Waktu'})
                            </span>
                          ) : (
                            <span className="font-semibold text-[#0D213A]">
                              {att.type}
                            </span>
                          )
                        ) : (
                          <span className="font-semibold text-rose-600">
                            Belum / Tidak Absen
                          </span>
                        )}

                        <span className="text-[#BCD5F5]">·</span>
                        <span className="text-[#566D8B] font-mono-num">
                          Rutin {kpi.routineDone}/{kpi.routineTotal}
                        </span>
                        <span className="text-[#BCD5F5]">·</span>
                        <span className="text-[#566D8B] font-mono-num">
                          Khusus {kpi.specialDone}/{kpi.specialTotal}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-base font-bold text-[#1565D8] font-mono-num">
                        {formatPoints(kpi.totalScore)}/100
                      </span>
                      <span className={`text-xs font-semibold ${cat.textClass}`}>
                        {cat.label}
                      </span>
                    </div>
                  </div>

                  {missedPast && (
                    <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-[10px] px-3 py-2 flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 shrink-0 text-amber-700" />
                      <span>
                        Absensi hari yang sudah lewat terkunci. Silakan
                        konfirmasi ke Direktur untuk koreksi.
                      </span>
                    </div>
                  )}

                  {att?.correctionNote && (
                    <div className="text-xs text-[#566D8B] bg-[#F7FAFF] border border-[#D8E5F3] rounded-[10px] px-3 py-2">
                      <span className="font-semibold text-[#0D213A]">
                        Catatan Koreksi Direktur:
                      </span>{' '}
                      {att.correctionNote}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
