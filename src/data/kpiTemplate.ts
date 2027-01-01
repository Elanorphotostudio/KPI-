import {
  AppData,
  AttendanceRecord,
  ChecklistItemTemplate,
  EmployeeDailyRoutineRecord,
  HolidayEntry,
  PeriodMode,
  PeriodRecord,
  PillarTemplate,
  RoutineTaskTemplate,
  SpecialTask,
  StaffUnit,
  SubgroupTemplate,
  UserAccount,
} from '../types';

export const MIN_NOTES_BY_PERIOD: Record<PeriodMode, number> = {
  daily: 100,
  weekly: 250,
  monthly: 500,
};

// Master Tugas Rutin (selaras tab Google Sheets TUGAS_MASTER — RTN-01 s/d RTN-13)
export const UNIT_ROUTINE_TEMPLATES: Record<StaffUnit, RoutineTaskTemplate[]> = {
  // USR-002 Naya Dwi Alfitri — Unit Proyek (Total Rutin = 35 poin)
  Proyek: [
    {
      id: 'RTN-01',
      ownerUserId: 'USR-002',
      unit: 'Proyek',
      title: 'Desain 3D & update gambar kerja',
      points: 15,
    },
    {
      id: 'RTN-02',
      ownerUserId: 'USR-002',
      unit: 'Proyek',
      title: 'Pembuatan/update RAB & kontrol laporan project',
      points: 10,
    },
    {
      id: 'RTN-03',
      ownerUserId: 'USR-002',
      unit: 'Proyek',
      title: 'Cek arsip foto progres & nota lapangan',
      points: 10,
    },
  ],
  // USR-003 Riki Kurniadi — Unit Studio (Total Rutin = 45 poin)
  Studio: [
    {
      id: 'RTN-04',
      ownerUserId: 'USR-003',
      unit: 'Studio',
      title: 'Pemotretan booking klien & editing dasar',
      points: 15,
    },
    {
      id: 'RTN-05',
      ownerUserId: 'USR-003',
      unit: 'Studio',
      title: 'Opening/closing & SOP kebersihan Studio Foto',
      points: 10,
    },
    {
      id: 'RTN-06',
      ownerUserId: 'USR-003',
      unit: 'Studio',
      title: 'Cek keuangan sebelum tutup studio',
      points: 10,
    },
    {
      id: 'RTN-12',
      ownerUserId: 'USR-003',
      unit: 'Studio',
      title: 'Laporkan jumlah chat studio per hari',
      points: 5,
    },
    {
      id: 'RTN-13',
      ownerUserId: 'USR-003',
      unit: 'Studio',
      title: 'Update media sosial Elanor Photostudio',
      points: 5,
    },
  ],
  // USR-004 Khanistya — Unit Kantor / Finance (Total Rutin = 45 poin)
  Kantor: [
    {
      id: 'RTN-07',
      ownerUserId: 'USR-004',
      unit: 'Kantor',
      title: 'Validasi jurnal & arsip bukti',
      points: 15,
    },
    {
      id: 'RTN-08',
      ownerUserId: 'USR-004',
      unit: 'Kantor',
      title: 'Pencocokan saldo kas (Kas Tunai / BSI / SeaBank)',
      points: 15,
    },
    {
      id: 'RTN-09',
      ownerUserId: 'USR-004',
      unit: 'Kantor',
      title: 'Cek neraca & hutang-piutang',
      points: 15,
    },
  ],
};

// Dedicated routine checklist for OB (USR-005 Ceu Anah — Total Rutin = 40 poin)
export const OB_ROUTINE_TEMPLATES: RoutineTaskTemplate[] = [
  {
    id: 'RTN-10',
    ownerUserId: 'USR-005',
    unit: 'Kantor',
    title: 'Kebersihan & kerapian ruang kantor, toilet & area umum',
    points: 25,
  },
  {
    id: 'RTN-11',
    ownerUserId: 'USR-005',
    unit: 'Kantor',
    title: 'Persiapan minuman, air & kebutuhan operasional harian',
    points: 15,
  },
];

export const ALL_ROUTINE_MASTER_TEMPLATES: RoutineTaskTemplate[] = [
  ...UNIT_ROUTINE_TEMPLATES.Proyek,
  ...UNIT_ROUTINE_TEMPLATES.Studio,
  ...UNIT_ROUTINE_TEMPLATES.Kantor,
  ...OB_ROUTINE_TEMPLATES,
];

export function getRoutineTemplatesForUser(user: UserAccount): RoutineTaskTemplate[] {
  if (
    user.id === 'USR-005' ||
    user.position.trim().toLowerCase() === 'ob' ||
    user.position.toLowerCase().includes('office boy') ||
    user.position.toLowerCase().includes('office girl')
  ) {
    return OB_ROUTINE_TEMPLATES;
  }
  return UNIT_ROUTINE_TEMPLATES[user.unit] ?? [];
}

// Director KPI — 4 Mandatory Daily Pillars (Total 100 Points: 25 + 15 + 20 + 40)
export const DAILY_PILLARS: PillarTemplate[] = [
  {
    id: 'p1',
    number: 1,
    shortTitle: 'Audit Keuangan',
    title: 'Pilar 1: Audit Keuangan & Anggaran',
    targetPoints: 25,
  },
  {
    id: 'p2',
    number: 2,
    shortTitle: 'Klien & Delegasi',
    title: 'Pilar 2: Consumer Journey & Delegasi Tugas',
    targetPoints: 15,
  },
  {
    id: 'p3',
    number: 3,
    shortTitle: 'Proyek & Lapangan',
    title: 'Pilar 3: Kontrol Proyek & Lapangan',
    targetPoints: 20,
  },
  {
    id: 'p4',
    number: 4,
    shortTitle: 'Evaluasi & Rencana',
    title: 'Pilar 4: Evaluasi Harian & Rencana Besok',
    targetPoints: 40,
    requiresMinNotes: true,
  },
];

export const DAILY_SUBGROUPS: SubgroupTemplate[] = [
  { id: 'p1_studio', pillarId: 'p1', shortLabel: 'Studio', title: 'Keuangan Studio (Elanor Photostudio)' },
  { id: 'p1_project', pillarId: 'p1', shortLabel: 'Project', title: 'Keuangan Project (Elanor Diraya)' },
  { id: 'p1_inti', pillarId: 'p1', shortLabel: 'Inti', title: 'Keuangan Perusahaan Inti' },
  { id: 'p1_rab', pillarId: 'p1', shortLabel: 'RAB/RAP', title: 'Review RAB & RAP Project' },

  { id: 'p2_client', pillarId: 'p2', shortLabel: 'Klien', title: 'Consumer Journey' },
  { id: 'p2_delegasi', pillarId: 'p2', shortLabel: 'Delegasi', title: 'Delegasi & SOP' },
  { id: 'p2_eskalasi', pillarId: 'p2', shortLabel: 'Eskalasi', title: 'Eskalasi & Blocker' },

  { id: 'p3_fisik', pillarId: 'p3', shortLabel: 'Progres', title: 'Progres & Kurva-S' },
  { id: 'p3_tenaga', pillarId: 'p3', shortLabel: 'Tenaga Kerja', title: 'Tenaga Kerja' },
  { id: 'p3_material', pillarId: 'p3', shortLabel: 'Material', title: 'Material & Belanja' },
  { id: 'p3_qc', pillarId: 'p3', shortLabel: 'QC', title: 'QC & Kendala' },
  { id: 'p3_arsip', pillarId: 'p3', shortLabel: 'Arsip', title: 'Arsip Foto & Nota' },

  {
    id: 'p4_eval',
    pillarId: 'p4',
    shortLabel: 'Evaluasi',
    title: 'Evaluasi Harian & Rencana Besok (Gate >= 100 kar)',
  },
];

export const DAILY_ITEMS: ChecklistItemTemplate[] = [
  // Pilar 1 (25)
  { id: 'd_p1_studio_neraca', period: 'daily', pillarId: 'p1', subgroupId: 'p1_studio', title: 'Cek Neraca Studio', points: 1.5 },
  { id: 'd_p1_studio_kas', period: 'daily', pillarId: 'p1', subgroupId: 'p1_studio', title: 'Saldo Kas — Kas Tunai / BSI / SeaBank', points: 1.5 },
  { id: 'd_p1_studio_jurnal', period: 'daily', pillarId: 'p1', subgroupId: 'p1_studio', title: 'Validasi Jurnal Studio', points: 1.5 },
  { id: 'd_p1_studio_hutang', period: 'daily', pillarId: 'p1', subgroupId: 'p1_studio', title: 'Hutang & Piutang Studio', points: 1.5 },

  { id: 'd_p1_project_neraca', period: 'daily', pillarId: 'p1', subgroupId: 'p1_project', title: 'Cek Neraca Project', points: 1.5 },
  { id: 'd_p1_project_kas', period: 'daily', pillarId: 'p1', subgroupId: 'p1_project', title: 'Saldo Kas Project (Kas Tunai / BSI / SeaBank)', points: 1.5 },
  { id: 'd_p1_project_jurnal', period: 'daily', pillarId: 'p1', subgroupId: 'p1_project', title: 'Validasi Jurnal Project', points: 1.5 },
  { id: 'd_p1_project_hutang', period: 'daily', pillarId: 'p1', subgroupId: 'p1_project', title: 'Hutang & Piutang Project', points: 1.5 },

  { id: 'd_p1_inti_neraca', period: 'daily', pillarId: 'p1', subgroupId: 'p1_inti', title: 'Cek Neraca Perusahaan Inti', points: 1.5 },
  { id: 'd_p1_inti_kas', period: 'daily', pillarId: 'p1', subgroupId: 'p1_inti', title: 'Saldo Kas Perusahaan Inti (Kas Tunai / BSI / SeaBank)', points: 1.5 },
  { id: 'd_p1_inti_jurnal', period: 'daily', pillarId: 'p1', subgroupId: 'p1_inti', title: 'Validasi Jurnal Perusahaan Inti', points: 1.5 },
  { id: 'd_p1_inti_hutang', period: 'daily', pillarId: 'p1', subgroupId: 'p1_inti', title: 'Hutang & Piutang Perusahaan Inti', points: 1.5 },

  { id: 'd_p1_rab_realisasi', period: 'daily', pillarId: 'p1', subgroupId: 'p1_rab', title: 'Realisasi vs RAP Project', points: 3.5 },
  { id: 'd_p1_rab_margin', period: 'daily', pillarId: 'p1', subgroupId: 'p1_rab', title: 'Sisa Margin vs RAB Project', points: 3.5 },

  // Pilar 2 (15)
  { id: 'd_p2_client_lead', period: 'daily', pillarId: 'p2', subgroupId: 'p2_client', title: 'Respons & Alur Lead', points: 2 },
  { id: 'd_p2_client_touchpoint', period: 'daily', pillarId: 'p2', subgroupId: 'p2_client', title: 'Titik Kritis Layanan (Booking / Survei / Termin / Handover)', points: 3 },
  { id: 'd_p2_client_feedback', period: 'daily', pillarId: 'p2', subgroupId: 'p2_client', title: 'Komplain & Feedback Klien', points: 2 },

  { id: 'd_p2_delegasi_mandat', period: 'daily', pillarId: 'p2', subgroupId: 'p2_delegasi', title: 'Mandat & Absensi Lintas Unit', points: 2.5 },
  { id: 'd_p2_delegasi_sop', period: 'daily', pillarId: 'p2', subgroupId: 'p2_delegasi', title: 'Validasi SOP & Follow-Up Temuan', points: 2.5 },

  { id: 'd_p2_eskalasi_blocker', period: 'daily', pillarId: 'p2', subgroupId: 'p2_eskalasi', title: 'Putuskan Eskalasi & Blocker Lintas Tim', points: 3 },

  // Pilar 3 (20)
  { id: 'd_p3_fisik_laporan', period: 'daily', pillarId: 'p3', subgroupId: 'p3_fisik', title: 'Laporan Harian Lapangan', points: 2.5 },
  { id: 'd_p3_fisik_kurvas', period: 'daily', pillarId: 'p3', subgroupId: 'p3_fisik', title: 'Deviasi Kurva-S', points: 2.5 },
  { id: 'd_p3_tenaga_absensi', period: 'daily', pillarId: 'p3', subgroupId: 'p3_tenaga', title: 'Absensi & Jumlah Tukang', points: 3 },
  { id: 'd_p3_material_nota', period: 'daily', pillarId: 'p3', subgroupId: 'p3_material', title: 'Nota Belanja vs Keuangan', points: 2.5 },
  { id: 'd_p3_material_stok', period: 'daily', pillarId: 'p3', subgroupId: 'p3_material', title: 'Kontrol Stok Material', points: 2.5 },
  { id: 'd_p3_qc_blocker', period: 'daily', pillarId: 'p3', subgroupId: 'p3_qc', title: 'Kualitas (QC) & Kendala Lapangan', points: 3 },
  { id: 'd_p3_arsip_foto', period: 'daily', pillarId: 'p3', subgroupId: 'p3_arsip', title: 'Arsip Foto Progres', points: 2 },
  { id: 'd_p3_arsip_nota', period: 'daily', pillarId: 'p3', subgroupId: 'p3_arsip', title: 'Arsip Nota-Nota', points: 2 },

  // Pilar 4 (40 — Bobot Terbesar, gate min 100 kar)
  { id: 'd_p4_rekap', period: 'daily', pillarId: 'p4', subgroupId: 'p4_eval', title: 'Rekap & Cek Ulang Hasil Hari Ini', points: 10, requiresMinNotes: true },
  { id: 'd_p4_evaluasi', period: 'daily', pillarId: 'p4', subgroupId: 'p4_eval', title: 'Evaluasi Harian', points: 15, requiresMinNotes: true },
  { id: 'd_p4_rencana', period: 'daily', pillarId: 'p4', subgroupId: 'p4_eval', title: 'Susun Rencana & Prioritas Besok + PIC', points: 15, requiresMinNotes: true },
];

export const WEEKLY_ITEMS: ChecklistItemTemplate[] = [
  { id: 'w_rekonsiliasi', period: 'weekly', sectionTitle: 'Kontrol & Audit Mingguan (55 Poin)', title: 'Rekonsiliasi & Penyelesaian Selisih Lintas Entitas', points: 20 },
  { id: 'w_audit_proyek', period: 'weekly', sectionTitle: 'Kontrol & Audit Mingguan (55 Poin)', title: 'Audit Proyek, Termin & Arsip Mingguan', points: 20 },
  { id: 'w_journey_sop', period: 'weekly', sectionTitle: 'Kontrol & Audit Mingguan (55 Poin)', title: 'Evaluasi Consumer Journey, SOP & Delegasi PIC', points: 15 },
  { id: 'w_skoring_akar', period: 'weekly', sectionTitle: 'Evaluasi Kinerja Mingguan & Rencana Pekan Depan (45 Poin — Gate >= 250 kar)', title: 'Evaluasi Kinerja Mingguan + Akar Masalah', points: 20, requiresMinNotes: true },
  { id: 'w_rencana_pekan', period: 'weekly', sectionTitle: 'Evaluasi Kinerja Mingguan & Rencana Pekan Depan (45 Poin — Gate >= 250 kar)', title: 'Rencana & Penguncian Prioritas Pekan Depan + PIC', points: 25, requiresMinNotes: true },
];

export const MONTHLY_ITEMS: ChecklistItemTemplate[] = [
  { id: 'm_tutup_buku', period: 'monthly', sectionTitle: 'Tutup Buku & Audit Bulanan (50 Poin)', title: 'Tutup Buku, Rekonsiliasi Akhir & Profit Transfer', points: 20 },
  { id: 'm_rab_rap', period: 'monthly', sectionTitle: 'Tutup Buku & Audit Bulanan (50 Poin)', title: 'Evaluasi Mendalam RAB vs RAP & Margin Proyek', points: 15 },
  { id: 'm_audit_sdm', period: 'monthly', sectionTitle: 'Tutup Buku & Audit Bulanan (50 Poin)', title: 'Audit Performa Unit, SDM & SOP', points: 15 },
  { id: 'm_evaluasi_direktur', period: 'monthly', sectionTitle: 'Evaluasi Bulanan & Rencana/Cash-Requirement Bulan Depan (50 Poin — Gate >= 500 kar)', title: 'Evaluasi Kinerja Bulanan Direktur & Root Cause', points: 20, requiresMinNotes: true },
  { id: 'm_rencana_cash', period: 'monthly', sectionTitle: 'Evaluasi Bulanan & Rencana/Cash-Requirement Bulan Depan (50 Poin — Gate >= 500 kar)', title: 'Rencana, Target Strategis & Cash-Requirement Bulan Depan', points: 30, requiresMinNotes: true },
];

export function getItemsForPeriod(period: PeriodMode): ChecklistItemTemplate[] {
  if (period === 'daily') return DAILY_ITEMS;
  if (period === 'weekly') return WEEKLY_ITEMS;
  return MONTHLY_ITEMS;
}

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatMonthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return formatLocalDateKey(dt);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1 + deltaMonths, 1);
  return formatMonthKey(dt);
}

export function getSaturdayKeyForDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = dt.getDay();
  const diff = dow === 0 ? -1 : 6 - dow;
  dt.setDate(dt.getDate() + diff);
  return formatLocalDateKey(dt);
}

export function roundPoints(value: number): number {
  return Math.round(value * 10) / 10;
}

export function formatPoints(value: number): string {
  const rounded = roundPoints(value);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

function buildDirectorRecord(
  period: PeriodMode,
  key: string,
  checkedIds: string[],
  notes: Record<string, string>,
  locked: boolean,
): PeriodRecord {
  const templates = getItemsForPeriod(period);
  const minLen = MIN_NOTES_BY_PERIOD[period];
  const items: PeriodRecord['items'] = {};
  let score = 0;

  for (const tpl of templates) {
    const checked = checkedIds.includes(tpl.id);
    const note = notes[tpl.id] ?? '';
    const meetsGate = !tpl.requiresMinNotes || note.trim().length >= minLen;
    if (checked && meetsGate) score += tpl.points;
    if (checked || note) {
      items[tpl.id] = {
        checked,
        note,
        updatedAt: new Date().toISOString(),
      };
    }
  }

  return {
    period,
    key,
    items,
    ...(locked
      ? {
          snapshotAt: new Date().toISOString(),
          snapshotScore: roundPoints(score),
        }
      : {}),
  };
}

export function createSeedData(defaultAppsScriptUrl: string): AppData {
  const now = new Date();
  const today = formatLocalDateKey(now);
  const d1 = shiftDateKey(today, -1);
  const d2 = shiftDateKey(today, -2);
  const d3 = shiftDateKey(today, -3);
  const tomorrow = shiftDateKey(today, 1);

  const curSat = getSaturdayKeyForDate(today);
  const prevSat1 = shiftDateKey(curSat, -7);

  const curMonth = formatMonthKey(now);
  const prevMonth1 = shiftMonthKey(curMonth, -1);
  const year = now.getFullYear();

  const users: UserAccount[] = [
    {
      id: 'USR-001',
      name: 'Galih',
      username: 'direktur',
      pin: '1234',
      role: 'DIREKTUR',
      unit: 'Kantor',
      position: 'Direktur',
      scopeSummary:
        'Akses penuh semua tim, koreksi absensi, beri tugas khusus, slip gaji & payroll, serta KPI Direktur 3 periode.',
      active: true,
      kpiWeights: { attendance: 20, routine: 40, special: 40 },
      payroll: {
        baseSalary: 2960000,
        dailyAllowance: 20000,
        mealAllowance: 10000,
        transportAllowance: 10000,
      },
    },
    {
      id: 'USR-002',
      name: 'Naya Dwi Alfitri',
      username: 'naya',
      pin: '2222',
      role: 'STAF',
      unit: 'Proyek',
      position: 'Admin Project & Desain 3D',
      scopeSummary:
        'Desain 3D & gambar kerja [15], pembuatan/update RAB & kontrol laporan project [10], cek arsip foto progres & nota lapangan [10].',
      active: true,
      kpiWeights: { attendance: 20, routine: 35, special: 45 },
      payroll: {
        baseSalary: 2460000,
        dailyAllowance: 20000,
        mealAllowance: 10000,
        transportAllowance: 10000,
      },
    },
    {
      id: 'USR-003',
      name: 'Riki Kurniadi',
      username: 'riki',
      pin: '3333',
      role: 'STAF',
      unit: 'Studio',
      position: 'Fotografer & Pengurus Studio',
      scopeSummary:
        'Pemotretan booking & editing dasar [15], opening/closing & SOP kebersihan [10], cek keuangan tutup studio [10], laporkan chat harian [5], update medsos studio [5].',
      active: true,
      kpiWeights: { attendance: 25, routine: 45, special: 30 },
      payroll: {
        baseSalary: 1960000,
        dailyAllowance: 20000,
        mealAllowance: 10000,
        transportAllowance: 10000,
      },
    },
    {
      id: 'USR-004',
      name: 'Khanistya',
      username: 'khanistya',
      pin: '4444',
      role: 'STAF',
      unit: 'Kantor',
      position: 'Finance',
      scopeSummary:
        'Validasi jurnal & arsip bukti [15], pencocokan saldo kas Kas Tunai/BSI/SeaBank [15], cek neraca & hutang-piutang [15], serta akses Slip Gaji & Payroll.',
      active: true,
      kpiWeights: { attendance: 20, routine: 45, special: 35 },
      payroll: {
        baseSalary: 1960000,
        dailyAllowance: 20000,
        mealAllowance: 10000,
        transportAllowance: 10000,
      },
    },
    {
      id: 'USR-005',
      name: 'Ceu Anah',
      username: 'anah',
      pin: '5555',
      role: 'STAF',
      unit: 'Kantor',
      position: 'OB',
      scopeSummary:
        'Kebersihan & kerapian ruang kantor, toilet & area umum [25], persiapan minuman, air & kebutuhan operasional harian [15].',
      active: true,
      kpiWeights: { attendance: 40, routine: 40, special: 20 },
      payroll: {
        baseSalary: 360000,
        dailyAllowance: 20000,
        mealAllowance: 10000,
        transportAllowance: 10000,
      },
    },
  ];

  // Seed Attendance across the current month up to yesterday (excluding Sundays)
  const attendance: Record<string, AttendanceRecord> = {};
  const [cy, cm, cd] = today.split('-').map(Number);

  for (let day = 1; day < cd; day++) {
    const dt = new Date(cy, cm - 1, day);
    if (dt.getDay() === 0) continue; // Minggu libur
    const dk = formatLocalDateKey(dt);

    attendance[`USR-001::${dk}`] = {
      userId: 'USR-001',
      date: dk,
      type: 'Hadir',
      checkInTime: '07:50',
      checkOutTime: '17:30',
      isLate: false,
      note: 'Kantor Pusat & Kontrol Lapangan',
      updatedAt: `${dk}T17:30:00.000Z`,
    };
    attendance[`USR-002::${dk}`] = {
      userId: 'USR-002',
      date: dk,
      type: 'Hadir',
      checkInTime: day === cd - 1 ? '08:09' : '07:52',
      checkOutTime: '17:15',
      isLate: day === cd - 1,
      note: day === cd - 1 ? 'Kantor Proyek (ambil sampel material)' : 'Kantor Proyek',
      updatedAt: `${dk}T17:15:00.000Z`,
    };
    // Leave d2 missing for Riki (USR-003) so locked past missed attendance & Director Koreksi Absensi can be tested immediately
    if (dk !== d2) {
      attendance[`USR-003::${dk}`] = {
        userId: 'USR-003',
        date: dk,
        type: 'Hadir',
        checkInTime: day === cd - 3 ? '08:12' : '07:50',
        checkOutTime: '17:10',
        isLate: day === cd - 3,
        note: 'Elanor Photostudio',
        updatedAt: `${dk}T17:10:00.000Z`,
      };
    }
    attendance[`USR-004::${dk}`] = {
      userId: 'USR-004',
      date: dk,
      type: 'Hadir',
      checkInTime: '07:48',
      checkOutTime: '17:08',
      isLate: false,
      note: 'Kantor Pusat',
      updatedAt: `${dk}T17:08:00.000Z`,
    };
    attendance[`USR-005::${dk}`] = {
      userId: 'USR-005',
      date: dk,
      type: 'Hadir',
      checkInTime: '07:40',
      checkOutTime: '17:00',
      isLate: false,
      note: 'Kantor Pusat',
      updatedAt: `${dk}T17:00:00.000Z`,
    };
  }

  // Today's attendance (leave Riki & Ceu Anah un-clocked today so real-time Absen Masuk can be tested right away)
  attendance[`USR-001::${today}`] = {
    userId: 'USR-001',
    date: today,
    type: 'Hadir',
    checkInTime: '07:45',
    isLate: false,
    note: 'Kantor Pusat',
    updatedAt: `${today}T07:45:00.000Z`,
  };
  attendance[`USR-002::${today}`] = {
    userId: 'USR-002',
    date: today,
    type: 'Hadir',
    checkInTime: '07:54',
    isLate: false,
    note: 'Kantor Proyek',
    updatedAt: `${today}T07:54:00.000Z`,
  };
  attendance[`USR-004::${today}`] = {
    userId: 'USR-004',
    date: today,
    type: 'Hadir',
    checkInTime: '07:45',
    isLate: false,
    note: 'Kantor Pusat',
    updatedAt: `${today}T07:45:00.000Z`,
  };

  // Seed Employee Daily Routines using exact RTN-01..RTN-13 IDs
  const routines: Record<string, EmployeeDailyRoutineRecord> = {
    [`USR-002::${d1}`]: {
      userId: 'USR-002',
      date: d1,
      items: {
        'RTN-01': { checked: true, note: 'Render 3D fasad & dapur proyek Bintaro revisi 2 selesai.' },
        'RTN-02': { checked: true, note: 'Draft RAB pekerjaan finishing lantai 2 & laporan progres diperbarui.' },
        'RTN-03': { checked: false, note: '2 nota belanja semen belum difoto mandor.' },
      },
    },
    [`USR-003::${d1}`]: {
      userId: 'USR-003',
      date: d1,
      items: {
        'RTN-04': { checked: true, note: '3 sesi pemotretan katalog & editing dasar selesai.' },
        'RTN-05': { checked: true, note: 'Opening 07:50 & closing 17:10 sesuai SOP kebersihan studio.' },
        'RTN-06': { checked: true, note: 'Kas tunai & transfer booking studio cocok sebelum tutup.' },
        'RTN-12': { checked: true, note: 'Total 19 chat WhatsApp/DM studio hari ini, 6 booking terkonfirmasi.' },
        'RTN-13': { checked: true, note: 'Upload 1 reels behind-the-scenes & 3 IG Story Elanor Photostudio.' },
      },
    },
    [`USR-004::${d1}`]: {
      userId: 'USR-004',
      date: d1,
      items: {
        'RTN-07': { checked: true, note: '12 bukti transaksi proyek & studio divalidasi.' },
        'RTN-08': { checked: true, note: 'BSI & SeaBank cocok, kas tunai selisih Rp 45rb (bon parkir).' },
        'RTN-09': { checked: true, note: 'Neraca 3 entitas seimbang & invoice termin 2 BSD disiapkan.' },
      },
    },
    [`USR-005::${d1}`]: {
      userId: 'USR-005',
      date: d1,
      items: {
        'RTN-10': { checked: true, note: 'Ruang kantor, toilet & area umum bersih rapi.' },
        'RTN-11': { checked: true, note: 'Air galon diganti & minuman tamu/staf siap.' },
      },
    },
    [`USR-002::${today}`]: {
      userId: 'USR-002',
      date: today,
      items: {
        'RTN-01': { checked: true, note: 'Finalisasi view 3D ruang keluarga klien BSD.' },
        'RTN-02': { checked: true, note: 'Laporan progres plesteran lantai 2 mencapai 85%.' },
      },
    },
    [`USR-003::${today}`]: {
      userId: 'USR-003',
      date: today,
      items: {
        'RTN-05': { checked: true, note: 'Opening studio & cek kebersihan area set selesai.' },
        'RTN-12': { checked: true, note: 'Sementara 11 chat masuk hingga siang.' },
      },
    },
    [`USR-004::${today}`]: {
      userId: 'USR-004',
      date: today,
      items: {
        'RTN-07': { checked: true, note: 'Jurnal belanja besi & cat Bintaro valid.' },
        'RTN-08': { checked: true, note: 'Bon parkir Rp 45rb kemarin sudah dibukukan, kas klop 100%.' },
        'RTN-09': { checked: true, note: 'Neraca Studio & Inti terekonsiliasi.' },
      },
    },
    [`USR-005::${today}`]: {
      userId: 'USR-005',
      date: today,
      items: {
        'RTN-10': { checked: true, note: 'Area kantor, meja kerja & toilet sudah dibersihkan pagi.' },
      },
    },
  };

  // Seed Special Tasks (Statuses: PENDING | PROSES | SELESAI)
  const specialTasks: SpecialTask[] = [
    {
      id: 'TSK-001',
      picId: 'USR-004',
      title: 'Rekonsiliasi selisih kas tunai Studio & kirim invoice termin 2 BSD',
      description:
        'Cocokkan bon operasional kurir Rp 45.000 pada kas tunai Elanor Photostudio dan kirimkan invoice resmi termin 2 klien proyek BSD beserta lampiran progres.',
      dueDate: today,
      points: 20,
      status: 'SELESAI',
      resultNote:
        'Bon parkir Rp 45.000 sudah masuk jurnal kas studio, saldo Kas Tunai/BSI/SeaBank klop 100%, dan invoice termin 2 BSD terkirim ke klien.',
      createdBy: 'USR-001',
      createdAt: `${d1}T16:30:00.000Z`,
      completedAt: `${today}T10:15:00.000Z`,
    },
    {
      id: 'TSK-002',
      picId: 'USR-002',
      title: 'Finalisasi revisi RAB kusen aluminium & arsip lengkap nota pekan ini',
      description:
        'Bandingkan penawaran 2 vendor kusen aluminium agar sisa margin RAB tetap >= 24%, lalu unggah seluruh arsip foto progres dan nota proyek Bintaro ke folder mingguan.',
      dueDate: d1,
      points: 25,
      status: 'PROSES',
      resultNote: '1 vendor sudah kirim penawaran final, menunggu 1 vendor lagi pukul 13.00.',
      createdBy: 'USR-001',
      createdAt: `${d2}T14:00:00.000Z`,
    },
    {
      id: 'TSK-003',
      picId: 'USR-002',
      title: 'Kirim paket render 3D final ruang tamu & dapur klien Kemang',
      description:
        'Export minimal 4 sudut render 3D resolusi tinggi beserta keterangan material finishing untuk approval klien sebelum masuk tahap RAB.',
      dueDate: tomorrow,
      points: 15,
      status: 'PENDING',
      resultNote: '',
      createdBy: 'USR-001',
      createdAt: `${today}T08:40:00.000Z`,
    },
  ];

  // Seed Director 3-Cadence KPI Records
  const allDaily = DAILY_ITEMS.map((i) => i.id);

  const dailyRecords: Record<string, PeriodRecord> = {
    [d3]: buildDirectorRecord(
      'daily',
      d3,
      allDaily.filter((id) => !['d_p3_qc_blocker', 'd_p2_eskalasi_blocker'].includes(id)),
      {
        d_p1_studio_kas: 'Kas Tunai, BSI, SeaBank cocok 100% bersama Khanistya.',
        d_p4_rekap:
          'Rekap hari ini: saldo kas Studio, Project, dan Inti cocok 100% tanpa selisih. Progres desain 3D Naya, pemotretan & update medsos Riki, serta kebersihan kantor Ceu Anah sesuai standar.',
        d_p4_evaluasi:
          'Evaluasi harian: keputusan revisi material klien BSD sempat tertahan hingga siang sehingga pekerjaan lapangan melambat; besok approval wajib selesai sebelum siang.',
        d_p4_rencana:
          'Rencana besok: PIC Naya finalisasi RAB kusen aluminium & arsip foto proyek, PIC Riki laporkan chat harian & jaga SOP studio, dan PIC Khanistya kirim invoice termin 2 BSD.',
      },
      true,
    ),
    [d2]: buildDirectorRecord(
      'daily',
      d2,
      allDaily.filter((id) => !['d_p3_tenaga_absensi'].includes(id)),
      {
        d_p1_project_hutang: 'Termin 2 proyek Bintaro cair ke rekening Project.',
        d_p4_rekap:
          'Rekap hari ini: pencairan termin 2 proyek Bintaro masuk tepat waktu ke rekening Project, seluruh nota belanja material sudah dicek Khanistya dan diarsip Naya.',
        d_p4_evaluasi:
          'Evaluasi harian: kedisiplinan absensi real-time harian perlu terus dijaga; apabila ada staf lupa absen, wajib segera lapor ke Direktur untuk dilakukan koreksi resmi.',
        d_p4_rencana:
          'Rencana besok: PIC Naya rapikan laporan progres Kurva-S & foto nota, PIC Riki cek kesiapan 3 sesi booking katalog & konten medsos, dan PIC Khanistya rekonsiliasi kas tunai studio.',
      },
      true,
    ),
    [d1]: buildDirectorRecord(
      'daily',
      d1,
      allDaily.filter((id) => !['d_p1_rab_margin', 'd_p3_material_stok'].includes(id)),
      {
        d_p1_studio_kas: 'Selisih kas tunai Rp 45.000 (bon parkir kurir menyusul).',
        d_p4_rekap:
          'Rekap hari ini: ditemukan selisih kas tunai studio Rp 45.000 dari bon parkir kurir dan 2 nota belanja proyek Bintaro belum masuk folder arsip harian.',
        d_p4_evaluasi:
          'Evaluasi harian: bukti bon operasional kecil harus dibukukan hari yang sama oleh Finance agar neraca studio tidak tertunda dan laporan proyek tetap rapi.',
        d_p4_rencana:
          'Rencana besok: PIC Naya tuntaskan revisi RAB kusen aluminium & unggah nota, PIC Khanistya bereskan jurnal kas tunai studio, PIC Riki pastikan SOP opening 08:00.',
      },
      true,
    ),
    [today]: buildDirectorRecord(
      'daily',
      today,
      [
        'd_p1_studio_neraca',
        'd_p1_studio_kas',
        'd_p1_studio_jurnal',
        'd_p1_studio_hutang',
        'd_p1_project_neraca',
        'd_p1_project_kas',
        'd_p1_project_jurnal',
        'd_p1_inti_neraca',
        'd_p1_inti_kas',
        'd_p1_rab_realisasi',
        'd_p2_client_lead',
        'd_p2_client_touchpoint',
        'd_p2_delegasi_mandat',
        'd_p3_fisik_laporan',
        'd_p3_tenaga_absensi',
        'd_p3_material_nota',
        'd_p3_arsip_foto',
        'd_p4_rekap',
        'd_p4_evaluasi',
      ],
      {
        d_p1_studio_kas: 'Kas Tunai, BSI, SeaBank cocok 100%; bon parkir kemarin sudah masuk jurnal.',
        d_p2_client_touchpoint: 'Invoice termin 2 klien BSD terkirim oleh Khanistya.',
        d_p3_fisik_laporan: 'Plesteran lantai 2 mencapai 85%, desain 3D BSD final.',
        d_p4_rekap:
          'Rekap hari ini: Khanistya menyelesaikan rekonsiliasi kas studio 100% dan mengirim invoice termin 2 BSD, sementara Naya merampungkan render 3D klien BSD.',
        d_p4_evaluasi: 'Perlu percepat perbandingan vendor kusen aluminium hari ini',
      },
      false,
    ),
  };

  const weeklyRecords: Record<string, PeriodRecord> = {
    [prevSat1]: buildDirectorRecord(
      'weekly',
      prevSat1,
      ['w_rekonsiliasi', 'w_audit_proyek', 'w_journey_sop', 'w_skoring_akar', 'w_rencana_pekan'],
      {
        w_rekonsiliasi: 'Seluruh kas lintas entitas terekonsiliasi 100% bersama Khanistya.',
        w_skoring_akar:
          'Evaluasi kinerja mingguan menunjukkan ritme kontrol operasional lintas unit berada di rata-rata skor 91 poin. Rekonsiliasi kas Elanor Photostudio, Elanor Diraya, dan Perusahaan Inti tuntas tanpa selisih. Akar masalah utama minggu ini adalah keterlambatan pengumpulan 2 nota material dari lapangan yang menghambat pembaruan RAB harian.',
        w_rencana_pekan:
          'Prioritas pekan depan yang dikunci: (1) PIC Naya Dwi Alfitri mengunci perbandingan vendor kusen aluminium dan merapikan arsip foto serta nota harian sebelum pukul 16.30, (2) PIC Riki Kurniadi menjaga SOP opening studio pukul 08.00, laporan chat harian, serta update medsos studio, dan (3) PIC Khanistya memastikan seluruh invoice termin terkirim H+0.',
      },
      true,
    ),
    [curSat]: buildDirectorRecord(
      'weekly',
      curSat,
      ['w_rekonsiliasi', 'w_audit_proyek', 'w_journey_sop', 'w_skoring_akar'],
      {
        w_rekonsiliasi: 'Rekonsiliasi Studio & Inti tuntas; finalisasi kas proyek sore ini.',
        w_skoring_akar:
          'Evaluasi kinerja mingguan berjalan stabil di atas 88 poin dengan peningkatan ketepatan waktu absensi tim sejak penetapan jam standar 08:00 WIB. Akar masalah utama minggu ini masih berada pada kelengkapan bukti bon kecil di lapangan dan penawaran vendor kusen yang sempat melewati tenggat harian.',
      },
      false,
    ),
  };

  const monthlyRecords: Record<string, PeriodRecord> = {
    [prevMonth1]: buildDirectorRecord(
      'monthly',
      prevMonth1,
      ['m_tutup_buku', 'm_rab_rap', 'm_audit_sdm', 'm_evaluasi_direktur', 'm_rencana_cash'],
      {
        m_tutup_buku: 'Tutup buku 3 entitas selesai tepat waktu, profit transfer dilakukan.',
        m_rab_rap: 'Rata-rata margin proyek terjaga di 24,8%.',
        m_evaluasi_direktur:
          'Evaluasi kinerja bulanan direktur menunjukkan disiplin kontrol operasional lintas entitas Elanor Diraya dan Elanor Photostudio berada pada jalur optimal. Audit kas harian bersama Khanistya berhasil menurunkan selisih pencatatan tunai maupun transfer BSI/SeaBank hingga nol pada akhir periode tutup buku. Dari sisi proyek bersama Naya Dwi Alfitri, rata-rata realisasi belanja masih terjaga di bawah RAP sehingga proyeksi margin bersih bertahan di kisaran 25%. Di unit studio bersama Riki Kurniadi, standar SOP pemotretan, laporan chat harian, dan update medsos terjaga baik; root cause utama bulan depan adalah mempercepat arsip nota lapangan.',
        m_rencana_cash:
          'Rencana strategis dan cash-requirement bulan depan disusun untuk menjaga likuiditas tiga entitas sekaligus mempercepat pertumbuhan pendapatan. Kebutuhan kas total bulan depan diestimasi sebesar Rp 185 juta, terdiri dari alokasi belanja material finishing proyek Bintaro Rp 95 juta, payroll serta operasional rutin studio dan perusahaan inti Rp 55 juta, serta dana cadangan proyek sebesar Rp 35 juta. Target strategis direktur: menutup minimal 2 kontrak desain-bangun baru, menaikkan utilisasi booking Elanor Photostudio sebesar 15%, dan memastikan kepatuhan absensi 08:00-17:00 WIB di seluruh unit.',
      },
      true,
    ),
    [curMonth]: buildDirectorRecord(
      'monthly',
      curMonth,
      ['m_tutup_buku', 'm_rab_rap'],
      {
        m_tutup_buku: 'Draft tutup buku 3 entitas siap review akhir tanggal 25.',
      },
      false,
    ),
  };

  const defaultHolidays: HolidayEntry[] = [
    { date: `${year}-12-25`, label: 'Hari Raya Natal' },
    { date: `${year + 1}-01-01`, label: 'Tahun Baru Masehi' },
  ];

  // Light sample payroll adjustment so overtime & kasbon formulas are immediately testable
  const firstOfMonth = `${curMonth}-01`;
  const payrollPeriodKey = `${firstOfMonth}__${today}`;

  return {
    version: 8,
    users,
    attendance,
    routines,
    specialTasks,
    records: {
      daily: dailyRecords,
      weekly: weeklyRecords,
      monthly: monthlyRecords,
    },
    payrollAdjustments: {
      [`${payrollPeriodKey}::USR-003`]: {
        jamLembur: 1.5,
        potonganKasbon: 100000,
        piutangPotongan: 0,
        note: 'Lembur sesi foto sore 1.5 jam; kasbon operasional tgl 10',
        paymentStatus: 'BELUM DIBAYAR',
        updatedAt: `${today}T08:00:00.000Z`,
        updatedBy: 'USR-001',
      },
    },
    payrollSnapshots: {},
    syncQueue: [],
    settings: {
      appsScriptUrl: defaultAppsScriptUrl,
      holidays: defaultHolidays,
      workStartTime: '08:00',
      workEndTime: '17:00',
    },
  };
}
