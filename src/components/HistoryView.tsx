import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Lock } from 'lucide-react';
import { formatPoints, getItemsForPeriod } from '../data/kpiTemplate';
import { AppData, PeriodMode } from '../types';
import {
  computePeriodSummary,
  formatDateMediumID,
  formatDateShortID,
  formatMonthLongID,
  formatMonthShortID,
  getKpiCategory,
} from '../utils/storage';

interface HistoryViewProps {
  data: AppData;
  initialPeriod: PeriodMode;
  onJumpToPeriod: (period: PeriodMode, key: string) => void;
}

interface HistoryEntry {
  period: PeriodMode;
  key: string;
  label: string;
  shortLabel: string;
  score: number;
  locked: boolean;
  notes: Array<{ itemId: string; title: string; note: string }>;
}

function buildPeriodRows(data: AppData, period: PeriodMode): HistoryEntry[] {
  const map = data.records[period];
  const templates = getItemsForPeriod(period);
  const keys = Object.keys(map).sort((a, b) => (a < b ? 1 : -1));

  return keys.map((key) => {
    const rec = map[key];
    const sum = computePeriodSummary(period, rec);
    const score =
      rec.snapshotAt && typeof rec.snapshotScore === 'number'
        ? rec.snapshotScore
        : sum.totalScore;

    const notes = templates
      .map((tpl) => {
        const note = rec.items?.[tpl.id]?.note?.trim() ?? '';
        if (!note) return null;
        return { itemId: tpl.id, title: tpl.title, note };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const label =
      period === 'daily'
        ? formatDateMediumID(key)
        : period === 'weekly'
          ? `Sabtu, ${formatDateMediumID(key)}`
          : formatMonthLongID(key);

    const shortLabel =
      period === 'daily'
        ? formatDateShortID(key)
        : period === 'weekly'
          ? formatDateShortID(key)
          : formatMonthShortID(key);

    return {
      period,
      key,
      label,
      shortLabel,
      score,
      locked: Boolean(rec.snapshotAt),
      notes,
    };
  });
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  data,
  initialPeriod,
  onJumpToPeriod,
}) => {
  const [chartPeriod, setChartPeriod] = useState<PeriodMode>(initialPeriod);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [onlyNotes, setOnlyNotes] = useState(false);

  const dailyRows = useMemo(() => buildPeriodRows(data, 'daily'), [data]);
  const weeklyRows = useMemo(() => buildPeriodRows(data, 'weekly'), [data]);
  const monthlyRows = useMemo(() => buildPeriodRows(data, 'monthly'), [data]);

  const avg = (rows: HistoryEntry[]) =>
    rows.length === 0
      ? 0
      : Math.round(
          (rows.reduce((s, r) => s + r.score, 0) / rows.length) * 10,
        ) / 10;

  const dailyAvg = avg(dailyRows);
  const weeklyAvg = avg(weeklyRows);
  const monthlyAvg = avg(monthlyRows);
  const optimalDailyDays = dailyRows.filter((r) => r.score >= 90).length;

  const activeRows =
    chartPeriod === 'daily'
      ? dailyRows
      : chartPeriod === 'weekly'
        ? weeklyRows
        : monthlyRows;

  const chartPoints = useMemo(
    () => [...activeRows].reverse().slice(-12),
    [activeRows],
  );

  const activePoint =
    chartPoints.find((p) => p.key === selectedKey) ??
    chartPoints[chartPoints.length - 1] ??
    null;

  const displayedRows = onlyNotes
    ? activeRows.filter((r) => r.notes.length > 0)
    : activeRows;

  const svgW = 720;
  const svgH = 210;
  const padL = 38;
  const padR = 24;
  const padT = 18;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const yFor = (val: number) =>
    padT + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH;

  const xFor = (i: number, total: number) => {
    if (total <= 1) return padL + plotW / 2;
    return padL + (i / (total - 1)) * plotW;
  };

  const linePoints = chartPoints
    .map((p, i) => `${xFor(i, chartPoints.length)},${yFor(p.score)}`)
    .join(' ');

  return (
    <div className="space-y-4">
      {/* 4 Summary Metric Cards */}
      <section
        aria-label="Ringkasan Rata-rata Skor"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        <div className="v5-card p-4 sm:p-5">
          <div className="text-xs font-semibold text-[#566D8B]">
            Rata-rata Harian
          </div>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-bold text-[#1565D8] font-mono-num">
              {dailyAvg}
            </span>
            <span className="text-xs text-[#8FA6C4] font-mono-num">/100</span>
          </div>
          <div className="mt-1 text-xs text-[#566D8B] font-mono-num">
            {dailyRows.length} hari tercatat
          </div>
        </div>

        <div className="v5-card p-4 sm:p-5">
          <div className="text-xs font-semibold text-[#566D8B]">
            Rata-rata Mingguan
          </div>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-bold text-[#0D213A] font-mono-num">
              {weeklyAvg}
            </span>
            <span className="text-xs text-[#8FA6C4] font-mono-num">/100</span>
          </div>
          <div className="mt-1 text-xs text-[#566D8B] font-mono-num">
            {weeklyRows.length} pekan tercatat
          </div>
        </div>

        <div className="v5-card p-4 sm:p-5">
          <div className="text-xs font-semibold text-[#566D8B]">
            Rata-rata Bulanan
          </div>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-bold text-[#0D213A] font-mono-num">
              {monthlyAvg}
            </span>
            <span className="text-xs text-[#8FA6C4] font-mono-num">/100</span>
          </div>
          <div className="mt-1 text-xs text-[#566D8B] font-mono-num">
            {monthlyRows.length} bulan tercatat
          </div>
        </div>

        <div className="v5-card p-4 sm:p-5">
          <div className="text-xs font-semibold text-[#566D8B]">
            Hari Optimal (&gt;= 90)
          </div>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-bold text-emerald-700 font-mono-num">
              {optimalDailyDays}
            </span>
            <span className="text-xs text-[#8FA6C4] font-mono-num">
              / {dailyRows.length} hari
            </span>
          </div>
          <div className="mt-1 text-xs text-[#566D8B] font-mono-num">
            {dailyRows.length > 0
              ? `${Math.round((optimalDailyDays / dailyRows.length) * 100)}% optimal`
              : 'Belum ada data'}
          </div>
        </div>
      </section>

      {/* Crisp Light SVG Trend Chart */}
      <section className="v5-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#D8E5F3]">
          <div>
            <h2 className="text-base font-bold text-[#0D213A]">
              Grafik Tren Skor KPI Direktur
            </h2>
            <p className="text-xs text-[#566D8B] mt-0.5">
              Garis putus-putus menandai batas Optimal (90) dan Cukup (75).
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Pilih periode grafik"
            className="inline-flex items-center p-1 bg-[#E9F1FB] border border-[#BCD5F5] rounded-[12px] self-start sm:self-center gap-1"
          >
            {(
              [
                { id: 'daily', label: 'Harian' },
                { id: 'weekly', label: 'Mingguan' },
                { id: 'monthly', label: 'Bulanan' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={chartPeriod === t.id}
                onClick={() => {
                  setChartPeriod(t.id);
                  setSelectedKey(null);
                }}
                className={`h-8 px-3 text-xs rounded-[8px] transition-all whitespace-nowrap ${
                  chartPeriod === t.id
                    ? 'bg-white text-[#1565D8] font-bold shadow-[0_2px_6px_rgba(21,101,216,0.14)]'
                    : 'text-[#566D8B] font-semibold hover:text-[#0D213A]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {chartPoints.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#566D8B]">
            Belum ada data skor untuk periode ini.
          </div>
        ) : (
          <div className="mt-4">
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full min-w-[480px] h-auto"
                role="img"
                aria-label="Grafik tren skor KPI"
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
                        stroke={
                          is90 ? '#10B981' : is75 ? '#F59E0B' : '#D8E5F3'
                        }
                        strokeOpacity={is90 || is75 ? 0.65 : 1}
                        strokeWidth={is90 || is75 ? 1.15 : 1}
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
                    points={linePoints}
                  />
                )}

                {chartPoints.map((pt, i) => {
                  const cx = xFor(i, chartPoints.length);
                  const cy = yFor(pt.score);
                  const cat = getKpiCategory(pt.score);
                  const isActive = activePoint?.key === pt.key;
                  return (
                    <g
                      key={pt.key}
                      onClick={() => setSelectedKey(pt.key)}
                      className="cursor-pointer"
                    >
                      <circle cx={cx} cy={cy} r={16} fill="transparent" />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isActive ? 5.5 : 4.25}
                        fill={cat.hex}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <text
                        x={cx}
                        y={cy - 10}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight={isActive ? '700' : '600'}
                        fill="#0D213A"
                        className="font-mono-num"
                      >
                        {formatPoints(pt.score)}
                      </text>
                      <text
                        x={cx}
                        y={svgH - 10}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight={isActive ? '700' : '500'}
                        fill={isActive ? '#1565D8' : '#566D8B'}
                      >
                        {pt.shortLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {activePoint && (
              <div className="mt-4 pt-3.5 border-t border-[#E9F1FA] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="font-bold text-[#0D213A]">
                    {activePoint.label}
                  </span>
                  <span className="text-[#BCD5F5]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono-num font-bold text-[#1565D8]">
                    {formatPoints(activePoint.score)}/100
                  </span>
                  <span className="text-[#BCD5F5]" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={`font-bold ${getKpiCategory(activePoint.score).textClass}`}
                  >
                    {getKpiCategory(activePoint.score).label}
                  </span>
                  <span className="text-[#BCD5F5]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#566D8B] font-mono-num">
                    {activePoint.notes.length} catatan
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onJumpToPeriod(activePoint.period, activePoint.key)
                  }
                  className="font-bold text-[#1565D8] hover:underline inline-flex items-center gap-0.5"
                >
                  Buka Checklist
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Rekap Catatan & Snapshot per Periode */}
      <section className="v5-card overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-[#F7FAFF] border-b border-[#D8E5F3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0D213A]">
              Rekap Catatan (
              {chartPeriod === 'daily'
                ? 'Harian'
                : chartPeriod === 'weekly'
                  ? 'Mingguan'
                  : 'Bulanan'}
              )
            </h2>
            <p className="text-xs text-[#566D8B] mt-0.5">
              Riwayat skor &amp; catatan temuan yang tersimpan per periode.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOnlyNotes((v) => !v)}
            aria-pressed={onlyNotes}
            className={`h-9 px-3.5 text-xs font-bold rounded-[10px] border-[1.5px] transition-colors whitespace-nowrap self-start sm:self-center ${
              onlyNotes
                ? 'bg-[#1565D8] text-white border-[#1565D8]'
                : 'bg-white text-[#566D8B] border-[#D8E5F3] hover:border-[#BCD5F5] hover:text-[#0D213A]'
            }`}
          >
            Hanya yang Ada Catatan
          </button>
        </div>

        {displayedRows.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#566D8B]">
            Belum ada riwayat pada filter ini.
          </div>
        ) : (
          <div className="divide-y divide-[#E9F1FA]">
            {displayedRows.map((row) => {
              const cat = getKpiCategory(row.score);
              return (
                <div key={row.key} className="px-5 sm:px-6 py-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-sm font-bold text-[#0D213A]">
                        {row.label}
                      </span>
                      <span className="font-mono-num text-sm font-bold text-[#1565D8]">
                        {formatPoints(row.score)}/100
                      </span>
                      <span className={`text-xs font-bold ${cat.textClass}`}>
                        {cat.label}
                      </span>
                      {row.locked && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E4CAD]">
                          <Lock className="w-3 h-3" />
                          Snapshot
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onJumpToPeriod(row.period, row.key)}
                      className="text-xs font-bold text-[#1565D8] hover:underline"
                    >
                      Buka
                    </button>
                  </div>

                  {row.notes.length > 0 ? (
                    <ul className="space-y-1.5">
                      {row.notes.map((n) => (
                        <li
                          key={n.itemId}
                          className="text-xs sm:text-sm text-[#566D8B] leading-relaxed"
                        >
                          <span className="font-semibold text-[#0D213A]">
                            {n.title}:
                          </span>{' '}
                          {n.note}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#8FA6C4]">
                      Tidak ada catatan khusus pada periode ini.
                    </p>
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
