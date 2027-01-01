import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  History,
  LogOut,
  RefreshCw,
  Send,
  Settings,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { ChecklistView } from './components/ChecklistView';
import { DirectorAssignTaskView } from './components/DirectorAssignTaskView';
import {
  DirectorAttendanceCorrectionPayload,
  DirectorTeamView,
} from './components/DirectorTeamView';
import { EmployeeHistoryView } from './components/EmployeeHistoryView';
import { EmployeeProfileView } from './components/EmployeeProfileView';
import { EmployeeWorkspaceView } from './components/EmployeeWorkspaceView';
import { HistorySettingsView } from './components/HistorySettingsView';
import { KpiHeaderStrip } from './components/KpiHeaderStrip';
import { LoginView } from './components/LoginView';
import { PayrollSlipPanel } from './components/PayrollSlipPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { createSeedData } from './data/kpiTemplate';
import {
  AppData,
  AttendanceType,
  DirectorTab,
  EmployeeKpiWeights,
  EmployeeTab,
  HolidayEntry,
  PayrollAdjustmentPatch,
  PayrollPaymentStatus,
  PayrollProfile,
  PayrollSnapshot,
  PeriodMode,
  PillarId,
  SpecialTask,
  StaffUnit,
  SyncFeedback,
  SyncQueueItem,
  UserAccount,
} from './types';
import {
  canAccessPayroll,
  computePeriodSummary,
  getCurrentMonthKey,
  getCurrentSaturdayKey,
  getCurrentTimeHHMM,
  getTodayKey,
  isClockInLate,
  loadAppData,
  loadSavedSessionUserId,
  saveAppData,
  saveSessionUserId,
  syncWithAppsScript,
} from './utils/storage';

// Konstanta endpoint Google Apps Script (kosongkan dulu untuk penyimpanan lokal localStorage)
const APPS_SCRIPT_URL = "";

function appendSyncEvent(
  queue: SyncQueueItem[],
  action: string,
  summary: string,
): SyncQueueItem[] {
  const nextItem: SyncQueueItem = {
    id: `sq_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    action,
    summary,
    queuedAt: new Date().toISOString(),
    retries: 0,
  };
  return [nextItem, ...queue].slice(0, 50);
}

export function App() {
  const [data, setData] = useState<AppData>(() => loadAppData(APPS_SCRIPT_URL));
  const [sessionUserId, setSessionUserId] = useState<string | null>(() =>
    loadSavedSessionUserId(),
  );

  // Role-specific navigation state
  const [directorTab, setDirectorTab] = useState<DirectorTab>('team');
  const [employeeTab, setEmployeeTab] = useState<EmployeeTab>('workspace');
  const [preselectedPicId, setPreselectedPicId] = useState<string | null>(null);

  // Active date for Director team overview
  const [teamDate, setTeamDate] = useState<string>(() => getTodayKey());

  // Director 3-cadence KPI state
  const [directorPeriod, setDirectorPeriod] = useState<PeriodMode>('daily');
  const [directorKeys, setDirectorKeys] = useState<Record<PeriodMode, string>>(
    () => ({
      daily: getTodayKey(),
      weekly: getCurrentSaturdayKey(),
      monthly: getCurrentMonthKey(),
    }),
  );
  const [pillarFilter, setPillarFilter] = useState<'all' | PillarId>('all');

  // Non-blocking Sync status feedback
  const [syncFeedback, setSyncFeedback] = useState<SyncFeedback>({
    status: 'idle',
    message: '',
  });
  const [showSyncBanner, setShowSyncBanner] = useState(false);

  // Persist AppData to localStorage
  useEffect(() => {
    saveAppData(data);
  }, [data]);

  // Persist session user id
  useEffect(() => {
    saveSessionUserId(sessionUserId);
  }, [sessionUserId]);

  const currentUser = useMemo(() => {
    if (!sessionUserId) return null;
    const found = data.users.find((u) => u.id === sessionUserId);
    if (!found || !found.active) return null;
    return found;
  }, [data.users, sessionUserId]);

  // ==========================================
  // AUTH HANDLERS
  // ==========================================
  const handleLogin = (user: UserAccount) => {
    setSessionUserId(user.id);
    if (user.role === 'DIREKTUR') {
      setDirectorTab('team');
    } else {
      setEmployeeTab('workspace');
    }
    setShowSyncBanner(false);
  };

  const handleLogout = () => {
    setSessionUserId(null);
    setShowSyncBanner(false);
  };

  // ==========================================
  // NON-BLOCKING SYNC & OFFLINE RETRY HANDLER
  // ==========================================
  const handleSync = async (urlOverride?: string) => {
    const targetUrl =
      typeof urlOverride === 'string'
        ? urlOverride
        : data.settings.appsScriptUrl || APPS_SCRIPT_URL;

    setSyncFeedback({
      status: 'testing',
      message: 'Menghubungi endpoint Google Apps Script...',
    });
    setShowSyncBanner(true);

    const result = await syncWithAppsScript(
      targetUrl,
      data,
      currentUser?.id ?? null,
    );
    setSyncFeedback(result);

    if (result.status === 'success') {
      setData((prev) => ({
        ...prev,
        syncQueue: [],
        settings: {
          ...prev.settings,
          lastSyncedAt: new Date().toISOString(),
        },
      }));
    } else if (result.status === 'error') {
      setData((prev) => ({
        ...prev,
        syncQueue: prev.syncQueue.map((item) => ({
          ...item,
          retries: item.retries + 1,
          lastError: result.message,
        })),
      }));
    }
  };

  const handleClearSyncQueue = () => {
    setData((prev) => ({ ...prev, syncQueue: [] }));
  };

  // ==========================================
  // EMPLOYEE ATTENDANCE & DIRECTOR CORRECTION HANDLERS
  // ==========================================
  const handleClockIn = (dateKey: string, note: string) => {
    if (!currentUser) return;
    // Strict lock: Staff may ONLY clock in for today's real-time date
    if (currentUser.role === 'STAF' && dateKey !== getTodayKey()) return;
    const key = `${currentUser.id}::${dateKey}`;
    setData((prev) => {
      // Anti-duplicate validation: prevent double clock-in on the same date
      if (prev.attendance[key]) return prev;
      const nowHHMM = getCurrentTimeHHMM();
      const late = isClockInLate(nowHHMM, prev.settings.workStartTime);
      return {
        ...prev,
        attendance: {
          ...prev.attendance,
          [key]: {
            userId: currentUser.id,
            date: dateKey,
            type: 'Hadir',
            checkInTime: nowHHMM,
            isLate: late,
            note: note.trim(),
            updatedAt: new Date().toISOString(),
          },
        },
        syncQueue: appendSyncEvent(
          prev.syncQueue,
          'Absen Masuk',
          `${currentUser.name} (${dateKey} · ${nowHHMM})`,
        ),
      };
    });
  };

  const handleClockOut = (dateKey: string, note: string) => {
    if (!currentUser) return;
    // Strict lock: Staff may ONLY clock out for today's real-time date
    if (currentUser.role === 'STAF' && dateKey !== getTodayKey()) return;
    const key = `${currentUser.id}::${dateKey}`;
    setData((prev) => {
      const existing = prev.attendance[key];
      if (!existing || existing.type !== 'Hadir' || existing.checkOutTime) {
        return prev;
      }
      const nowHHMM = getCurrentTimeHHMM();
      return {
        ...prev,
        attendance: {
          ...prev.attendance,
          [key]: {
            ...existing,
            checkOutTime: nowHHMM,
            note: note.trim() || existing.note,
            updatedAt: new Date().toISOString(),
          },
        },
        syncQueue: appendSyncEvent(
          prev.syncQueue,
          'Absen Pulang',
          `${currentUser.name} (${dateKey} · ${nowHHMM})`,
        ),
      };
    });
  };

  const handleMarkAbsence = (
    dateKey: string,
    type: Exclude<AttendanceType, 'Hadir'>,
    note: string,
  ) => {
    if (!currentUser) return;
    // Strict lock: Staff may ONLY log absence for today's real-time date
    if (currentUser.role === 'STAF' && dateKey !== getTodayKey()) return;
    const key = `${currentUser.id}::${dateKey}`;
    setData((prev) => {
      if (prev.attendance[key]) return prev;
      return {
        ...prev,
        attendance: {
          ...prev.attendance,
          [key]: {
            userId: currentUser.id,
            date: dateKey,
            type,
            note: note.trim() || `Keterangan ${type}`,
            updatedAt: new Date().toISOString(),
          },
        },
        syncQueue: appendSyncEvent(
          prev.syncQueue,
          `Absensi ${type}`,
          `${currentUser.name} (${dateKey})`,
        ),
      };
    });
  };

  const handleUpdateAttendanceNote = (dateKey: string, note: string) => {
    if (!currentUser) return;
    // Strict lock: Staff may ONLY edit attendance note for today's real-time date
    if (currentUser.role === 'STAF' && dateKey !== getTodayKey()) return;
    const key = `${currentUser.id}::${dateKey}`;
    setData((prev) => {
      const existing = prev.attendance[key];
      if (!existing) return prev;
      return {
        ...prev,
        attendance: {
          ...prev.attendance,
          [key]: {
            ...existing,
            note: note.trim(),
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const handleCorrectAttendance = (
    payload: DirectorAttendanceCorrectionPayload,
  ) => {
    // ONLY Director (role === 'DIREKTUR') can correct past/any attendance
    if (!currentUser || currentUser.role !== 'DIREKTUR') return;
    const cleanReason = payload.correctionNote.trim();
    if (!cleanReason || !payload.userId || !payload.date) return;

    const key = `${payload.userId}::${payload.date}`;
    setData((prev) => {
      const targetUser = prev.users.find((u) => u.id === payload.userId);
      const nowIso = new Date().toISOString();
      const checkInTime =
        payload.type === 'Hadir'
          ? payload.checkInTime.trim() || undefined
          : undefined;
      const checkOutTime =
        payload.type === 'Hadir'
          ? payload.checkOutTime.trim() || undefined
          : undefined;
      const late =
        payload.type === 'Hadir' && checkInTime
          ? isClockInLate(checkInTime, prev.settings.workStartTime)
          : undefined;

      return {
        ...prev,
        attendance: {
          ...prev.attendance,
          [key]: {
            userId: payload.userId,
            date: payload.date,
            type: payload.type,
            checkInTime,
            checkOutTime,
            isLate: late,
            note: payload.note.trim(),
            updatedAt: nowIso,
            correctedBy: currentUser.id,
            correctedAt: nowIso,
            correctionNote: cleanReason,
          },
        },
        syncQueue: appendSyncEvent(
          prev.syncQueue,
          'Koreksi Absensi',
          `${targetUser?.name ?? payload.userId} (${payload.date} · ${payload.type}) — ${cleanReason}`,
        ),
      };
    });
  };

  const handleToggleRoutine = (dateKey: string, itemId: string) => {
    if (!currentUser) return;
    const key = `${currentUser.id}::${dateKey}`;
    setData((prev) => {
      const existing = prev.routines[key] ?? {
        userId: currentUser.id,
        date: dateKey,
        items: {},
      };
      const prevItem = existing.items[itemId] ?? { checked: false, note: '' };
      return {
        ...prev,
        routines: {
          ...prev.routines,
          [key]: {
            ...existing,
            items: {
              ...existing.items,
              [itemId]: {
                ...prevItem,
                checked: !prevItem.checked,
                updatedAt: new Date().toISOString(),
              },
            },
          },
        },
      };
    });
  };

  const handleUpdateRoutineNote = (
    dateKey: string,
    itemId: string,
    note: string,
  ) => {
    if (!currentUser) return;
    const key = `${currentUser.id}::${dateKey}`;
    setData((prev) => {
      const existing = prev.routines[key] ?? {
        userId: currentUser.id,
        date: dateKey,
        items: {},
      };
      const prevItem = existing.items[itemId] ?? { checked: false, note: '' };
      return {
        ...prev,
        routines: {
          ...prev.routines,
          [key]: {
            ...existing,
            items: {
              ...existing.items,
              [itemId]: {
                ...prevItem,
                note,
                updatedAt: new Date().toISOString(),
              },
            },
          },
        },
      };
    });
  };

  // ==========================================
  // SPECIAL TASK HANDLERS
  // ==========================================
  const handleAddSpecialTask = (
    task: Omit<SpecialTask, 'id' | 'createdAt' | 'status' | 'resultNote'>,
  ) => {
    const newTask: SpecialTask = {
      ...task,
      id: `TSK-${Date.now().toString().slice(-5)}`,
      status: 'PENDING',
      resultNote: '',
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      specialTasks: [newTask, ...prev.specialTasks],
      syncQueue: appendSyncEvent(
        prev.syncQueue,
        'Tugas Khusus Baru',
        `${newTask.title} (${newTask.picId})`,
      ),
    }));
  };

  const handleUpdateSpecialTask = (
    taskId: string,
    patch: Partial<Pick<SpecialTask, 'status' | 'resultNote'>>,
  ) => {
    setData((prev) => {
      let changedStatus = false;
      let taskTitle = '';
      const updated = prev.specialTasks.map((t) => {
        if (t.id !== taskId) return t;
        const nextStatus = patch.status ?? t.status;
        if (patch.status && patch.status !== t.status) {
          changedStatus = true;
          taskTitle = t.title;
        }
        return {
          ...t,
          ...patch,
          completedAt:
            nextStatus === 'SELESAI'
              ? t.completedAt ?? new Date().toISOString()
              : undefined,
        };
      });

      return {
        ...prev,
        specialTasks: updated,
        syncQueue: changedStatus
          ? appendSyncEvent(
              prev.syncQueue,
              `Status Tugas → ${patch.status}`,
              taskTitle,
            )
          : prev.syncQueue,
      };
    });
  };

  const handleDeleteSpecialTask = (taskId: string) => {
    setData((prev) => ({
      ...prev,
      specialTasks: prev.specialTasks.filter((t) => t.id !== taskId),
    }));
  };

  // ==========================================
  // STAFF, PAYROLL & SETTINGS HANDLERS
  // ==========================================
  const handleAddStaff = (
    staff: Pick<
      UserAccount,
      'name' | 'username' | 'position' | 'unit' | 'pin' | 'scopeSummary'
    >,
  ) => {
    setData((prev) => {
      const nextNum = prev.users.length + 1;
      const newId = `USR-${String(nextNum).padStart(3, '0')}`;
      const newUser: UserAccount = {
        ...staff,
        id: newId,
        role: 'STAF',
        active: true,
        kpiWeights: { attendance: 20, routine: 45, special: 35 },
        payroll: {
          baseSalary: 1960000,
          dailyAllowance: 20000,
          mealAllowance: 10000,
          transportAllowance: 10000,
        },
      };
      return {
        ...prev,
        users: [...prev.users, newUser],
        syncQueue: appendSyncEvent(
          prev.syncQueue,
          'Tambah Staf',
          `${newUser.id} · ${newUser.name}`,
        ),
      };
    });
  };

  const handleToggleStaffActive = (userId: string) => {
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, active: !u.active } : u,
      ),
    }));
  };

  const handleUpdateStaffUnit = (userId: string, unit: StaffUnit) => {
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, unit } : u)),
    }));
  };

  const handleResetStaffPin = (userId: string, newPin: string) => {
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, pin: newPin } : u,
      ),
    }));
  };

  const handleUpdateStaffWeights = (
    userId: string,
    kpiWeights: EmployeeKpiWeights,
  ) => {
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, kpiWeights } : u,
      ),
      syncQueue: appendSyncEvent(
        prev.syncQueue,
        'Update Bobot KPI',
        `${userId} (${kpiWeights.attendance}/${kpiWeights.routine}/${kpiWeights.special})`,
      ),
    }));
  };

  const handleUpdateStaffPayroll = (
    userId: string,
    payroll: PayrollProfile,
  ) => {
    if (!canAccessPayroll(currentUser)) return;
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, payroll } : u)),
      syncQueue: appendSyncEvent(
        prev.syncQueue,
        'Update Komponen Gaji',
        `${userId} (GP ${payroll.baseSalary.toLocaleString('id-ID')})`,
      ),
    }));
  };

  const handleUpdatePayrollAdjustment = (
    startDate: string,
    endDate: string,
    userId: string,
    patch: PayrollAdjustmentPatch,
  ) => {
    if (!canAccessPayroll(currentUser)) return;
    const periodKey = `${startDate}__${endDate}`;
    const adjKey = `${periodKey}::${userId}`;
    setData((prev) => {
      const existing = prev.payrollAdjustments[adjKey] ?? {
        jamLembur: 0,
        potonganKasbon: 0,
        piutangPotongan: 0,
        note: '',
        paymentStatus: 'BELUM DIBAYAR' as PayrollPaymentStatus,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        payrollAdjustments: {
          ...prev.payrollAdjustments,
          [adjKey]: {
            ...existing,
            ...patch,
            jamLembur:
              patch.jamLembur !== undefined
                ? Math.max(0, Number(patch.jamLembur) || 0)
                : existing.jamLembur ?? 0,
            potonganKasbon:
              patch.potonganKasbon !== undefined
                ? Math.max(0, Number(patch.potonganKasbon) || 0)
                : existing.potonganKasbon ?? 0,
            piutangPotongan:
              patch.piutangPotongan !== undefined
                ? Math.max(0, Number(patch.piutangPotongan) || 0)
                : existing.piutangPotongan ?? 0,
            updatedAt: new Date().toISOString(),
            updatedBy: currentUser?.id,
          },
        },
      };
    });
  };

  const handleSavePayrollSnapshot = (snapshot: PayrollSnapshot) => {
    if (!canAccessPayroll(currentUser)) return;
    setData((prev) => ({
      ...prev,
      payrollSnapshots: {
        ...prev.payrollSnapshots,
        [snapshot.periodKey]: snapshot,
      },
      syncQueue: appendSyncEvent(
        prev.syncQueue,
        'Snapshot Payroll',
        `Periode ${snapshot.startDate} s/d ${snapshot.endDate}`,
      ),
    }));
  };

  const handleSaveAppsScriptUrl = (url: string) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, appsScriptUrl: url },
    }));
  };

  const handleSaveWorkHours = (workStartTime: string, workEndTime: string) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, workStartTime, workEndTime },
      syncQueue: appendSyncEvent(
        prev.syncQueue,
        'Update Jam Kerja',
        `${workStartTime} - ${workEndTime} WIB`,
      ),
    }));
  };

  const handleAddHoliday = (entry: HolidayEntry) => {
    setData((prev) => {
      const filtered = prev.settings.holidays.filter(
        (h) => h.date !== entry.date,
      );
      return {
        ...prev,
        settings: {
          ...prev.settings,
          holidays: [...filtered, entry].sort((a, b) =>
            a.date < b.date ? -1 : 1,
          ),
        },
      };
    });
  };

  const handleRemoveHoliday = (date: string) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        holidays: prev.settings.holidays.filter((h) => h.date !== date),
      },
    }));
  };

  const handleResetSeed = () => {
    const fresh = createSeedData(APPS_SCRIPT_URL);
    setData(fresh);
    setDirectorKeys({
      daily: getTodayKey(),
      weekly: getCurrentSaturdayKey(),
      monthly: getCurrentMonthKey(),
    });
    setTeamDate(getTodayKey());
    setShowSyncBanner(false);
  };

  // ==========================================
  // DIRECTOR 3-CADENCE KPI HANDLERS
  // ==========================================
  const activeDirectorKey = directorKeys[directorPeriod];
  const activeDirectorRecord = data.records[directorPeriod][activeDirectorKey];
  const directorSummary = useMemo(
    () => computePeriodSummary(directorPeriod, activeDirectorRecord),
    [directorPeriod, activeDirectorRecord],
  );

  const handleToggleDirectorItem = (itemId: string) => {
    setData((prev) => {
      const periodMap = prev.records[directorPeriod];
      const existing = periodMap[activeDirectorKey] ?? {
        period: directorPeriod,
        key: activeDirectorKey,
        items: {},
      };
      const prevItem = existing.items[itemId] ?? { checked: false, note: '' };
      return {
        ...prev,
        records: {
          ...prev.records,
          [directorPeriod]: {
            ...periodMap,
            [activeDirectorKey]: {
              ...existing,
              items: {
                ...existing.items,
                [itemId]: {
                  ...prevItem,
                  checked: !prevItem.checked,
                  updatedAt: new Date().toISOString(),
                },
              },
            },
          },
        },
      };
    });
  };

  const handleUpdateDirectorNote = (itemId: string, note: string) => {
    setData((prev) => {
      const periodMap = prev.records[directorPeriod];
      const existing = periodMap[activeDirectorKey] ?? {
        period: directorPeriod,
        key: activeDirectorKey,
        items: {},
      };
      const prevItem = existing.items[itemId] ?? { checked: false, note: '' };
      return {
        ...prev,
        records: {
          ...prev.records,
          [directorPeriod]: {
            ...periodMap,
            [activeDirectorKey]: {
              ...existing,
              items: {
                ...existing.items,
                [itemId]: {
                  ...prevItem,
                  note,
                  updatedAt: new Date().toISOString(),
                },
              },
            },
          },
        },
      };
    });
  };

  const handleSaveDirectorSnapshot = () => {
    setData((prev) => {
      const periodMap = prev.records[directorPeriod];
      const existing = periodMap[activeDirectorKey] ?? {
        period: directorPeriod,
        key: activeDirectorKey,
        items: {},
      };
      const sum = computePeriodSummary(directorPeriod, existing);
      return {
        ...prev,
        records: {
          ...prev.records,
          [directorPeriod]: {
            ...periodMap,
            [activeDirectorKey]: {
              ...existing,
              snapshotAt: new Date().toISOString(),
              snapshotScore: sum.totalScore,
            },
          },
        },
        syncQueue: appendSyncEvent(
          prev.syncQueue,
          'Snapshot KPI Direktur',
          `${directorPeriod} ${activeDirectorKey} (${sum.totalScore}/100)`,
        ),
      };
    });
  };

  const handleUnlockDirectorSnapshot = () => {
    setData((prev) => {
      const periodMap = prev.records[directorPeriod];
      const existing = periodMap[activeDirectorKey];
      if (!existing) return prev;
      const { snapshotAt: _sa, snapshotScore: _ss, ...rest } = existing;
      return {
        ...prev,
        records: {
          ...prev.records,
          [directorPeriod]: {
            ...periodMap,
            [activeDirectorKey]: rest,
          },
        },
      };
    });
  };

  // ==========================================
  // RENDER LOGIN WHEN UNAUTHENTICATED
  // ==========================================
  if (!currentUser) {
    return <LoginView users={data.users} onLogin={handleLogin} />;
  }

  const isDirector = currentUser.role === 'DIREKTUR';
  const hasPayrollAccess = canAccessPayroll(currentUser);
  const pendingQueueCount = data.syncQueue.length;

  const directorNavItems: Array<{
    id: DirectorTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'team', label: 'Ringkasan Tim', shortLabel: 'Tim', icon: Users },
    { id: 'assign', label: 'Beri Tugas', shortLabel: 'Tugas', icon: Send },
    {
      id: 'director_kpi',
      label: 'KPI Direktur',
      shortLabel: 'KPI',
      icon: ClipboardCheck,
    },
    {
      id: 'payroll',
      label: 'Slip Gaji & Payroll',
      shortLabel: 'Payroll',
      icon: Wallet,
    },
    {
      id: 'history_settings',
      label: 'Riwayat & Pengaturan',
      shortLabel: 'Riwayat',
      icon: Settings,
    },
  ];

  // Strict RBAC: Payroll tab is ONLY added for Finance (USR-004 Khanistya); never shown to Naya, Riki, or Ceu Anah
  const employeeNavItems: Array<{
    id: EmployeeTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'workspace',
      label: 'Absensi & Tugas',
      shortLabel: 'Tugas',
      icon: ClipboardList,
    },
    {
      id: 'history',
      label: 'Riwayat KPI',
      shortLabel: 'Riwayat',
      icon: History,
    },
    ...(hasPayrollAccess
      ? [
          {
            id: 'payroll' as EmployeeTab,
            label: 'Slip Gaji & Payroll',
            shortLabel: 'Payroll',
            icon: Wallet,
          },
        ]
      : []),
    { id: 'profile', label: 'Profil', shortLabel: 'Profil', icon: User },
  ];

  return (
    <div className="min-h-screen text-[#0D213A] flex flex-col pb-24 lg:pb-6">
      <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 lg:px-9 pt-3 sm:pt-5 flex-1 flex flex-col gap-4">
        {/* Variation 5 Floating Glassmorphic Executive Top Bar */}
        <header className="no-print sticky top-3 z-30 bg-white/95 backdrop-blur-md border border-[#D8E5F3] rounded-[18px] px-4 sm:px-6 py-3 shadow-[0_4px_12px_rgba(13,33,58,0.04)] flex items-center justify-between gap-4">
          {/* Zone 1: Brand Identity with Royal Blue Icon Badge */}
          <div className="flex items-center gap-3.5 min-w-0 shrink-0">
            <BrandLogo size="md" />
            <div className="min-w-0">
              <h1 className="text-[15px] sm:text-[18px] font-bold tracking-[-0.01em] text-[#0D213A] leading-tight whitespace-nowrap truncate">
                Elanor Command &amp; KPI
              </h1>
              <p className="hidden sm:block text-[11px] font-mono-num text-[#566D8B] tracking-[0.02em] mt-0.5 whitespace-nowrap">
                Elanor Diraya · Elanor Photostudio
              </p>
            </div>
          </div>

          {/* Zone 2: Desktop Segmented Primary Navigation */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center gap-1.5 bg-[#E9F1FB] p-1.5 rounded-[14px] border border-[#BCD5F5]"
          >
            {isDirector
              ? directorNavItems.map((item) => {
                  const active = directorTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setDirectorTab(item.id)}
                      className={`h-9 px-4 text-xs rounded-[10px] transition-all whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-[#1565D8] font-bold shadow-[0_3px_8px_rgba(21,101,216,0.15)]'
                          : 'text-[#566D8B] font-semibold hover:text-[#0D213A]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })
              : employeeNavItems.map((item) => {
                  const active = employeeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setEmployeeTab(item.id)}
                      className={`h-9 px-4 text-xs rounded-[10px] transition-all whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-[#1565D8] font-bold shadow-[0_3px_8px_rgba(21,101,216,0.15)]'
                          : 'text-[#566D8B] font-semibold hover:text-[#0D213A]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
          </nav>

          {/* Zone 3: User Meta + Non-Blocking Sync + Logout */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden xl:block text-xs text-[#566D8B] text-right whitespace-nowrap pr-3 border-r-[1.5px] border-[#D8E5F3]">
              <strong className="font-bold text-[#0D213A]">
                {currentUser.name}
              </strong>{' '}
              · {isDirector ? 'Direktur' : `Unit ${currentUser.unit}`}
            </div>

            <PWAInstallButton variant="header" />

            <button
              type="button"
              onClick={() => handleSync()}
              disabled={syncFeedback.status === 'testing'}
              title="Sync / Test Koneksi Google Apps Script"
              className="h-9 sm:h-10 px-3.5 sm:px-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#1565D8] bg-[#E8F1FC] border-[1.5px] border-[#BCD5F5] hover:bg-[#DCE9FA] rounded-[10px] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${
                  syncFeedback.status === 'testing' ? 'animate-spin' : ''
                }`}
              />
              <span>Sync</span>
              {pendingQueueCount > 0 && (
                <span className="font-mono-num text-[11px]">
                  ({pendingQueueCount})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Keluar dari akun"
              aria-label="Keluar dari akun"
              className="h-9 sm:h-10 w-9 sm:w-auto sm:px-3.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#566D8B] hover:text-rose-700 bg-white border-[1.5px] border-[#D8E5F3] hover:border-rose-200 hover:bg-rose-50 rounded-[10px] transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        {/* Main Content Workspace */}
        <main className="flex-1 space-y-4">
          {/* Non-blocking Sync Status Banner */}
          {showSyncBanner && syncFeedback.status !== 'idle' && (
            <div
              role="status"
              className={`no-print p-3.5 rounded-[14px] border flex items-start justify-between gap-3 text-xs sm:text-sm ${
                syncFeedback.status === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : syncFeedback.status === 'empty'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : syncFeedback.status === 'error'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-white border-[#D8E5F3] text-[#0D213A]'
              }`}
            >
              <div className="flex items-start gap-2.5">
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
              <button
                type="button"
                onClick={() => setShowSyncBanner(false)}
                aria-label="Tutup status sinkronisasi"
                className="p-1 opacity-70 hover:opacity-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ROLE: DIREKTUR VIEWS */}
          {isDirector && directorTab === 'team' && (
            <DirectorTeamView
              data={data}
              activeDate={teamDate}
              onChangeDate={setTeamDate}
              onQuickAssignTask={(picId) => {
                setPreselectedPicId(picId);
                setDirectorTab('assign');
              }}
              onCorrectAttendance={handleCorrectAttendance}
            />
          )}

          {isDirector && directorTab === 'assign' && (
            <DirectorAssignTaskView
              data={data}
              directorId={currentUser.id}
              preselectedPicId={preselectedPicId}
              onAddSpecialTask={handleAddSpecialTask}
              onUpdateSpecialTask={handleUpdateSpecialTask}
              onDeleteSpecialTask={handleDeleteSpecialTask}
            />
          )}

          {isDirector && directorTab === 'director_kpi' && (
            <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] xl:grid-cols-[420px_1fr] gap-5 items-start">
              <KpiHeaderStrip
                periodMode={directorPeriod}
                onChangePeriodMode={(mode) => {
                  setDirectorPeriod(mode);
                  setPillarFilter('all');
                }}
                activeKey={activeDirectorKey}
                onChangeKey={(key) =>
                  setDirectorKeys((prev) => ({ ...prev, [directorPeriod]: key }))
                }
                record={activeDirectorRecord}
                summary={directorSummary}
                holidays={data.settings.holidays}
                activePillarFilter={pillarFilter}
                onSelectPillar={(p) =>
                  setPillarFilter((cur) => (cur === p ? 'all' : p))
                }
                onSaveSnapshot={handleSaveDirectorSnapshot}
                onUnlockSnapshot={handleUnlockDirectorSnapshot}
              />

              <ChecklistView
                periodMode={directorPeriod}
                record={activeDirectorRecord}
                summary={directorSummary}
                pillarFilter={pillarFilter}
                onChangePillarFilter={setPillarFilter}
                onToggleItem={handleToggleDirectorItem}
                onUpdateNote={handleUpdateDirectorNote}
              />
            </div>
          )}

          {isDirector && directorTab === 'payroll' && (
            <PayrollSlipPanel
              currentUser={currentUser}
              data={data}
              onUpdateStaffPayroll={handleUpdateStaffPayroll}
              onUpdateAdjustment={handleUpdatePayrollAdjustment}
              onSavePayrollSnapshot={handleSavePayrollSnapshot}
            />
          )}

          {isDirector && directorTab === 'history_settings' && (
            <HistorySettingsView
              data={data}
              initialDirectorPeriod={directorPeriod}
              syncFeedback={syncFeedback}
              onJumpToDirectorPeriod={(period, key) => {
                setDirectorPeriod(period);
                setDirectorKeys((prev) => ({ ...prev, [period]: key }));
                setPillarFilter('all');
                setDirectorTab('director_kpi');
              }}
              onSaveAppsScriptUrl={handleSaveAppsScriptUrl}
              onTestSync={handleSync}
              onClearSyncQueue={handleClearSyncQueue}
              onSaveWorkHours={handleSaveWorkHours}
              onUpdateStaffWeights={handleUpdateStaffWeights}
              onAddHoliday={handleAddHoliday}
              onRemoveHoliday={handleRemoveHoliday}
              onAddStaff={handleAddStaff}
              onToggleStaffActive={handleToggleStaffActive}
              onUpdateStaffUnit={handleUpdateStaffUnit}
              onResetStaffPin={handleResetStaffPin}
              onImportData={(next) => setData(next)}
              onResetSeed={handleResetSeed}
            />
          )}

          {/* ROLE: STAF VIEWS (Attendance strictly locked to today; Payroll only for Finance USR-004) */}
          {!isDirector && employeeTab === 'workspace' && (
            <EmployeeWorkspaceView
              user={currentUser}
              data={data}
              activeDate={getTodayKey()}
              onClockIn={handleClockIn}
              onClockOut={handleClockOut}
              onMarkAbsence={handleMarkAbsence}
              onUpdateAttendanceNote={handleUpdateAttendanceNote}
              onToggleRoutine={handleToggleRoutine}
              onUpdateRoutineNote={handleUpdateRoutineNote}
              onUpdateSpecialTask={handleUpdateSpecialTask}
            />
          )}

          {!isDirector && employeeTab === 'history' && (
            <EmployeeHistoryView user={currentUser} data={data} />
          )}

          {!isDirector && employeeTab === 'payroll' && hasPayrollAccess && (
            <PayrollSlipPanel
              currentUser={currentUser}
              data={data}
              onUpdateStaffPayroll={handleUpdateStaffPayroll}
              onUpdateAdjustment={handleUpdatePayrollAdjustment}
              onSavePayrollSnapshot={handleSavePayrollSnapshot}
            />
          )}

          {!isDirector && employeeTab === 'profile' && (
            <EmployeeProfileView
              user={currentUser}
              onChangeOwnPin={(newPin) =>
                handleResetStaffPin(currentUser.id, newPin)
              }
              onLogout={handleLogout}
            />
          )}
        </main>

        {/* Variation 5 Floating White Footer */}
        <footer className="no-print hidden sm:flex items-center justify-between gap-4 bg-white/95 border border-[#D8E5F3] rounded-[14px] px-6 py-3 shadow-[0_4px_12px_rgba(13,33,58,0.04)] text-xs font-medium text-[#566D8B]">
          <span>
            Elanor Diraya &amp; Elanor Photostudio ·{' '}
            {isDirector
              ? 'Dashboard Direktur'
              : `${currentUser.id} · Unit ${currentUser.unit}`}
          </span>
          <span className="font-mono-num font-semibold text-[#1565D8]">
            localStorage · 7-Tab Sheets Sync · {new Date().getFullYear()}
          </span>
        </footer>
      </div>

      {/* Mobile & Tablet Bottom Tab Navigation */}
      <nav
        aria-label="Navigasi Bawah"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#D8E5F3] px-2 py-1.5 shadow-[0_-4px_16px_rgba(13,33,58,0.05)]"
      >
        <div
          className={`grid gap-1 max-w-xl mx-auto ${
            isDirector
              ? 'grid-cols-5'
              : hasPayrollAccess
                ? 'grid-cols-4'
                : 'grid-cols-3'
          }`}
        >
          {isDirector
            ? directorNavItems.map((item) => {
                const active = directorTab === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDirectorTab(item.id)}
                    className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-[10px] text-[11px] font-semibold transition-colors ${
                      active
                        ? 'text-[#1565D8] bg-[#E8F1FC] font-bold'
                        : 'text-[#566D8B] hover:text-[#0D213A]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="truncate">{item.shortLabel}</span>
                  </button>
                );
              })
            : employeeNavItems.map((item) => {
                const active = employeeTab === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setEmployeeTab(item.id)}
                    className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-[10px] text-[11px] font-semibold transition-colors ${
                      active
                        ? 'text-[#1565D8] bg-[#E8F1FC] font-bold'
                        : 'text-[#566D8B] hover:text-[#0D213A]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="truncate">{item.shortLabel}</span>
                  </button>
                );
              })}
        </div>
      </nav>
    </div>
  );
}

export default App;
