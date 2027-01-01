import {
  ALL_ROUTINE_MASTER_TEMPLATES,
  DAILY_ITEMS,
  DAILY_SUBGROUPS,
  MIN_NOTES_BY_PERIOD,
  createSeedData,
  formatLocalDateKey,
  formatMonthKey,
  formatPoints,
  formatRupiah,
  getItemsForPeriod,
  getRoutineTemplatesForUser,
  getSaturdayKeyForDate,
  roundPoints,
  shiftDateKey,
} from '../data/kpiTemplate';
import {
  AppData,
  ChecklistItemTemplate,
  EffectiveMonthlyDate,
  HolidayEntry,
  KpiCategory,
  PayrollCalculationRow,
  PeriodItemState,
  PeriodMode,
  PeriodRecord,
  PillarId,
  SpecialTask,
  SyncFeedback,
  UserAccount,
} from '../types';

export const STORAGE_KEY = 'elanor_command_kpi_v4';
export const SESSION_KEY = 'elanor_command_session_v4';

const ID_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const ID_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];
const ID_MONTHS_LONG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function canAccessPayroll(user: UserAccount | null): boolean {
  if (!user) return false;
  return (
    user.role === 'DIREKTUR' ||
    user.id === 'USR-004' ||
    user.position.toLowerCase().includes('finance')
  );
}

export function getTodayKey(): string {
  return formatLocalDateKey(new Date());
}

export function getFirstDayOfCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
}

export function getCurrentSaturdayKey(): string {
  return getSaturdayKeyForDate(getTodayKey());
}

export function getCurrentMonthKey(): string {
  return formatMonthKey(new Date());
}

export function getCurrentTimeHHMM(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function isClockInLate(checkInHHMM: string, workStartHHMM: string): boolean {
  const [ch, cm] = checkInHHMM.split(':').map(Number);
  const [wh, wm] = workStartHHMM.split(':').map(Number);
  if (Number.isNaN(ch) || Number.isNaN(wh)) return false;
  return ch * 60 + (cm || 0) > wh * 60 + (wm || 0);
}

export function isSundayDate(dateKey: string): boolean {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return false;
  return new Date(y, m - 1, d).getDay() === 0;
}

export function formatDateLongID(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(y, m - 1, d);
  return `${ID_DAYS[dt.getDay()]}, ${d} ${ID_MONTHS_LONG[m - 1]} ${y}`;
}

export function formatDateMediumID(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return `${d} ${ID_MONTHS[m - 1]} ${y}`;
}

export function formatDateShortID(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return `${d} ${ID_MONTHS[m - 1]}`;
}

export function formatMonthLongID(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return `${ID_MONTHS_LONG[m - 1]} ${y}`;
}

export function formatMonthShortID(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return `${ID_MONTHS[m - 1]} ${String(y).slice(-2)}`;
}

export function formatWeekRangeID(saturdayKey: string): string {
  const mondayKey = shiftDateKey(saturdayKey, -5);
  return `${formatDateShortID(mondayKey)} – ${formatDateMediumID(saturdayKey)}`;
}

export function getEffectiveMonthlyDate(
  monthKey: string,
  holidays: HolidayEntry[],
): EffectiveMonthlyDate {
  const [y, m] = monthKey.split('-').map(Number);
  const baseDate = `${y}-${String(m).padStart(2, '0')}-25`;
  const holidayMap = new Map(holidays.map((h) => [h.date, h.label || 'Libur']));

  let cursor = baseDate;
  const reasons: string[] = [];

  for (let guard = 0; guard < 10; guard++) {
    const isSun = isSundayDate(cursor);
    const holidayLabel = holidayMap.get(cursor);
    if (!isSun && !holidayLabel) break;

    if (isSun && holidayLabel) {
      reasons.push(`${formatDateShortID(cursor)} (Minggu & ${holidayLabel})`);
    } else if (isSun) {
      reasons.push(`${formatDateShortID(cursor)} (Minggu)`);
    } else if (holidayLabel) {
      reasons.push(`${formatDateShortID(cursor)} (${holidayLabel})`);
    }
    cursor = shiftDateKey(cursor, 1);
  }

  return {
    baseDate,
    effectiveDate: cursor,
    shifted: cursor !== baseDate,
    reasons,
  };
}

export function loadAppData(defaultAppsScriptUrl: string): AppData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData(defaultAppsScriptUrl);
      saveAppData(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.users) ||
      !parsed.records
    ) {
      const seed = createSeedData(defaultAppsScriptUrl);
      saveAppData(seed);
      return seed;
    }
    return {
      version: parsed.version ?? 8,
      users: parsed.users,
      attendance: parsed.attendance ?? {},
      routines: parsed.routines ?? {},
      specialTasks: Array.isArray(parsed.specialTasks) ? parsed.specialTasks : [],
      records: {
        daily: parsed.records.daily ?? {},
        weekly: parsed.records.weekly ?? {},
        monthly: parsed.records.monthly ?? {},
      },
      payrollAdjustments: parsed.payrollAdjustments ?? {},
      payrollSnapshots: parsed.payrollSnapshots ?? {},
      syncQueue: Array.isArray(parsed.syncQueue) ? parsed.syncQueue : [],
      settings: {
        appsScriptUrl:
          typeof parsed.settings?.appsScriptUrl === 'string'
            ? parsed.settings.appsScriptUrl
            : defaultAppsScriptUrl,
        holidays: Array.isArray(parsed.settings?.holidays)
          ? parsed.settings.holidays
          : [],
        workStartTime: parsed.settings?.workStartTime || '08:00',
        workEndTime: parsed.settings?.workEndTime || '17:00',
        lastSyncedAt: parsed.settings?.lastSyncedAt,
      },
    };
  } catch {
    const seed = createSeedData(defaultAppsScriptUrl);
    saveAppData(seed);
    return seed;
  }
}

export function saveAppData(data: AppData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedSessionUserId(): string | null {
  try {
    return window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveSessionUserId(userId: string | null): void {
  try {
    if (userId) window.localStorage.setItem(SESSION_KEY, userId);
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

// ==========================================
// EMPLOYEE KPI, ATTENDANCE & SLIP GAJI PAYROLL
// ==========================================

export function getEmployeeTasksSplit(
  userId: string,
  dateKey: string,
  allTasks: SpecialTask[],
) {
  const seen = new Set<string>();
  const mine = allTasks.filter((t) => {
    if (t.picId !== userId || seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });

  const carryOver = mine
    .filter((t) => t.dueDate < dateKey && t.status !== 'SELESAI')
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));

  const dueToday = mine
    .filter((t) => t.dueDate === dateKey)
    .sort(
      (a, b) =>
        (a.status === 'SELESAI' ? 1 : -1) - (b.status === 'SELESAI' ? 1 : -1),
    );

  const upcoming = mine
    .filter((t) => t.dueDate > dateKey && t.status !== 'SELESAI')
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));

  const completedEarlier = mine
    .filter((t) => t.dueDate < dateKey && t.status === 'SELESAI')
    .sort((a, b) => (a.dueDate < b.dueDate ? 1 : -1));

  return { carryOver, dueToday, upcoming, completedEarlier };
}

export interface EmployeeDailyKpiBreakdown {
  totalScore: number;
  attendanceScore: number;
  attendanceMax: number;
  routineScore: number;
  routineMax: number;
  specialScore: number;
  specialMax: number;
  routineDone: number;
  routineTotal: number;
  routineEarnedPts: number;
  routineMaxPts: number;
  specialDone: number;
  specialTotal: number;
  carryOverCount: number;
  adjustedNoSpecial: boolean;
}

export function computeEmployeeDailyKpi(
  user: UserAccount,
  dateKey: string,
  data: AppData,
): EmployeeDailyKpiBreakdown {
  const weights = user.kpiWeights ?? { attendance: 20, routine: 45, special: 35 };
  const attRec = data.attendance[`${user.id}::${dateKey}`];
  const routineRec = data.routines[`${user.id}::${dateKey}`];
  const templates = getRoutineTemplatesForUser(user);

  let attRatio = 0;
  if (attRec) {
    if (attRec.type === 'Hadir') {
      attRatio = attRec.isLate ? 0.7 : 1;
    } else {
      attRatio = 0.5;
    }
  }

  const routineTotal = templates.length;
  const routineDone = templates.filter(
    (tpl) => Boolean(routineRec?.items?.[tpl.id]?.checked),
  ).length;
  const routineMaxPts = templates.reduce(
    (acc, tpl) => acc + Math.max(1, tpl.points),
    0,
  );
  const routineEarnedPts = templates
    .filter((tpl) => Boolean(routineRec?.items?.[tpl.id]?.checked))
    .reduce((acc, tpl) => acc + Math.max(1, tpl.points), 0);
  const routineRatio = routineMaxPts > 0 ? routineEarnedPts / routineMaxPts : 0;

  const { carryOver, dueToday } = getEmployeeTasksSplit(
    user.id,
    dateKey,
    data.specialTasks,
  );
  const activeSpecial = [...carryOver, ...dueToday];
  const specialTotal = activeSpecial.length;
  const specialDone = activeSpecial.filter((t) => t.status === 'SELESAI').length;

  let attMax = weights.attendance;
  let routineMax = weights.routine;
  let specialMax = weights.special;
  let adjustedNoSpecial = false;

  let specialRatio = 0;
  if (specialTotal > 0) {
    const totalPts = activeSpecial.reduce(
      (acc, t) => acc + Math.max(1, t.points),
      0,
    );
    const earnedPts = activeSpecial
      .filter((t) => t.status === 'SELESAI')
      .reduce((acc, t) => acc + Math.max(1, t.points), 0);
    specialRatio = totalPts > 0 ? earnedPts / totalPts : 0;
  } else {
    adjustedNoSpecial = true;
    const base = weights.attendance + weights.routine;
    const targetSum = weights.attendance + weights.routine + weights.special;
    if (base > 0) {
      attMax = roundPoints((weights.attendance / base) * targetSum);
      routineMax = roundPoints(targetSum - attMax);
    }
    specialMax = 0;
  }

  const attendanceScore = roundPoints(attRatio * attMax);
  const routineScore = roundPoints(routineRatio * routineMax);
  const specialScore = roundPoints(specialRatio * specialMax);
  const totalScore = Math.min(
    100,
    roundPoints(attendanceScore + routineScore + specialScore),
  );

  return {
    totalScore,
    attendanceScore,
    attendanceMax: attMax,
    routineScore,
    routineMax,
    specialScore,
    specialMax,
    routineDone,
    routineTotal,
    routineEarnedPts,
    routineMaxPts,
    specialDone,
    specialTotal,
    carryOverCount: carryOver.length,
    adjustedNoSpecial,
  };
}

export interface MonthlyAttendanceStats {
  hadirTepat: number;
  hadirTerlambat: number;
  izin: number;
  sakit: number;
  totalLogged: number;
}

export function computeMonthlyAttendanceStats(
  userId: string,
  monthKey: string,
  data: AppData,
): MonthlyAttendanceStats {
  const stats: MonthlyAttendanceStats = {
    hadirTepat: 0,
    hadirTerlambat: 0,
    izin: 0,
    sakit: 0,
    totalLogged: 0,
  };

  for (const rec of Object.values(data.attendance)) {
    if (rec.userId !== userId || !rec.date.startsWith(monthKey)) continue;
    stats.totalLogged += 1;
    if (rec.type === 'Hadir') {
      if (rec.isLate) stats.hadirTerlambat += 1;
      else stats.hadirTepat += 1;
    } else if (rec.type === 'Izin') {
      stats.izin += 1;
    } else if (rec.type === 'Sakit') {
      stats.sakit += 1;
    }
  }

  return stats;
}

/**
 * Counts days where employee status is 'Hadir' within [startDate, endDate] inclusive.
 */
export function countPresentDaysInRange(
  userId: string,
  startDate: string,
  endDate: string,
  data: AppData,
): number {
  let count = 0;
  for (const rec of Object.values(data.attendance)) {
    if (rec.userId !== userId) continue;
    if (rec.date >= startDate && rec.date <= endDate && rec.type === 'Hadir') {
      count += 1;
    }
  }
  return count;
}

export const STANDARD_MONTHLY_WORK_HOURS = 208; // 26 hari × 8 jam

/**
 * Tarif Lembur per Jam:
 * Math.ceil((gaji_pokok / 208) / 1000) * 1000
 */
export function computeOvertimeHourlyRate(baseSalary: number): number {
  if (!Number.isFinite(baseSalary) || baseSalary <= 0) return 0;
  return Math.ceil(baseSalary / STANDARD_MONTHLY_WORK_HOURS / 1000) * 1000;
}

/**
 * Automatic Slip Gaji & Payroll formula aligned with Google Sheets PAYROLL tab:
 * - Total Tunjangan = (tunjangan_harian + tunjangan_makan + tunjangan_transport) * hadir_hari
 * - Tarif Lembur / Jam = Math.ceil((gaji_pokok / 208) / 1000) * 1000
 * - Gaji Lembur = Math.round(jam_lembur * tarif_lembur_jam)
 * - Gaji Kotor = gaji_pokok + Total Tunjangan + gaji_lembur
 * - Total Potongan = potongan_kasbon + piutang_potongan
 * - Gaji Bersih (THP) = Gaji Kotor - Total Potongan
 */
export function computePayrollForRange(
  user: UserAccount,
  startDate: string,
  endDate: string,
  data: AppData,
): PayrollCalculationRow {
  const hadirHari = countPresentDaysInRange(user.id, startDate, endDate, data);
  const adjKey = `${startDate}__${endDate}::${user.id}`;
  const adj = data.payrollAdjustments[adjKey];

  const baseSalary = user.payroll?.baseSalary ?? 0;
  const dailyRate = user.payroll?.dailyAllowance ?? 20000;
  const mealRate = user.payroll?.mealAllowance ?? 10000;
  const transportRate = user.payroll?.transportAllowance ?? 10000;

  const totalDailyAllowance = dailyRate * hadirHari;
  const totalMealAllowance = mealRate * hadirHari;
  const totalTransportAllowance = transportRate * hadirHari;
  const totalAllowance =
    (dailyRate + mealRate + transportRate) * hadirHari;

  const jamLembur = Math.max(0, Number(adj?.jamLembur ?? 0) || 0);
  const overtimeHourlyRate = computeOvertimeHourlyRate(baseSalary);
  const overtimePay = Math.round(jamLembur * overtimeHourlyRate);

  const grossSalary = baseSalary + totalAllowance + overtimePay;
  const potonganKasbon = Math.max(0, Number(adj?.potonganKasbon ?? 0) || 0);
  const piutangPotongan = Math.max(0, Number(adj?.piutangPotongan ?? 0) || 0);
  const totalDeductions = potonganKasbon + piutangPotongan;
  const netSalary = Math.max(0, grossSalary - totalDeductions);
  const payrollNote = adj?.note ?? '';
  const paymentStatus = adj?.paymentStatus ?? 'BELUM DIBAYAR';

  return {
    userId: user.id,
    name: user.name,
    position: user.position,
    unit: user.unit,
    startDate,
    endDate,
    hadirHari,
    baseSalary,
    dailyAllowanceRate: dailyRate,
    mealAllowanceRate: mealRate,
    transportAllowanceRate: transportRate,
    totalDailyAllowance,
    totalMealAllowance,
    totalTransportAllowance,
    totalAllowance,
    jamLembur,
    overtimeHourlyRate,
    overtimePay,
    grossSalary,
    potonganKasbon,
    piutangPotongan,
    totalDeductions,
    netSalary,
    payrollNote,
    paymentStatus,
  };
}

// ==========================================
// DIRECTOR 3-CADENCE KPI CALCULATIONS
// ==========================================

export interface ItemGateStatus {
  checked: boolean;
  trimmedLength: number;
  minNotes: number;
  requiresMinNotes: boolean;
  meetsNoteGate: boolean;
  qualified: boolean;
  blockedByNote: boolean;
}

export function evaluateItemGate(
  item: ChecklistItemTemplate,
  state: PeriodItemState | undefined,
): ItemGateStatus {
  const checked = Boolean(state?.checked);
  const trimmedLength = (state?.note ?? '').trim().length;
  const requiresMinNotes = Boolean(item.requiresMinNotes);
  const minNotes = requiresMinNotes ? MIN_NOTES_BY_PERIOD[item.period] : 0;
  const meetsNoteGate = !requiresMinNotes || trimmedLength >= minNotes;
  const qualified = checked && meetsNoteGate;
  const blockedByNote = checked && !meetsNoteGate;

  return {
    checked,
    trimmedLength,
    minNotes,
    requiresMinNotes,
    meetsNoteGate,
    qualified,
    blockedByNote,
  };
}

export interface PeriodSummary {
  totalScore: number;
  maxScore: number;
  completedCount: number;
  totalItems: number;
  notesCount: number;
  blockedByNoteCount: number;
  pillars: Record<
    PillarId,
    { score: number; maxScore: number; completedCount: number; totalItems: number }
  >;
  subgroups: Record<
    string,
    { completedCount: number; totalItems: number; score: number; maxScore: number }
  >;
}

export function computePeriodSummary(
  period: PeriodMode,
  record: PeriodRecord | undefined,
): PeriodSummary {
  const items = getItemsForPeriod(period);

  const pillars: PeriodSummary['pillars'] = {
    p1: { score: 0, maxScore: 0, completedCount: 0, totalItems: 0 },
    p2: { score: 0, maxScore: 0, completedCount: 0, totalItems: 0 },
    p3: { score: 0, maxScore: 0, completedCount: 0, totalItems: 0 },
    p4: { score: 0, maxScore: 0, completedCount: 0, totalItems: 0 },
  };
  const subgroups: PeriodSummary['subgroups'] = {};
  for (const sg of DAILY_SUBGROUPS) {
    subgroups[sg.id] = { completedCount: 0, totalItems: 0, score: 0, maxScore: 0 };
  }

  let totalScore = 0;
  let maxScore = 0;
  let completedCount = 0;
  let notesCount = 0;
  let blockedByNoteCount = 0;

  for (const item of items) {
    const st = record?.items?.[item.id];
    const gate = evaluateItemGate(item, st);

    maxScore += item.points;
    if (item.pillarId) {
      pillars[item.pillarId].maxScore += item.points;
      pillars[item.pillarId].totalItems += 1;
    }
    if (item.subgroupId && subgroups[item.subgroupId]) {
      subgroups[item.subgroupId].maxScore += item.points;
      subgroups[item.subgroupId].totalItems += 1;
    }

    if (gate.qualified) {
      totalScore += item.points;
      completedCount += 1;
      if (item.pillarId) {
        pillars[item.pillarId].score += item.points;
        pillars[item.pillarId].completedCount += 1;
      }
      if (item.subgroupId && subgroups[item.subgroupId]) {
        subgroups[item.subgroupId].score += item.points;
        subgroups[item.subgroupId].completedCount += 1;
      }
    }

    if (gate.blockedByNote) blockedByNoteCount += 1;
    if (gate.trimmedLength > 0) notesCount += 1;
  }

  for (const pid of ['p1', 'p2', 'p3', 'p4'] as PillarId[]) {
    pillars[pid].score = roundPoints(pillars[pid].score);
    pillars[pid].maxScore = roundPoints(pillars[pid].maxScore);
  }
  for (const sg of DAILY_SUBGROUPS) {
    subgroups[sg.id].score = roundPoints(subgroups[sg.id].score);
    subgroups[sg.id].maxScore = roundPoints(subgroups[sg.id].maxScore);
  }

  return {
    totalScore: roundPoints(totalScore),
    maxScore: roundPoints(maxScore),
    completedCount,
    totalItems: items.length,
    notesCount,
    blockedByNoteCount,
    pillars,
    subgroups,
  };
}

// Light executive semantic categories (>= 90 Optimal, 75-89 Cukup, < 75 Perlu Perhatian)
export function getKpiCategory(score: number): KpiCategory {
  if (score >= 90) {
    return {
      label: 'Optimal',
      textClass: 'text-emerald-700',
      bgClass: 'bg-emerald-50',
      borderClass: 'border-emerald-200',
      hex: '#059669',
    };
  }
  if (score >= 75) {
    return {
      label: 'Cukup',
      textClass: 'text-amber-700',
      bgClass: 'bg-amber-50',
      borderClass: 'border-amber-200',
      hex: '#D97706',
    };
  }
  return {
    label: 'Perlu Perhatian',
    textClass: 'text-rose-700',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
    hex: '#DC2626',
  };
}

// ==========================================
// GOOGLE SHEETS 7-TAB ALIGNED SYNC PAYLOAD
// Tabs: USERS, ABSENSI, TUGAS_MASTER, TUGAS_LOG, KPI_TIM, KPI_DIREKTUR, PAYROLL
// ==========================================

export function buildGoogleSheets7TabPayload(data: AppData) {
  const today = getTodayKey();
  const monthStart = getFirstDayOfCurrentMonthKey();

  const USERS = data.users.map((u) => ({
    user_id: u.id,
    nama: u.name,
    username: u.username,
    role: u.role,
    unit: u.unit,
    jabatan: u.position,
    jam_masuk_standar: data.settings.workStartTime,
    jam_pulang_standar: data.settings.workEndTime,
    bobot_absensi: u.kpiWeights.attendance,
    bobot_rutin: u.kpiWeights.routine,
    bobot_khusus: u.kpiWeights.special,
    gaji_pokok: u.payroll.baseSalary,
    tunjangan_harian: u.payroll.dailyAllowance,
    tunjangan_makan: u.payroll.mealAllowance,
    tunjangan_transport: u.payroll.transportAllowance,
    aktif: u.active,
  }));

  const ABSENSI = Object.values(data.attendance).map((a) => ({
    user_id: a.userId,
    tanggal: a.date,
    status: a.type,
    jam_masuk: a.checkInTime ?? '',
    jam_pulang: a.checkOutTime ?? '',
    terlambat: Boolean(a.isLate),
    catatan: a.note,
    dikoreksi_oleh: a.correctedBy ?? '',
    catatan_koreksi: a.correctionNote ?? '',
    updated_at: a.updatedAt,
  }));

  const TUGAS_MASTER = ALL_ROUTINE_MASTER_TEMPLATES.map((t) => ({
    task_id: t.id,
    user_id: t.ownerUserId ?? '',
    unit: t.unit,
    judul: t.title,
    bobot_poin: t.points,
    jenis: 'RUTIN',
  }));

  const TUGAS_LOG = [
    ...Object.values(data.routines).flatMap((rec) =>
      Object.entries(rec.items).map(([taskId, st]) => ({
        log_id: `${rec.userId}::${rec.date}::${taskId}`,
        jenis: 'RUTIN',
        task_id: taskId,
        user_id: rec.userId,
        tanggal: rec.date,
        status: st.checked ? 'SELESAI' : 'PENDING',
        catatan_hasil: st.note,
        updated_at: st.updatedAt ?? '',
      })),
    ),
    ...data.specialTasks.map((t) => ({
      log_id: t.id,
      jenis: 'KHUSUS',
      task_id: t.id,
      user_id: t.picId,
      tanggal: t.dueDate,
      judul: t.title,
      deskripsi: t.description,
      bobot_poin: t.points,
      status: t.status,
      catatan_hasil: t.resultNote,
      dibuat_oleh: t.createdBy,
      updated_at: t.completedAt ?? t.createdAt,
    })),
  ];

  const KPI_TIM = data.users
    .filter((u) => u.role === 'STAF' && u.active)
    .map((emp) => {
      const kpi = computeEmployeeDailyKpi(emp, today, data);
      return {
        tanggal: today,
        user_id: emp.id,
        unit: emp.unit,
        skor_absensi: kpi.attendanceScore,
        skor_rutin: kpi.routineScore,
        skor_khusus: kpi.specialScore,
        total_skor: kpi.totalScore,
        kategori: getKpiCategory(kpi.totalScore).label,
        tanpa_mandat_khusus: kpi.adjustedNoSpecial,
      };
    });

  const KPI_DIREKTUR = (['daily', 'weekly', 'monthly'] as PeriodMode[]).flatMap(
    (period) =>
      Object.values(data.records[period]).map((rec) => {
        const sum = computePeriodSummary(period, rec);
        return {
          periode_mode: period,
          periode_key: rec.key,
          skor_total: rec.snapshotScore ?? sum.totalScore,
          kategori: getKpiCategory(rec.snapshotScore ?? sum.totalScore).label,
          pilar_1: period === 'daily' ? sum.pillars.p1.score : null,
          pilar_2: period === 'daily' ? sum.pillars.p2.score : null,
          pilar_3: period === 'daily' ? sum.pillars.p3.score : null,
          pilar_4: period === 'daily' ? sum.pillars.p4.score : null,
          snapshot_at: rec.snapshotAt ?? '',
        };
      }),
  );

  const PAYROLL = data.users
    .filter((u) => u.active)
    .map((u) => {
      const row = computePayrollForRange(u, monthStart, today, data);
      return {
        user_id: row.userId,
        nama: row.name,
        unit: row.unit,
        periode_awal: row.startDate,
        periode_akhir: row.endDate,
        hadir_hari: row.hadirHari,
        gaji_pokok: row.baseSalary,
        tunjangan_harian: row.dailyAllowanceRate,
        tunjangan_makan: row.mealAllowanceRate,
        tunjangan_transport: row.transportAllowanceRate,
        total_tunjangan: row.totalAllowance,
        jam_lembur: row.jamLembur,
        tarif_lembur_jam: row.overtimeHourlyRate,
        gaji_lembur: row.overtimePay,
        gaji_kotor: row.grossSalary,
        potongan_kasbon: row.potonganKasbon,
        piutang_potongan: row.piutangPotongan,
        gaji_bersih: row.netSalary,
        status_bayar: row.paymentStatus,
        catatan: row.payrollNote,
      };
    });

  return {
    USERS,
    ABSENSI,
    TUGAS_MASTER,
    TUGAS_LOG,
    KPI_TIM,
    KPI_DIREKTUR,
    PAYROLL,
  };
}

export function buildSyncPayload(data: AppData, activeUserId: string | null) {
  const sheets = buildGoogleSheets7TabPayload(data);
  return {
    source: 'Elanor Command & KPI',
    entities: ['Elanor Diraya', 'Elanor Photostudio'],
    syncedAt: new Date().toISOString(),
    activeUserId,
    queuedEvents: data.syncQueue,
    sheets,
    counts: {
      USERS: sheets.USERS.length,
      ABSENSI: sheets.ABSENSI.length,
      TUGAS_MASTER: sheets.TUGAS_MASTER.length,
      TUGAS_LOG: sheets.TUGAS_LOG.length,
      KPI_TIM: sheets.KPI_TIM.length,
      KPI_DIREKTUR: sheets.KPI_DIREKTUR.length,
      PAYROLL: sheets.PAYROLL.length,
    },
    data,
  };
}

export async function syncWithAppsScript(
  url: string,
  data: AppData,
  activeUserId: string | null,
): Promise<SyncFeedback> {
  const trimmed = url.trim();
  const timeStr = new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const pendingCount = data.syncQueue.length;

  if (!trimmed) {
    return {
      status: 'empty',
      message: `APPS_SCRIPT_URL masih kosong. Data tersimpan lokal (localStorage)${
        pendingCount > 0 ? ` dengan ${pendingCount} perubahan di antrean sync offline` : ''
      }. Isi URL Web App Google Apps Script di Riwayat & Pengaturan untuk menyinkronkan 7 tab Google Sheets.`,
      timestamp: timeStr,
    };
  }

  try {
    new URL(trimmed);
  } catch {
    return {
      status: 'error',
      message:
        'Format URL Apps Script tidak valid. Pastikan diawali https://script.google.com/macros/s/.../exec',
      timestamp: timeStr,
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      status: 'error',
      message: `Perangkat sedang offline. ${pendingCount} perubahan tetap aman di antrean lokal dan siap dikirim ulang saat koneksi kembali.`,
      timestamp: timeStr,
    };
  }

  try {
    const payload = buildSyncPayload(data, activeUserId);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12000);
    const res = await fetch(trimmed, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (!res.ok) {
      return {
        status: 'error',
        message: `Endpoint merespons HTTP ${res.status}. Antrean lokal tetap disimpan untuk dicoba ulang.`,
        timestamp: timeStr,
      };
    }

    return {
      status: 'success',
      message:
        pendingCount > 0
          ? `Sinkronisasi berhasil — ${pendingCount} antrean perubahan dan 7 tab Google Sheets telah dikirim.`
          : 'Sinkronisasi & tes koneksi berhasil dikirim ke Google Apps Script.',
      timestamp: timeStr,
    };
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    return {
      status: 'error',
      message: isAbort
        ? 'Koneksi habis waktu (>12 detik). Data & antrean lokal tetap aman untuk retry.'
        : 'Gagal menghubungi endpoint Apps Script. Data & antrean lokal tetap aman untuk dicoba ulang.',
      timestamp: timeStr,
    };
  }
}

export function validateImportedData(raw: unknown): AppData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<AppData>;
  if (!Array.isArray(obj.users) || !obj.records || typeof obj.records !== 'object') {
    return null;
  }
  return {
    version: typeof obj.version === 'number' ? obj.version : 8,
    users: obj.users,
    attendance: obj.attendance ?? {},
    routines: obj.routines ?? {},
    specialTasks: Array.isArray(obj.specialTasks) ? obj.specialTasks : [],
    records: {
      daily: obj.records.daily ?? {},
      weekly: obj.records.weekly ?? {},
      monthly: obj.records.monthly ?? {},
    },
    payrollAdjustments: obj.payrollAdjustments ?? {},
    payrollSnapshots: obj.payrollSnapshots ?? {},
    syncQueue: Array.isArray(obj.syncQueue) ? obj.syncQueue : [],
    settings: {
      appsScriptUrl:
        typeof obj.settings?.appsScriptUrl === 'string'
          ? obj.settings.appsScriptUrl
          : '',
      holidays: Array.isArray(obj.settings?.holidays)
        ? obj.settings.holidays
        : [],
      workStartTime: obj.settings?.workStartTime || '08:00',
      workEndTime: obj.settings?.workEndTime || '17:00',
      lastSyncedAt: obj.settings?.lastSyncedAt,
    },
  };
}

export { DAILY_ITEMS, formatPoints, formatRupiah, roundPoints };
