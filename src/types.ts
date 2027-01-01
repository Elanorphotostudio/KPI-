export type PeriodMode = 'daily' | 'weekly' | 'monthly';

export type PillarId = 'p1' | 'p2' | 'p3' | 'p4';

export type UserRole = 'DIREKTUR' | 'STAF';

export type StaffUnit = 'Studio' | 'Proyek' | 'Kantor';

export type DirectorTab =
  | 'team'
  | 'assign'
  | 'director_kpi'
  | 'payroll'
  | 'history_settings';

export type EmployeeTab = 'workspace' | 'history' | 'payroll' | 'profile';

export type AttendanceType = 'Hadir' | 'Izin' | 'Sakit';

export type SpecialTaskStatus = 'PENDING' | 'PROSES' | 'SELESAI';

export type PayrollPaymentStatus = 'BELUM DIBAYAR' | 'LUNAS';

export interface EmployeeKpiWeights {
  attendance: number;
  routine: number;
  special: number;
}

export interface PayrollProfile {
  baseSalary: number; // Gaji Pokok (GP)
  dailyAllowance: number; // Tunjangan Harian per hari hadir (default Rp20.000)
  mealAllowance: number; // Tunjangan Makan per hari hadir (default Rp10.000)
  transportAllowance: number; // Tunjangan Transport per hari hadir (default Rp10.000)
}

export interface UserAccount {
  id: string; // USR-001 .. USR-005
  name: string;
  username: string; // direktur, naya, riki, khanistya, anah
  pin: string;
  role: UserRole;
  unit: StaffUnit;
  position: string;
  scopeSummary: string;
  active: boolean;
  kpiWeights: EmployeeKpiWeights;
  payroll: PayrollProfile;
}

export interface RoutineTaskTemplate {
  id: string; // RTN-01 .. RTN-13
  ownerUserId?: string;
  unit: StaffUnit;
  title: string;
  points: number;
}

export interface AttendanceRecord {
  userId: string;
  date: string; // YYYY-MM-DD
  type: AttendanceType;
  checkInTime?: string; // HH:MM
  checkOutTime?: string; // HH:MM
  isLate?: boolean;
  note: string;
  updatedAt: string;
  // Director correction audit trail
  correctedBy?: string;
  correctedAt?: string;
  correctionNote?: string;
}

export interface RoutineItemState {
  checked: boolean;
  note: string;
  updatedAt?: string;
}

export interface EmployeeDailyRoutineRecord {
  userId: string;
  date: string; // YYYY-MM-DD
  items: Record<string, RoutineItemState>;
}

export interface SpecialTask {
  id: string;
  picId: string;
  title: string;
  description: string;
  dueDate: string; // YYYY-MM-DD
  points: number;
  status: SpecialTaskStatus;
  resultNote: string;
  createdBy: string;
  createdAt: string;
  completedAt?: string;
}

export interface ChecklistItemTemplate {
  id: string;
  period: PeriodMode;
  pillarId?: PillarId;
  subgroupId?: string;
  sectionTitle?: string;
  title: string;
  points: number;
  requiresMinNotes?: boolean;
}

export interface SubgroupTemplate {
  id: string;
  pillarId: PillarId;
  shortLabel: string;
  title: string;
}

export interface PillarTemplate {
  id: PillarId;
  number: number;
  shortTitle: string;
  title: string;
  targetPoints: number;
  requiresMinNotes?: boolean;
}

export interface PeriodItemState {
  checked: boolean;
  note: string;
  updatedAt?: string;
}

export interface PeriodRecord {
  period: PeriodMode;
  key: string; // daily: YYYY-MM-DD, weekly: YYYY-MM-DD (Saturday), monthly: YYYY-MM
  items: Record<string, PeriodItemState>;
  snapshotAt?: string;
  snapshotScore?: number;
}

export interface HolidayEntry {
  date: string; // YYYY-MM-DD
  label: string;
}

export interface PayrollPeriodAdjustment {
  jamLembur: number; // Jam lembur (bisa desimal, misal 1.5)
  potonganKasbon: number; // Potongan Kasbon manual (Rp)
  piutangPotongan: number; // Piutang / Potongan Lainnya (Rp)
  note?: string; // Catatan opsional payroll (lembur / kasbon / potongan)
  paymentStatus: PayrollPaymentStatus;
  updatedAt?: string;
  updatedBy?: string;
}

export type PayrollAdjustmentPatch = Partial<
  Pick<
    PayrollPeriodAdjustment,
    'jamLembur' | 'potonganKasbon' | 'piutangPotongan' | 'note' | 'paymentStatus'
  >
>;

export interface PayrollCalculationRow {
  userId: string;
  name: string;
  position: string;
  unit: StaffUnit;
  startDate: string;
  endDate: string;
  hadirHari: number;
  baseSalary: number;
  dailyAllowanceRate: number;
  mealAllowanceRate: number;
  transportAllowanceRate: number;
  totalDailyAllowance: number;
  totalMealAllowance: number;
  totalTransportAllowance: number;
  totalAllowance: number;
  jamLembur: number;
  overtimeHourlyRate: number; // Math.ceil((baseSalary / 208) / 1000) * 1000
  overtimePay: number; // Math.round(jamLembur * overtimeHourlyRate)
  grossSalary: number; // Gaji Kotor = GP + Total Tunjangan + Gaji Lembur
  potonganKasbon: number; // Potongan Kasbon manual
  piutangPotongan: number; // Piutang / Potongan Lainnya
  totalDeductions: number; // potonganKasbon + piutangPotongan
  netSalary: number; // Gaji Bersih (Take Home Pay) = Gaji Kotor - Total Potongan
  payrollNote: string;
  paymentStatus: PayrollPaymentStatus;
}

export interface PayrollSnapshot {
  periodKey: string; // `${startDate}__${endDate}`
  startDate: string;
  endDate: string;
  savedAt: string;
  savedBy: string;
  totalNetPay: number;
  entries: PayrollCalculationRow[];
}

export interface SyncQueueItem {
  id: string;
  action: string;
  summary: string;
  queuedAt: string;
  retries: number;
  lastError?: string;
}

export interface AppSettings {
  appsScriptUrl: string;
  holidays: HolidayEntry[];
  workStartTime: string; // HH:MM default "08:00"
  workEndTime: string; // HH:MM default "17:00"
  lastSyncedAt?: string;
}

export interface AppData {
  version: number;
  users: UserAccount[];
  attendance: Record<string, AttendanceRecord>; // key: `${userId}::${YYYY-MM-DD}`
  routines: Record<string, EmployeeDailyRoutineRecord>; // key: `${userId}::${YYYY-MM-DD}`
  specialTasks: SpecialTask[];
  records: {
    daily: Record<string, PeriodRecord>;
    weekly: Record<string, PeriodRecord>;
    monthly: Record<string, PeriodRecord>;
  };
  payrollAdjustments: Record<string, PayrollPeriodAdjustment>; // key: `${startDate}__${endDate}::${userId}`
  payrollSnapshots: Record<string, PayrollSnapshot>; // key: `${startDate}__${endDate}`
  syncQueue: SyncQueueItem[];
  settings: AppSettings;
}

export interface KpiCategory {
  label: 'Optimal' | 'Cukup' | 'Perlu Perhatian';
  textClass: string;
  bgClass: string;
  borderClass: string;
  hex: string;
}

export interface SyncFeedback {
  status: 'idle' | 'testing' | 'empty' | 'success' | 'error';
  message: string;
  timestamp?: string;
}

export interface EffectiveMonthlyDate {
  baseDate: string; // YYYY-MM-25
  effectiveDate: string; // YYYY-MM-DD
  shifted: boolean;
  reasons: string[];
}
