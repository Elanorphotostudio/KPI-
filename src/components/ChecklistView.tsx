import React, { useMemo, useState } from 'react';
import { AlertCircle, Check, FileText, Filter, Search, X } from 'lucide-react';
import {
  DAILY_ITEMS,
  DAILY_PILLARS,
  DAILY_SUBGROUPS,
  MIN_NOTES_BY_PERIOD,
  formatPoints,
  getItemsForPeriod,
} from '../data/kpiTemplate';
import {
  ChecklistItemTemplate,
  PeriodMode,
  PeriodRecord,
  PillarId,
} from '../types';
import { PeriodSummary, evaluateItemGate } from '../utils/storage';

interface ChecklistViewProps {
  periodMode: PeriodMode;
  record?: PeriodRecord;
  summary: PeriodSummary;
  pillarFilter: 'all' | PillarId;
  onChangePillarFilter: (filter: 'all' | PillarId) => void;
  onToggleItem: (itemId: string) => void;
  onUpdateNote: (itemId: string, note: string) => void;
}

export const ChecklistView: React.FC<ChecklistViewProps> = ({
  periodMode,
  record,
  summary,
  pillarFilter,
  onChangePillarFilter,
  onToggleItem,
  onUpdateNote,
}) => {
  const [unfinishedOnly, setUnfinishedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>({});

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const cadenceMinNotes = MIN_NOTES_BY_PERIOD[periodMode];

  const toggleNoteField = (itemId: string) => {
    setOpenNotes((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  // Non-daily (Weekly / Monthly) grouped sections
  const periodSections = useMemo(() => {
    if (periodMode === 'daily') return [];
    const items = getItemsForPeriod(periodMode).filter((item) => {
      const st = record?.items?.[item.id];
      const gate = evaluateItemGate(item, st);
      if (unfinishedOnly && gate.qualified) return false;
      if (normalizedSearch) {
        const hay =
          `${item.title} ${item.sectionTitle ?? ''} ${st?.note ?? ''}`.toLowerCase();
        if (!hay.includes(normalizedSearch)) return false;
      }
      return true;
    });

    const groups: Array<{
      title: string;
      requiresMinNotes: boolean;
      items: ChecklistItemTemplate[];
    }> = [];

    for (const item of items) {
      const title = item.sectionTitle ?? 'Checklist Periode';
      let group = groups.find((g) => g.title === title);
      if (!group) {
        group = {
          title,
          requiresMinNotes: Boolean(item.requiresMinNotes),
          items: [],
        };
        groups.push(group);
      }
      group.items.push(item);
    }

    return groups;
  }, [periodMode, record, unfinishedOnly, normalizedSearch]);

  const visibleDailyPillars = useMemo(() => {
    if (periodMode !== 'daily') return [];
    return DAILY_PILLARS.filter(
      (p) => pillarFilter === 'all' || p.id === pillarFilter,
    );
  }, [periodMode, pillarFilter]);

  const renderItemRow = (item: ChecklistItemTemplate) => {
    const st = record?.items?.[item.id];
    const gate = evaluateItemGate(item, st);
    const note = st?.note ?? '';
    const hasNote = gate.trimmedLength > 0;
    const isRequiredGate = gate.requiresMinNotes;
    const showInput = isRequiredGate || Boolean(openNotes[item.id]) || hasNote;
    const remainingChars = Math.max(0, gate.minNotes - gate.trimmedLength);

    return (
      <div
        key={item.id}
        className={`px-4 sm:px-5 py-4 transition-colors ${
          gate.qualified
            ? 'bg-[#EEF5FD]/55'
            : gate.blockedByNote
              ? 'bg-amber-50/50'
              : 'bg-white hover:bg-[#F7FAFF]'
        }`}
      >
        <div className="flex items-start gap-3">
          {/* Tactile Checkbox (>= 44px touch target) */}
          <button
            type="button"
            role="checkbox"
            aria-checked={gate.checked}
            aria-label={`Tandai selesai: ${item.title}`}
            onClick={() => onToggleItem(item.id)}
            className="-ml-2 -mt-1.5 p-2 rounded-[10px] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1565D8] active:scale-95 transition-transform"
          >
            <span
              className={`w-[24px] h-[24px] rounded-[7px] border-2 flex items-center justify-center transition-colors ${
                gate.qualified
                  ? 'bg-[#1565D8] border-[#1565D8] text-white shadow-[0_2px_6px_rgba(21,101,216,0.28)]'
                  : gate.blockedByNote
                    ? 'bg-amber-500 border-amber-500 text-white'
                    : 'bg-white border-[#BCD5F5] hover:border-[#1565D8] text-transparent'
              }`}
            >
              <Check className="w-3.5 h-3.5 stroke-[3.2]" />
            </span>
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => onToggleItem(item.id)}
                className="text-left flex-1 min-w-0"
              >
                <span
                  className={`text-sm sm:text-[15px] font-semibold leading-snug block ${
                    gate.qualified
                      ? 'text-[#8FA6C4] line-through decoration-[#BCD5F5]'
                      : 'text-[#0D213A]'
                  }`}
                >
                  {item.title}
                </span>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`text-xs font-bold font-mono-num px-2.5 py-1 rounded-[7px] border whitespace-nowrap ${
                    gate.qualified
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : gate.blockedByNote
                        ? 'bg-amber-50 border-amber-200 text-amber-700'
                        : 'bg-[#E8F1FC] border-[#BCD5F5] text-[#0E4CAD]'
                  }`}
                >
                  {gate.blockedByNote
                    ? `0/${formatPoints(item.points)} poin`
                    : `${formatPoints(item.points)} poin`}
                </span>

                {!isRequiredGate && (
                  <button
                    type="button"
                    onClick={() => toggleNoteField(item.id)}
                    aria-label={`Catatan untuk ${item.title}`}
                    className={`h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-[8px] border-[1.5px] transition-colors whitespace-nowrap ${
                      hasNote
                        ? 'border-[#BCD5F5] bg-[#E8F1FC] text-[#1565D8]'
                        : 'border-[#D8E5F3] bg-white text-[#566D8B] hover:text-[#0D213A] hover:border-[#BCD5F5]'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">
                      {hasNote ? 'Ada Catatan' : 'Catatan'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Note input / essay textarea + real-time character counter */}
            {showInput && (
              <div className="mt-2.5 space-y-1.5">
                {isRequiredGate ? (
                  <textarea
                    rows={
                      periodMode === 'monthly'
                        ? 5
                        : periodMode === 'weekly'
                          ? 4
                          : 3
                    }
                    value={note}
                    onChange={(e) => onUpdateNote(item.id, e.target.value)}
                    placeholder={
                      periodMode === 'daily'
                        ? `Wajib diisi minimal ${gate.minNotes} karakter untuk menghitung poin (ringkasan temuan, keputusan, atau PIC besok)...`
                        : periodMode === 'weekly'
                          ? `Wajib diisi minimal ${gate.minNotes} karakter untuk menghitung poin (akar masalah mingguan / prioritas & PIC pekan depan)...`
                          : `Wajib diisi minimal ${gate.minNotes} karakter untuk menghitung poin (evaluasi root cause direktur / target strategis & cash-requirement bulan depan)...`
                    }
                    aria-label={`Catatan wajib untuk ${item.title}`}
                    className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-[10px] border-[1.5px] transition-colors focus:outline-none focus:ring-[3px] focus:ring-[#1565D8]/15 resize-y leading-relaxed bg-white text-[#0D213A] placeholder:text-[#94A8C1] ${
                      gate.blockedByNote
                        ? 'border-amber-400 focus:border-amber-500'
                        : gate.meetsNoteGate && hasNote
                          ? 'border-emerald-300 focus:border-[#1565D8]'
                          : 'border-[#BCD5F5] focus:border-[#1565D8]'
                    }`}
                  />
                ) : (
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => onUpdateNote(item.id, e.target.value)}
                    placeholder="Catatan singkat (temuan, selisih, PIC, atau tindak lanjut)..."
                    aria-label={`Isi catatan untuk ${item.title}`}
                    className={`w-full h-10 px-3.5 text-xs sm:text-sm rounded-[10px] border-[1.5px] transition-colors focus:outline-none focus:ring-[3px] focus:ring-[#1565D8]/15 bg-white text-[#0D213A] placeholder:text-[#94A8C1] ${
                      hasNote
                        ? 'border-[#1565D8]/50 focus:border-[#1565D8]'
                        : 'border-[#BCD5F5] focus:border-[#1565D8]'
                    }`}
                  />
                )}

                {isRequiredGate && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      {gate.blockedByNote ? (
                        <span className="inline-flex items-center gap-1.5 text-amber-700 font-semibold">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Poin belum dihitung — lengkapi catatan minimal{' '}
                            {gate.minNotes} karakter (kurang {remainingChars}{' '}
                            kar).
                          </span>
                        </span>
                      ) : gate.qualified ? (
                        <span className="text-emerald-700 font-semibold">
                          Syarat catatan terpenuhi · poin terhitung ke KPI
                        </span>
                      ) : (
                        <span className="text-[#566D8B]">
                          Wajib isi catatan minimal {gate.minNotes} karakter
                          agar poin dihitung saat dicentang.
                        </span>
                      )}
                    </div>

                    <span
                      className={`font-mono-num font-bold shrink-0 ${
                        gate.meetsNoteGate
                          ? 'text-emerald-700'
                          : gate.blockedByNote
                            ? 'text-amber-700'
                            : 'text-[#566D8B]'
                      }`}
                    >
                      {gate.trimmedLength}/{gate.minNotes} kar
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  let dailyMatchedTotal = 0;

  const deskTitle =
    periodMode === 'daily'
      ? 'Checklist KPI Harian Direktur'
      : periodMode === 'weekly'
        ? 'Checklist KPI Mingguan Direktur'
        : 'Checklist KPI Bulanan Direktur';

  const deskSubtitle =
    periodMode === 'daily'
      ? `4 Pilar Wajib · 100 Poin · Gate Evaluasi: min ${cadenceMinNotes} kar`
      : periodMode === 'weekly'
        ? `Sabtu · 100 Poin · Gate Evaluasi: min ${cadenceMinNotes} kar`
        : `Tanggal 25 · 100 Poin · Gate Evaluasi: min ${cadenceMinNotes} kar`;

  return (
    <section className="v5-card overflow-hidden flex flex-col">
      {/* Header & Controls */}
      <div className="px-5 sm:px-6 py-4 bg-[#F7FAFF] border-b border-[#D8E5F3] space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[#0D213A]">
              {deskTitle}
            </h2>
            <span className="font-mono-num text-xs text-[#566D8B]">
              {deskSubtitle}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={() => setUnfinishedOnly((v) => !v)}
              aria-pressed={unfinishedOnly}
              className={`h-9 px-3.5 inline-flex items-center justify-center gap-1.5 text-xs font-bold rounded-[10px] border-[1.5px] transition-colors whitespace-nowrap shrink-0 ${
                unfinishedOnly
                  ? 'bg-[#1565D8] text-white border-[#1565D8]'
                  : 'bg-white text-[#566D8B] border-[#D8E5F3] hover:border-[#BCD5F5] hover:text-[#0D213A]'
              }`}
            >
              <Filter className="w-3.5 h-3.5 shrink-0" />
              <span>
                Belum Selesai ({summary.totalItems - summary.completedCount})
              </span>
            </button>

            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#1565D8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari item atau catatan..."
                aria-label="Cari item checklist"
                className="w-full h-9 pl-8.5 pr-8 text-xs bg-white border-[1.5px] border-[#BCD5F5] rounded-[10px] text-[#0D213A] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#8FA6C4] hover:text-[#0D213A]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Daily Pillar Filter Bar */}
        {periodMode === 'daily' && (
          <div
            role="tablist"
            aria-label="Filter Pilar"
            className="flex items-center gap-1.5 overflow-x-auto pt-1"
          >
            {[
              { id: 'all' as const, label: 'Semua Pilar' },
              { id: 'p1' as const, label: 'Pilar 1' },
              { id: 'p2' as const, label: 'Pilar 2' },
              { id: 'p3' as const, label: 'Pilar 3' },
              { id: 'p4' as const, label: 'Pilar 4' },
            ].map((t) => {
              const active = pillarFilter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangePillarFilter(t.id)}
                  className={`h-8 px-3.5 text-xs font-bold rounded-[9px] border transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1565D8] text-white border-[#1565D8] shadow-[0_3px_8px_rgba(21,101,216,0.2)]'
                      : 'bg-white text-[#566D8B] border-[#D8E5F3] hover:text-[#0D213A] hover:border-[#BCD5F5]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Checklist Content */}
      <div className="p-4 sm:p-6 space-y-5">
        {/* DAILY MODE: 4 Structured Pillars */}
        {periodMode === 'daily' && (
          <>
            {visibleDailyPillars.map((pillar) => {
              const subgroups = DAILY_SUBGROUPS.filter(
                (sg) => sg.pillarId === pillar.id,
              );
              const pillarStat = summary.pillars[pillar.id];

              const blocks = subgroups
                .map((sg) => {
                  const items = DAILY_ITEMS.filter((item) => {
                    if (item.subgroupId !== sg.id) return false;
                    const st = record?.items?.[item.id];
                    const gate = evaluateItemGate(item, st);
                    if (unfinishedOnly && gate.qualified) return false;
                    if (normalizedSearch) {
                      const hay = [
                        item.title,
                        sg.title,
                        sg.shortLabel,
                        st?.note ?? '',
                      ]
                        .join(' ')
                        .toLowerCase();
                      if (!hay.includes(normalizedSearch)) return false;
                    }
                    return true;
                  });
                  return { subgroup: sg, items };
                })
                .filter((b) => b.items.length > 0);

              const count = blocks.reduce((acc, b) => acc + b.items.length, 0);
              dailyMatchedTotal += count;
              if (count === 0) return null;

              return (
                <div
                  key={pillar.id}
                  className="border-[1.5px] border-[#D8E5F3] rounded-[14px] bg-white overflow-hidden"
                >
                  <div className="px-4 sm:px-5 py-3.5 bg-[#F7FAFF] border-b border-[#D8E5F3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h3 className="text-sm sm:text-base font-bold text-[#0D213A]">
                          {pillar.title}
                        </h3>
                        {pillar.requiresMinNotes && (
                          <span className="text-xs font-mono-num font-bold text-[#1565D8]">
                            · Bobot Terbesar · Min {cadenceMinNotes} kar
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#566D8B]">
                        {subgroups.map((sg, idx) => {
                          const sgStat = summary.subgroups[sg.id];
                          const done =
                            sgStat &&
                            sgStat.completedCount === sgStat.totalItems;
                          return (
                            <React.Fragment key={sg.id}>
                              {idx > 0 && (
                                <span
                                  className="text-[#BCD5F5]"
                                  aria-hidden="true"
                                >
                                  ·
                                </span>
                              )}
                              <span className="font-mono-num">
                                <span className="font-sans text-[#566D8B]">
                                  {sg.shortLabel}{' '}
                                </span>
                                <span
                                  className={
                                    done
                                      ? 'font-bold text-emerald-700'
                                      : 'font-bold text-[#0D213A]'
                                  }
                                >
                                  {sgStat?.completedCount ?? 0}/
                                  {sgStat?.totalItems ?? 0}
                                </span>
                              </span>
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      className={`font-mono-num text-xs font-bold px-3 py-1.5 rounded-[8px] border shrink-0 self-start sm:self-center ${
                        pillarStat.score > 0
                          ? 'text-[#0E4CAD] bg-[#E8F1FC] border-[#BCD5F5]'
                          : 'text-[#566D8B] bg-white border-[#D8E5F3]'
                      }`}
                    >
                      {formatPoints(pillarStat.score)} /{' '}
                      {formatPoints(pillarStat.maxScore)} poin
                    </div>
                  </div>

                  <div className="divide-y divide-[#D8E5F3]">
                    {blocks.map(({ subgroup, items }) => {
                      const sgStat = summary.subgroups[subgroup.id];
                      const sgDone =
                        sgStat && sgStat.completedCount === sgStat.totalItems;
                      return (
                        <div key={subgroup.id}>
                          <div className="px-4 sm:px-5 py-2.5 bg-[#F8FBFF] border-b border-[#E9F1FA] flex items-center justify-between gap-3">
                            <h4 className="text-xs font-bold text-[#566D8B]">
                              {subgroup.title}
                            </h4>
                            <span
                              className={`text-[11px] font-mono-num shrink-0 ${
                                sgDone
                                  ? 'text-emerald-700 font-bold'
                                  : 'text-[#566D8B] font-semibold'
                              }`}
                            >
                              {subgroup.shortLabel} {sgStat?.completedCount ?? 0}
                              /{sgStat?.totalItems ?? 0} ·{' '}
                              {formatPoints(sgStat?.score ?? 0)}/
                              {formatPoints(sgStat?.maxScore ?? 0)} poin
                            </span>
                          </div>
                          <div className="divide-y divide-[#E9F1FA]">
                            {items.map(renderItemRow)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {dailyMatchedTotal === 0 && (
              <div className="border-[1.5px] border-dashed border-[#BCD5F5] rounded-[14px] p-10 text-center bg-[#F6FAFF]">
                <p className="text-sm font-medium text-[#566D8B]">
                  {unfinishedOnly && !normalizedSearch
                    ? 'Semua item pada filter ini sudah selesai dan terhitung.'
                    : 'Tidak ada item yang cocok dengan filter atau pencarian.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setUnfinishedOnly(false);
                    setSearchQuery('');
                    onChangePillarFilter('all');
                  }}
                  className="v5-btn-primary mt-4 h-10 px-4 text-xs font-bold rounded-[10px]"
                >
                  Tampilkan Semua Item
                </button>
              </div>
            )}
          </>
        )}

        {/* WEEKLY & MONTHLY MODE */}
        {periodMode !== 'daily' && (
          <>
            {periodSections.length === 0 ? (
              <div className="border-[1.5px] border-dashed border-[#BCD5F5] rounded-[14px] p-10 text-center bg-[#F6FAFF]">
                <p className="text-sm font-medium text-[#566D8B]">
                  {unfinishedOnly && !normalizedSearch
                    ? 'Seluruh item pada periode ini sudah selesai dan terhitung.'
                    : 'Tidak ada item yang cocok dengan pencarian.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setUnfinishedOnly(false);
                    setSearchQuery('');
                  }}
                  className="v5-btn-primary mt-4 h-10 px-4 text-xs font-bold rounded-[10px]"
                >
                  Tampilkan Semua
                </button>
              </div>
            ) : (
              periodSections.map((section) => {
                const secScore = section.items.reduce((acc, it) => {
                  const g = evaluateItemGate(it, record?.items?.[it.id]);
                  return acc + (g.qualified ? it.points : 0);
                }, 0);
                const secMax = section.items.reduce(
                  (acc, it) => acc + it.points,
                  0,
                );

                return (
                  <div
                    key={section.title}
                    className="border-[1.5px] border-[#D8E5F3] rounded-[14px] bg-white overflow-hidden"
                  >
                    <div className="px-4 sm:px-5 py-3.5 bg-[#F7FAFF] border-b border-[#D8E5F3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-[#0D213A]">
                          {section.title}
                        </h3>
                        <p className="text-xs text-[#566D8B] mt-0.5">
                          {section.requiresMinNotes
                            ? `Wajib mengisi catatan minimal ${cadenceMinNotes} karakter per item agar poin dihitung ke skor KPI.`
                            : periodMode === 'weekly'
                              ? 'Dilaksanakan setiap Sabtu (Minggu libur operasional).'
                              : 'Dilaksanakan setiap Tanggal 25 (otomatis bergeser jika Minggu atau hari libur).'}
                        </p>
                      </div>
                      <div
                        className={`font-mono-num text-xs font-bold px-3 py-1.5 rounded-[8px] border shrink-0 self-start sm:self-center ${
                          secScore > 0
                            ? 'text-[#0E4CAD] bg-[#E8F1FC] border-[#BCD5F5]'
                            : 'text-[#566D8B] bg-white border-[#D8E5F3]'
                        }`}
                      >
                        {formatPoints(secScore)} / {formatPoints(secMax)} poin
                      </div>
                    </div>

                    <div className="divide-y divide-[#E9F1FA]">
                      {section.items.map(renderItemRow)}
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}
      </div>
    </section>
  );
};
