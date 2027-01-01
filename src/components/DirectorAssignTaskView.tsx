import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
} from 'lucide-react';
import { formatPoints } from '../data/kpiTemplate';
import { AppData, SpecialTask, SpecialTaskStatus } from '../types';
import { formatDateMediumID, getTodayKey } from '../utils/storage';

interface DirectorAssignTaskViewProps {
  data: AppData;
  directorId: string;
  preselectedPicId?: string | null;
  onAddSpecialTask: (
    task: Omit<SpecialTask, 'id' | 'createdAt' | 'status' | 'resultNote'>,
  ) => void;
  onUpdateSpecialTask: (
    taskId: string,
    patch: Partial<Pick<SpecialTask, 'status' | 'resultNote'>>,
  ) => void;
  onDeleteSpecialTask: (taskId: string) => void;
}

export const DirectorAssignTaskView: React.FC<DirectorAssignTaskViewProps> = ({
  data,
  directorId,
  preselectedPicId,
  onAddSpecialTask,
  onUpdateSpecialTask,
  onDeleteSpecialTask,
}) => {
  const today = getTodayKey();
  const activeEmployees = useMemo(
    () => data.users.filter((u) => u.role === 'STAF' && u.active),
    [data.users],
  );

  const [picId, setPicId] = useState(
    preselectedPicId || activeEmployees[0]?.id || '',
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [points, setPoints] = useState('20');
  const [formMsg, setFormMsg] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  const [filterPic, setFilterPic] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | SpecialTaskStatus>(
    'all',
  );
  const [carryOverOnly, setCarryOverOnly] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedPicId) {
      setPicId(preselectedPicId);
    }
  }, [preselectedPicId]);

  const userMap = useMemo(
    () => new Map(data.users.map((u) => [u.id, u])),
    [data.users],
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);

    if (!picId) {
      setFormMsg({ type: 'error', text: 'Pilih PIC staf terlebih dahulu.' });
      return;
    }
    if (!title.trim()) {
      setFormMsg({ type: 'error', text: 'Judul tugas wajib diisi.' });
      return;
    }
    if (!description.trim()) {
      setFormMsg({
        type: 'error',
        text: 'Deskripsi pekerjaan lengkap wajib diisi agar PIC memiliki arahan jelas.',
      });
      return;
    }
    const pts = Math.max(1, Math.min(100, Number(points) || 15));

    onAddSpecialTask({
      picId,
      title: title.trim(),
      description: description.trim(),
      dueDate: dueDate || today,
      points: pts,
      createdBy: directorId,
    });

    setTitle('');
    setDescription('');
    setDueDate(today);
    setPoints('20');
    setFormMsg({
      type: 'success',
      text: `Tugas khusus berhasil dikirim ke ${userMap.get(picId)?.name ?? 'PIC'}.`,
    });
  };

  const filteredTasks = useMemo(() => {
    return [...data.specialTasks]
      .filter((t) => {
        if (filterPic !== 'all' && t.picId !== filterPic) return false;
        if (filterStatus !== 'all' && t.status !== filterStatus) return false;
        if (carryOverOnly && !(t.dueDate < today && t.status !== 'SELESAI')) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aCo = a.dueDate < today && a.status !== 'SELESAI' ? 0 : 1;
        const bCo = b.dueDate < today && b.status !== 'SELESAI' ? 0 : 1;
        if (aCo !== bCo) return aCo - bCo;
        if (a.status === 'SELESAI' && b.status !== 'SELESAI') return 1;
        if (a.status !== 'SELESAI' && b.status === 'SELESAI') return -1;
        return a.dueDate < b.dueDate ? -1 : 1;
      });
  }, [data.specialTasks, filterPic, filterStatus, carryOverOnly, today]);

  const carryOverTotal = data.specialTasks.filter(
    (t) => t.dueDate < today && t.status !== 'SELESAI',
  ).length;

  return (
    <div className="space-y-4">
      {/* Assign Special Task Form */}
      <section className="v5-hero-card p-5 sm:p-6">
        <div className="pb-4 border-b border-[#D8E5F3]">
          <h2 className="text-lg sm:text-xl font-bold text-[#0D213A] tracking-tight">
            Beri Tugas Khusus ke Staf
          </h2>
          <p className="text-xs sm:text-sm text-[#566D8B] mt-0.5">
            PIC wajib mengisi catatan hasil sebelum menandai SELESAI. Tugas yang
            belum tuntas melewati tenggat otomatis masuk Carry-Over tanpa
            duplikasi.
          </p>
        </div>

        <form onSubmit={handleCreate} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label
                htmlFor="task-pic"
                className="block text-xs font-semibold text-[#0D213A] mb-1.5"
              >
                PIC Staf
              </label>
              <select
                id="task-pic"
                value={picId}
                onChange={(e) => setPicId(e.target.value)}
                className="w-full h-11 px-3 text-sm bg-white border-[1.5px] border-[#BCD5F5] rounded-[10px] text-[#0D213A] focus:border-[#1565D8] focus:outline-none"
              >
                {activeEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.id} · {emp.unit})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-due"
                className="block text-xs font-semibold text-[#0D213A] mb-1.5"
              >
                Tanggal / Tenggat
              </label>
              <input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-11 px-3 text-sm font-mono-num bg-white border-[1.5px] border-[#BCD5F5] rounded-[10px] text-[#0D213A] focus:border-[#1565D8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="task-points"
                className="block text-xs font-semibold text-[#0D213A] mb-1.5"
              >
                Bobot Poin Tugas
              </label>
              <input
                id="task-points"
                type="number"
                min={1}
                max={100}
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                className="w-full h-11 px-3 text-sm font-mono-num bg-white border-[1.5px] border-[#BCD5F5] rounded-[10px] text-[#0D213A] focus:border-[#1565D8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="task-title"
              className="block text-xs font-semibold text-[#0D213A] mb-1.5"
            >
              Judul Tugas
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Finalisasi RAB kusen aluminium & arsip nota proyek"
              className="w-full h-11 px-3.5 text-sm bg-white border-[1.5px] border-[#BCD5F5] rounded-[10px] text-[#0D213A] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:ring-[3px] focus:ring-[#1565D8]/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="task-desc"
              className="block text-xs font-semibold text-[#0D213A] mb-1.5"
            >
              Deskripsi Pekerjaan Lengkap
            </label>
            <textarea
              id="task-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan ruang lingkup, standar output, dan bukti yang harus dilaporkan PIC..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border-[1.5px] border-[#BCD5F5] rounded-[10px] text-[#0D213A] placeholder:text-[#94A8C1] focus:border-[#1565D8] focus:ring-[3px] focus:ring-[#1565D8]/15 focus:outline-none resize-y leading-relaxed"
            />
          </div>

          {formMsg && (
            <div
              className={`p-3 rounded-[10px] border text-xs sm:text-sm flex items-center gap-2 ${
                formMsg.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {formMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span>{formMsg.text}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="v5-btn-primary h-11 px-5 inline-flex items-center gap-2 text-xs sm:text-sm font-bold rounded-[12px]"
            >
              <Plus className="w-4 h-4" />
              <span>Kirim Tugas Khusus</span>
            </button>
          </div>
        </form>
      </section>

      {/* Task Board */}
      <section className="v5-card overflow-hidden">
        <div className="px-5 sm:px-6 py-4 bg-[#F7FAFF] border-b border-[#D8E5F3] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0D213A]">
              Daftar Tugas Khusus Tim ({filteredTasks.length})
            </h3>
            <p className="text-xs text-[#566D8B] mt-0.5">
              Pantau status PENDING / PROSES / SELESAI, Carry-Over, dan catatan
              hasil PIC.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterPic}
              onChange={(e) => setFilterPic(e.target.value)}
              aria-label="Filter PIC"
              className="h-9 px-3 text-xs font-semibold bg-white border-[1.5px] border-[#BCD5F5] rounded-[9px] text-[#0D213A] focus:border-[#1565D8] focus:outline-none"
            >
              <option value="all">Semua PIC</option>
              {activeEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(e.target.value as 'all' | SpecialTaskStatus)
              }
              aria-label="Filter status tugas"
              className="h-9 px-3 text-xs font-semibold bg-white border-[1.5px] border-[#BCD5F5] rounded-[9px] text-[#0D213A] focus:border-[#1565D8] focus:outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="PENDING">PENDING</option>
              <option value="PROSES">PROSES</option>
              <option value="SELESAI">SELESAI</option>
            </select>

            <button
              type="button"
              onClick={() => setCarryOverOnly((v) => !v)}
              aria-pressed={carryOverOnly}
              className={`h-9 px-3.5 text-xs font-bold rounded-[9px] border-[1.5px] transition-colors whitespace-nowrap ${
                carryOverOnly
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-white text-[#566D8B] border-[#D8E5F3] hover:border-[#BCD5F5] hover:text-[#0D213A]'
              }`}
            >
              Carry-Over ({carryOverTotal})
            </button>
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm text-[#566D8B]">
            Tidak ada tugas khusus pada filter ini.
          </div>
        ) : (
          <div className="divide-y divide-[#E9F1FA]">
            {filteredTasks.map((task) => {
              const pic = userMap.get(task.picId);
              const isCarryOver =
                task.dueDate < today && task.status !== 'SELESAI';
              const isDeleting = confirmDeleteId === task.id;

              return (
                <div
                  key={task.id}
                  className={`p-5 sm:p-6 space-y-3 ${
                    isCarryOver ? 'bg-amber-50/40' : 'bg-white'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className="font-bold text-[#1565D8]">
                          {pic?.name ?? task.picId}
                        </span>
                        {pic && (
                          <>
                            <span className="text-[#BCD5F5]">·</span>
                            <span className="text-[#566D8B] font-mono-num">
                              {pic.id} · Unit {pic.unit}
                            </span>
                          </>
                        )}
                        <span className="text-[#BCD5F5]">·</span>
                        <span
                          className={`font-mono-num ${
                            isCarryOver
                              ? 'text-amber-700 font-bold inline-flex items-center gap-1'
                              : 'text-[#566D8B]'
                          }`}
                        >
                          {isCarryOver && (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          )}
                          {isCarryOver ? 'Carry-Over · ' : 'Tenggat '}
                          {formatDateMediumID(task.dueDate)}
                        </span>
                        <span className="text-[#BCD5F5]">·</span>
                        <span className="font-mono-num font-bold text-[#0E4CAD] bg-[#E8F1FC] border border-[#BCD5F5] px-2 py-0.5 rounded-[6px]">
                          {formatPoints(task.points)} poin
                        </span>
                      </div>

                      <h4 className="text-sm sm:text-base font-bold text-[#0D213A]">
                        {task.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-[#566D8B] leading-relaxed whitespace-pre-line">
                        {task.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-start">
                      <select
                        value={task.status}
                        onChange={(e) =>
                          onUpdateSpecialTask(task.id, {
                            status: e.target.value as SpecialTaskStatus,
                          })
                        }
                        aria-label={`Ubah status ${task.title}`}
                        className={`h-9 px-2.5 text-xs font-mono-num font-bold rounded-[9px] border-[1.5px] focus:outline-none ${
                          task.status === 'SELESAI'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : task.status === 'PROSES'
                              ? 'bg-[#E8F1FC] border-[#BCD5F5] text-[#1565D8]'
                              : 'bg-[#F7FAFF] border-[#D8E5F3] text-[#0D213A]'
                        }`}
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="PROSES">PROSES</option>
                        <option value="SELESAI">SELESAI</option>
                      </select>

                      {isDeleting ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSpecialTask(task.id);
                              setConfirmDeleteId(null);
                            }}
                            className="h-9 px-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-[9px]"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-9 px-2 text-xs font-semibold text-[#566D8B] bg-white border border-[#D8E5F3] rounded-[9px]"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(task.id)}
                          aria-label={`Hapus tugas ${task.title}`}
                          className="h-9 w-9 inline-flex items-center justify-center rounded-[9px] border-[1.5px] border-[#D8E5F3] bg-white text-[#8FA6C4] hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-3 rounded-[10px] bg-[#F7FAFF] border border-[#D8E5F3] text-xs sm:text-sm">
                    <span className="font-bold text-[#0E4CAD]">
                      Catatan Hasil PIC:
                    </span>{' '}
                    {task.resultNote.trim() ? (
                      <span className="text-[#0D213A]">{task.resultNote}</span>
                    ) : (
                      <span className="text-[#8FA6C4] italic">
                        Belum diisi oleh PIC.
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
