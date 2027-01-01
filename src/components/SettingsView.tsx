import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Database,
  Download,
  KeyRound,
  Plus,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import {
  AppData,
  EmployeeKpiWeights,
  HolidayEntry,
  StaffUnit,
  SyncFeedback,
  UserAccount,
} from '../types';
import {
  formatDateMediumID,
  getCurrentMonthKey,
  getEffectiveMonthlyDate,
  validateImportedData,
} from '../utils/storage';

const GOOGLE_SHEETS_TABS = [
  'USERS',
  'ABSENSI',
  'TUGAS_MASTER',
  'TUGAS_LOG',
  'KPI_TIM',
  'KPI_DIREKTUR',
  'PAYROLL',
] as const;

interface SettingsViewProps {
  data: AppData;
  syncFeedback: SyncFeedback;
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

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  syncFeedback,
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
  const staffList = data.users.filter((u) => u.role === 'STAF');

  // Apps Script & Sync Queue
  const [urlDraft, setUrlDraft] = useState(data.settings.appsScriptUrl);
  const [urlSaved, setUrlSaved] = useState(false);

  // Work Hours (default 08:00 - 17:00)
  const [workStart, setWorkStart] = useState(data.settings.workStartTime);
  const [workEnd, setWorkEnd] = useState(data.settings.workEndTime);
  const [hoursSaved, setHoursSaved] = useState(false);

  // Per-employee custom KPI weights draft map
  const [weightDrafts, setWeightDrafts] = useState<
    Record<string, EmployeeKpiWeights>
  >(() => {
    const map: Record<string, EmployeeKpiWeights> = {};
    for (const emp of staffList) {
      map[emp.id] = { ...emp.kpiWeights };
    }
    return map;
  });
  const [weightFeedback, setWeightFeedback] = useState<Record<string, string>>(
    {},
  );

  // Staff Account Form
  const [staffName, setStaffName] = useState('');
  const [staffUsername, setStaffUsername] = useState('');
  const [staffPosition, setStaffPosition] = useState('');
  const [staffUnit, setStaffUnit] = useState<StaffUnit>('Studio');
  const [staffPin, setStaffPin] = useState('');
  const [staffMsg, setStaffMsg] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);
  const [pinResetTargetId, setPinResetTargetId] = useState<string | null>(null);
  const [pinResetDraft, setPinResetDraft] = useState('');

  // Holidays
  const [holidayDate, setHolidayDate] = useState('');
  const [holidayLabel, setHolidayLabel] = useState('');

  // Import / Reset
  const [importMessage, setImportMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currentMonthEffective = getEffectiveMonthlyDate(
    getCurrentMonthKey(),
    data.settings.holidays,
  );

  const getDraftWeight = (emp: UserAccount): EmployeeKpiWeights =>
    weightDrafts[emp.id] ?? emp.kpiWeights;

  const setDraftWeightField = (
    emp: UserAccount,
    field: keyof EmployeeKpiWeights,
    val: number,
  ) => {
    const cur = getDraftWeight(emp);
    setWeightDrafts((prev) => ({
      ...prev,
      [emp.id]: { ...cur, [field]: Math.max(0, Math.min(100, val)) },
    }));
  };

  const handleSaveEmployeeWeight = (emp: UserAccount) => {
    const w = getDraftWeight(emp);
    const total = w.attendance + w.routine + w.special;
    if (total !== 100) {
      setWeightFeedback((prev) => ({
        ...prev,
        [emp.id]: `Total bobot harus tepat 100 (saat ini ${total}).`,
      }));
      return;
    }
    onUpdateStaffWeights(emp.id, w);
    setWeightFeedback((prev) => ({
      ...prev,
      [emp.id]: 'Bobot KPI tersimpan.',
    }));
    window.setTimeout(() => {
      setWeightFeedback((prev) => {
        const next = { ...prev };
        delete next[emp.id];
        return next;
      });
    }, 2000);
  };

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveAppsScriptUrl(urlDraft.trim());
    setUrlSaved(true);
    window.setTimeout(() => setUrlSaved(false), 1800);
  };

  const handleSaveHours = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workStart || !workEnd) return;
    onSaveWorkHours(workStart, workEnd);
    setHoursSaved(true);
    window.setTimeout(() => setHoursSaved(false), 1800);
  };

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    setStaffMsg(null);
    const cleanUser = staffUsername.trim().toLowerCase();
    if (!staffName.trim() || !cleanUser || !staffPosition.trim()) {
      setStaffMsg({
        type: 'error',
        text: 'Nama, username, dan jabatan wajib diisi.',
      });
      return;
    }
    if (staffPin.trim().length < 4) {
      setStaffMsg({ type: 'error', text: 'PIN awal minimal 4 karakter/digit.' });
      return;
    }
    const exists = data.users.some(
      (u) => u.username.toLowerCase() === cleanUser,
    );
    if (exists) {
      setStaffMsg({
        type: 'error',
        text: 'Username sudah terdaftar pada akun lain.',
      });
      return;
    }

    onAddStaff({
      name: staffName.trim(),
      username: cleanUser,
      position: staffPosition.trim(),
      unit: staffUnit,
      pin: staffPin.trim(),
      scopeSummary: `Tugas operasional rutin & khusus unit ${staffUnit}.`,
    });
    setStaffName('');
    setStaffUsername('');
    setStaffPosition('');
    setStaffPin('');
    setStaffMsg({
      type: 'success',
      text: 'Akun staf baru berhasil ditambahkan dengan ID otomatis.',
    });
  };

  const handleSavePinReset = (userId: string) => {
    if (pinResetDraft.trim().length < 4) return;
    onResetStaffPin(userId, pinResetDraft.trim());
    setPinResetTargetId(null);
    setPinResetDraft('');
    setStaffMsg({ type: 'success', text: 'PIN staf berhasil direset.' });
  };

  const handleAddHolidaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayDate) return;
    onAddHoliday({
      date: holidayDate,
      label: holidayLabel.trim() || 'Hari Libur',
    });
    setHolidayDate('');
    setHolidayLabel('');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `elanor-command-kpi-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const valid = validateImportedData(parsed);
      if (!valid) {
        setImportMessage({
          type: 'error',
          text: 'Format file JSON tidak sesuai dengan struktur Elanor Command & KPI.',
        });
      } else {
        onImportData(valid);
        setUrlDraft(valid.settings.appsScriptUrl);
        setWorkStart(valid.settings.workStartTime);
        setWorkEnd(valid.settings.workEndTime);
        setImportMessage({
          type: 'success',
          text: 'Data JSON berhasil diimpor ke penyimpanan lokal.',
        });
      }
    } catch {
      setImportMessage({
        type: 'error',
        text: 'File gagal dibaca. Pastikan berkas berupa JSON valid.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Google Apps Script, 7-Tab Schema & Offline Sync Queue / Retry */}
      <section className="v5-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0D213A]">
              Sinkronisasi Google Apps Script &amp; Antrean Offline
            </h2>
            <p className="text-xs sm:text-sm text-[#566D8B] mt-0.5">
              Penyimpanan utama di{' '}
              <code className="font-mono-num text-[#1565D8] font-bold">
                localStorage
              </code>
              . Payload sinkronisasi selaras dengan 7 tab Google Sheets di{' '}
              <code className="font-mono-num text-[#1565D8] font-bold">
                APPS_SCRIPT_URL
              </code>
              .
            </p>
          </div>
          <span className="text-xs font-mono-num font-bold text-[#0E4CAD] bg-[#E8F1FC] border border-[#BCD5F5] px-3 py-1 rounded-[8px] shrink-0 self-start">
            Antrean: {data.syncQueue.length} item
          </span>
        </div>

        {/* Compact 7-Tab Google Sheets Schema Alignment Info */}
        <div className="p-3.5 rounded-[12px] bg-[#F7FAFF] border border-[#D8E5F3] flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#0D213A] mr-1">
            <Database className="w-3.5 h-3.5 text-[#1565D8]" />
            <span>Skema 7 Tab Sheets:</span>
          </span>
          {GOOGLE_SHEETS_TABS.map((tab, idx) => (
            <React.Fragment key={tab}>
              {idx > 0 && <span className="text-[#BCD5F5]">·</span>}
              <span className="font-mono-num font-semibold text-[#0E4CAD]">
                {tab}
              </span>
            </React.Fragment>
          ))}
        </div>

        <form
          onSubmit={handleSaveUrl}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            aria-label="URL Web App Apps Script"
            className="flex-1 h-11 px-3.5 text-sm font-mono-num bg-white border-[1.5px] border-[#BCD5F5] rounded-[10px] text-[#0D213A] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:outline-none"
          />
          <button
            type="submit"
            className="v5-btn-primary h-11 px-4 text-xs font-bold rounded-[10px] whitespace-nowrap"
          >
            {urlSaved ? 'Tersimpan' : 'Simpan URL'}
          </button>
          <button
            type="button"
            onClick={() => onTestSync(urlDraft)}
            disabled={syncFeedback.status === 'testing'}
            className="h-11 px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-[#1565D8] bg-[#E8F1FC] border-[1.5px] border-[#BCD5F5] hover:bg-[#DCE9FA] rounded-[10px] transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw
              className={`w-4 h-4 ${
                syncFeedback.status === 'testing' ? 'animate-spin' : ''
              }`}
            />
            <span>Sync / Test Koneksi</span>
          </button>
        </form>

        {syncFeedback.status !== 'idle' && (
          <div
            className={`p-3.5 rounded-[10px] border text-xs sm:text-sm flex items-start gap-2.5 ${
              syncFeedback.status === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : syncFeedback.status === 'empty'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : syncFeedback.status === 'error'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-[#F7FAFF] border-[#D8E5F3] text-[#0D213A]'
            }`}
          >
            {syncFeedback.status === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>
              {syncFeedback.message}
              {syncFeedback.timestamp ? ` (${syncFeedback.timestamp})` : ''}
            </span>
          </div>
        )}

        {/* Offline Retry Queue Panel */}
        <div className="p-4 rounded-[12px] bg-[#F7FAFF] border border-[#D8E5F3] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#0D213A]">
                Antrean Sinkronisasi Offline / Retry ({data.syncQueue.length})
              </div>
              <div className="text-[11px] text-[#566D8B]">
                {data.settings.lastSyncedAt
                  ? `Terakhir sinkron: ${new Date(
                      data.settings.lastSyncedAt,
                    ).toLocaleString('id-ID')}`
                  : 'Belum pernah disinkronkan ke server eksternal.'}
              </div>
            </div>
            {data.syncQueue.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onTestSync(urlDraft)}
                  disabled={syncFeedback.status === 'testing'}
                  className="h-8 px-3 text-xs font-bold text-[#1565D8] bg-[#E8F1FC] border border-[#BCD5F5] hover:bg-[#DCE9FA] rounded-[8px] disabled:opacity-60"
                >
                  Coba Kirim Ulang (Retry)
                </button>
                <button
                  type="button"
                  onClick={onClearSyncQueue}
                  className="h-8 px-2.5 text-xs font-semibold text-[#566D8B] bg-white border border-[#D8E5F3] hover:border-[#BCD5F5] hover:text-[#0D213A] rounded-[8px]"
                >
                  Kosongkan
                </button>
              </div>
            )}
          </div>

          {data.syncQueue.length > 0 && (
            <ul className="divide-y divide-[#E9F1FA] bg-white rounded-[10px] border border-[#D8E5F3] max-h-40 overflow-y-auto">
              {data.syncQueue.slice(0, 8).map((item) => (
                <li
                  key={item.id}
                  className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-[#0D213A]">
                      {item.action}:
                    </span>{' '}
                    <span className="text-[#566D8B] truncate">
                      {item.summary}
                    </span>
                  </div>
                  <span className="font-mono-num text-[11px] text-[#566D8B] shrink-0">
                    retry {item.retries}x
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* 2. Standard Work Hours (08:00 - 17:00 WIB) */}
      <section className="v5-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#1565D8]" />
          <h3 className="text-base font-bold text-[#0D213A]">
            Jam Kerja Standar Semua Akun (WIB)
          </h3>
        </div>
        <p className="text-xs text-[#566D8B]">
          Default 08:00 – 17:00 WIB. Absen masuk melewati jam masuk otomatis
          tercatat <strong className="text-[#0D213A]">Terlambat</strong> dan
          dihitung ke KPI serta Payroll.
        </p>

        <form
          onSubmit={handleSaveHours}
          className="flex flex-wrap items-end gap-3"
        >
          <div>
            <label
              htmlFor="work-start"
              className="block text-xs font-semibold text-[#0D213A] mb-1.5"
            >
              Jam Masuk
            </label>
            <input
              id="work-start"
              type="time"
              value={workStart}
              onChange={(e) => setWorkStart(e.target.value)}
              className="h-10 px-3 text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] focus:border-[#1565D8] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="work-end"
              className="block text-xs font-semibold text-[#0D213A] mb-1.5"
            >
              Jam Pulang
            </label>
            <input
              id="work-end"
              type="time"
              value={workEnd}
              onChange={(e) => setWorkEnd(e.target.value)}
              className="h-10 px-3 text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] focus:border-[#1565D8] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="v5-btn-primary h-10 px-4 text-xs font-bold rounded-[10px]"
          >
            {hoursSaved ? 'Jam Kerja Tersimpan' : 'Simpan Jam Kerja'}
          </button>
        </form>
      </section>

      {/* 3. Custom Per-Employee KPI Weights (Total 100 per Staff) */}
      <section className="v5-card overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-[#F7FAFF] border-b border-[#D8E5F3] flex items-center gap-2.5">
          <SlidersHorizontal className="w-4 h-4 text-[#1565D8]" />
          <div>
            <h3 className="text-base font-bold text-[#0D213A]">
              Bobot KPI Harian Khusus Per Karyawan (Total 100)
            </h3>
            <p className="text-xs text-[#566D8B] mt-0.5">
              Sesuaikan komposisi Absensi, Tugas Rutin, dan Tugas Khusus untuk
              masing-masing staf.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#E9F1FA]">
          {staffList.map((emp) => {
            const w = getDraftWeight(emp);
            const sum = w.attendance + w.routine + w.special;
            const msg = weightFeedback[emp.id];

            return (
              <div
                key={emp.id}
                className="px-5 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#0D213A]">
                    {emp.name}{' '}
                    <span className="text-xs font-semibold font-mono-num text-[#1565D8]">
                      ({emp.id})
                    </span>
                  </div>
                  <div className="text-xs text-[#566D8B]">
                    {emp.position} · Unit {emp.unit}
                  </div>
                  {msg && (
                    <div
                      className={`mt-1 text-xs font-semibold ${
                        sum === 100 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {msg}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-end gap-2.5 shrink-0">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#566D8B] mb-1">
                      Absensi
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={w.attendance}
                      onChange={(e) =>
                        setDraftWeightField(
                          emp,
                          'attendance',
                          Number(e.target.value) || 0,
                        )
                      }
                      className="w-20 h-9 px-2.5 text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[8px] focus:border-[#1565D8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#566D8B] mb-1">
                      Rutin
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={w.routine}
                      onChange={(e) =>
                        setDraftWeightField(
                          emp,
                          'routine',
                          Number(e.target.value) || 0,
                        )
                      }
                      className="w-20 h-9 px-2.5 text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[8px] focus:border-[#1565D8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#566D8B] mb-1">
                      Khusus
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={w.special}
                      onChange={(e) =>
                        setDraftWeightField(
                          emp,
                          'special',
                          Number(e.target.value) || 0,
                        )
                      }
                      className="w-20 h-9 px-2.5 text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[8px] focus:border-[#1565D8] focus:outline-none"
                    />
                  </div>
                  <div className="h-9 flex items-center px-2 text-xs font-mono-num font-bold">
                    <span
                      className={
                        sum === 100 ? 'text-emerald-700' : 'text-rose-600'
                      }
                    >
                      = {sum}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSaveEmployeeWeight(emp)}
                    className="h-9 px-3.5 text-xs font-bold text-[#1565D8] bg-[#E8F1FC] border-[1.5px] border-[#BCD5F5] hover:bg-[#DCE9FA] rounded-[9px] transition-colors"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Staff Account Management */}
      <section className="v5-card overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-[#F7FAFF] border-b border-[#D8E5F3] flex items-center gap-2.5">
          <UserPlus className="w-4 h-4 text-[#1565D8]" />
          <div>
            <h3 className="text-base font-bold text-[#0D213A]">
              Manajemen Akun Staf ({staffList.length})
            </h3>
            <p className="text-xs text-[#566D8B] mt-0.5">
              Tambah staf baru, atur unit kerja, nonaktifkan akun, atau reset
              PIN.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleCreateStaff}
          className="p-5 sm:p-6 border-b border-[#D8E5F3] space-y-3.5 bg-[#F8FBFF]"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Nama lengkap"
              aria-label="Nama staf"
              className="h-10 px-3 text-sm bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:outline-none"
            />
            <input
              type="text"
              value={staffUsername}
              onChange={(e) => setStaffUsername(e.target.value)}
              placeholder="Username login"
              aria-label="Username staf"
              className="h-10 px-3 text-sm bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:outline-none"
            />
            <input
              type="text"
              value={staffPosition}
              onChange={(e) => setStaffPosition(e.target.value)}
              placeholder="Jabatan"
              aria-label="Jabatan staf"
              className="h-10 px-3 text-sm bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:outline-none"
            />
            <select
              value={staffUnit}
              onChange={(e) => setStaffUnit(e.target.value as StaffUnit)}
              aria-label="Unit kerja staf"
              className="h-10 px-3 text-sm bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] focus:border-[#1565D8] focus:outline-none"
            >
              <option value="Proyek">Unit Proyek</option>
              <option value="Studio">Unit Studio</option>
              <option value="Kantor">Unit Kantor</option>
            </select>
            <input
              type="text"
              inputMode="numeric"
              value={staffPin}
              onChange={(e) => setStaffPin(e.target.value)}
              placeholder="PIN awal (min 4)"
              aria-label="PIN awal staf"
              className="h-10 px-3 text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:outline-none"
            />
          </div>

          {staffMsg && (
            <div
              className={`p-3 rounded-[10px] border text-xs flex items-center gap-2 ${
                staffMsg.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {staffMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span>{staffMsg.text}</span>
            </div>
          )}

          <button
            type="submit"
            className="v5-btn-primary h-10 px-4 inline-flex items-center gap-2 text-xs font-bold rounded-[10px]"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Akun Staf</span>
          </button>
        </form>

        <div className="divide-y divide-[#E9F1FA]">
          {staffList.map((emp) => {
            const isResetting = pinResetTargetId === emp.id;
            return (
              <div
                key={emp.id}
                className={`px-5 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 ${
                  !emp.active ? 'bg-[#F7FAFF] opacity-70' : 'bg-white'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-bold text-[#0D213A]">
                      {emp.name}
                    </span>
                    <span className="text-xs font-mono-num text-[#566D8B]">
                      {emp.id} · @{emp.username}
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        emp.active ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      · {emp.active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-[#566D8B]">
                    {emp.position} · PIN:{' '}
                    <span className="font-mono-num text-[#0D213A] font-semibold">
                      {emp.pin}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={emp.unit}
                    onChange={(e) =>
                      onUpdateStaffUnit(emp.id, e.target.value as StaffUnit)
                    }
                    aria-label={`Ubah unit ${emp.name}`}
                    className="h-9 px-2.5 text-xs font-semibold bg-white border-[1.5px] border-[#BCD5F5] rounded-[9px] text-[#0D213A] focus:border-[#1565D8] focus:outline-none"
                  >
                    <option value="Proyek">Unit Proyek</option>
                    <option value="Studio">Unit Studio</option>
                    <option value="Kantor">Unit Kantor</option>
                  </select>

                  {isResetting ? (
                    <div className="inline-flex items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={pinResetDraft}
                        onChange={(e) => setPinResetDraft(e.target.value)}
                        placeholder="PIN baru"
                        className="h-9 w-24 px-2.5 text-xs font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#1565D8] rounded-[9px] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSavePinReset(emp.id)}
                        className="v5-btn-primary h-9 px-3 text-xs font-bold rounded-[9px]"
                      >
                        Simpan
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPinResetTargetId(null);
                          setPinResetDraft('');
                        }}
                        className="h-9 px-2.5 text-xs font-semibold text-[#566D8B] bg-white border border-[#D8E5F3] rounded-[9px]"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setPinResetTargetId(emp.id);
                        setPinResetDraft('');
                      }}
                      className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#566D8B] bg-white border-[1.5px] border-[#D8E5F3] hover:border-[#BCD5F5] hover:text-[#0D213A] rounded-[9px] transition-colors"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Reset PIN</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleStaffActive(emp.id)}
                    className={`h-9 px-3 text-xs font-bold rounded-[9px] border transition-colors ${
                      emp.active
                        ? 'text-rose-700 bg-rose-50 border-rose-200 hover:bg-rose-100'
                        : 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    {emp.active ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Extra Holidays for Monthly Tgl 25 Shift */}
      <section className="v5-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#1565D8]" />
            <h3 className="text-base font-bold text-[#0D213A]">
              Tanggal Libur Tambahan (Geser Otomatis Tgl 25 KPI Bulanan)
            </h3>
          </div>
          <span className="text-xs font-mono-num text-[#566D8B]">
            Bulan ini efektif:{' '}
            <strong className="text-[#1565D8]">
              {formatDateMediumID(currentMonthEffective.effectiveDate)}
            </strong>
          </span>
        </div>

        <form
          onSubmit={handleAddHolidaySubmit}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="date"
            value={holidayDate}
            onChange={(e) => setHolidayDate(e.target.value)}
            aria-label="Tanggal libur"
            className="h-10 px-3 text-sm font-mono-num bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] focus:border-[#1565D8] focus:outline-none"
          />
          <input
            type="text"
            value={holidayLabel}
            onChange={(e) => setHolidayLabel(e.target.value)}
            placeholder="Keterangan hari libur (misal: Cuti Bersama)"
            aria-label="Keterangan hari libur"
            className="flex-1 h-10 px-3 text-sm bg-white text-[#0D213A] border-[1.5px] border-[#BCD5F5] rounded-[10px] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:outline-none"
          />
          <button
            type="submit"
            className="v5-btn-primary h-10 px-4 text-xs font-bold rounded-[10px] whitespace-nowrap"
          >
            Tambah Libur
          </button>
        </form>

        {data.settings.holidays.length > 0 && (
          <div className="divide-y divide-[#E9F1FA] border border-[#D8E5F3] rounded-[10px] overflow-hidden">
            {data.settings.holidays.map((h) => (
              <div
                key={h.date}
                className="px-4 py-2.5 bg-[#F7FAFF] flex items-center justify-between gap-2 text-xs sm:text-sm"
              >
                <div>
                  <span className="font-mono-num font-bold text-[#0D213A]">
                    {formatDateMediumID(h.date)}
                  </span>
                  <span className="mx-2 text-[#BCD5F5]">·</span>
                  <span className="text-[#566D8B]">{h.label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveHoliday(h.date)}
                  aria-label={`Hapus hari libur ${h.label}`}
                  className="p-1.5 text-[#8FA6C4] hover:text-rose-600 rounded transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. JSON Export/Import & Reset */}
      <section className="v5-card p-5 sm:p-6 space-y-4">
        <h3 className="text-base font-bold text-[#0D213A]">
          Cadangan JSON &amp; Reset Data Awal
        </h3>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="h-10 px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#0D213A] bg-white border-[1.5px] border-[#D8E5F3] hover:border-[#BCD5F5] hover:bg-[#F7FAFF] rounded-[10px] transition-colors"
          >
            <Download className="w-4 h-4 text-[#1565D8]" />
            <span>Ekspor JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#0D213A] bg-white border-[1.5px] border-[#D8E5F3] hover:border-[#BCD5F5] hover:bg-[#F7FAFF] rounded-[10px] transition-colors"
          >
            <Upload className="w-4 h-4 text-[#1565D8]" />
            <span>Impor JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          {confirmReset ? (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetSeed();
                  setConfirmReset(false);
                }}
                className="h-10 px-4 text-xs sm:text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-[10px]"
              >
                Ya, Reset ke Data Awal
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="h-10 px-3 text-xs font-semibold text-[#566D8B] bg-white border border-[#D8E5F3] rounded-[10px]"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="h-10 px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-[10px] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Data Contoh</span>
            </button>
          )}
        </div>

        {importMessage && (
          <div
            className={`p-3 rounded-[10px] border text-xs flex items-center gap-2 ${
              importMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {importMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            )}
            <span>{importMessage.text}</span>
          </div>
        )}
      </section>
    </div>
  );
};
