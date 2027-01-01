import React, { useState } from 'react';
import { History, Settings } from 'lucide-react';
import {
  AppData,
  EmployeeKpiWeights,
  HolidayEntry,
  PeriodMode,
  StaffUnit,
  SyncFeedback,
  UserAccount,
} from '../types';
import { HistoryView } from './HistoryView';
import { SettingsView } from './SettingsView';

interface HistorySettingsViewProps {
  data: AppData;
  initialDirectorPeriod: PeriodMode;
  syncFeedback: SyncFeedback;
  onJumpToDirectorPeriod: (period: PeriodMode, key: string) => void;
  onSaveAppsScriptUrl: (url: string) => void;
  onTestSync: (urlOverride?: string) => void;
  onClearSyncQueue: () => void;
  onSaveWorkHours: (workStartTime: string, workEndTime: string) => void;
  onUpdateStaffWeights: (userId: string, weights: EmployeeKpiWeights) => void;
  onAddHoliday: (entry: HolidayEntry) => void;
  onRemoveHoliday: (date: string) => void;
  onAddStaff: (
    staff: Pick<
      UserAccount,
      'name' | 'username' | 'position' | 'unit' | 'pin' | 'scopeSummary'
    >,
  ) => void;
  onToggleStaffActive: (userId: string) => void;
  onUpdateStaffUnit: (userId: string, unit: StaffUnit) => void;
  onResetStaffPin: (userId: string, newPin: string) => void;
  onImportData: (nextData: AppData) => void;
  onResetSeed: () => void;
}

export const HistorySettingsView: React.FC<HistorySettingsViewProps> = ({
  data,
  initialDirectorPeriod,
  syncFeedback,
  onJumpToDirectorPeriod,
  onSaveAppsScriptUrl,
  onTestSync,
  onClearSyncQueue,
  onSaveWorkHours,
  onUpdateStaffWeights,
  onAddHoliday,
  onRemoveHoliday,
  onAddStaff,
  onToggleStaffActive,
  onUpdateStaffUnit,
  onResetStaffPin,
  onImportData,
  onResetSeed,
}) => {
  const [subTab, setSubTab] = useState<'history' | 'settings'>('history');

  return (
    <div className="space-y-4">
      {/* Compact 2-Mode Sub-Tab Switcher */}
      <div className="v5-hero-card px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#0D213A] tracking-tight">
            Riwayat KPI &amp; Pengaturan Sistem
          </h2>
          <p className="text-xs text-[#566D8B] mt-0.5">
            Pantau tren skor KPI Direktur, kelola akun staf, jam kerja, hari
            libur, dan sinkronisasi 7 tab Google Sheets.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Sub-menu Riwayat dan Pengaturan"
          className="inline-flex items-center p-1 bg-[#E9F1FB] border border-[#BCD5F5] rounded-[12px] self-start sm:self-center shrink-0 gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'history'}
            onClick={() => setSubTab('history')}
            className={`h-9 px-3.5 inline-flex items-center gap-1.5 text-xs rounded-[9px] transition-all whitespace-nowrap ${
              subTab === 'history'
                ? 'bg-white text-[#1565D8] font-bold shadow-[0_3px_8px_rgba(21,101,216,0.14)]'
                : 'text-[#566D8B] font-semibold hover:text-[#0D213A]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Riwayat KPI</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'settings'}
            onClick={() => setSubTab('settings')}
            className={`h-9 px-3.5 inline-flex items-center gap-1.5 text-xs rounded-[9px] transition-all whitespace-nowrap ${
              subTab === 'settings'
                ? 'bg-white text-[#1565D8] font-bold shadow-[0_3px_8px_rgba(21,101,216,0.14)]'
                : 'text-[#566D8B] font-semibold hover:text-[#0D213A]'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Pengaturan</span>
          </button>
        </div>
      </div>

      {subTab === 'history' ? (
        <HistoryView
          data={data}
          initialPeriod={initialDirectorPeriod}
          onJumpToPeriod={onJumpToDirectorPeriod}
        />
      ) : (
        <SettingsView
          data={data}
          syncFeedback={syncFeedback}
          onSaveAppsScriptUrl={onSaveAppsScriptUrl}
          onTestSync={onTestSync}
          onClearSyncQueue={onClearSyncQueue}
          onSaveWorkHours={onSaveWorkHours}
          onUpdateStaffWeights={onUpdateStaffWeights}
          onAddHoliday={onAddHoliday}
          onRemoveHoliday={onRemoveHoliday}
          onAddStaff={onAddStaff}
          onToggleStaffActive={onToggleStaffActive}
          onUpdateStaffUnit={onUpdateStaffUnit}
          onResetStaffPin={onResetStaffPin}
          onImportData={onImportData}
          onResetSeed={onResetSeed}
        />
      )}
    </div>
  );
};
