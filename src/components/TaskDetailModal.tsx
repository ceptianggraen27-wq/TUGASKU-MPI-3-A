import { useEffect } from 'react';
import { Pencil, Trash2, X } from 'lucide-react';
import { TaskItem, TaskStatus } from '../types/task';
import {
  formatFullDateTime,
  formatIndonesianDate,
  formatIndonesianDateTime,
  formatRelativeDeadline,
  getDeadlineUrgency,
} from '../utils/taskUtils';
import { QuickStatusSelect, UrgencyLabel } from './StatusComponents';

interface TaskDetailModalProps {
  task: TaskItem | null;
  now: Date;
  onClose: () => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (task: TaskItem) => void;
  onChangeStatus: (taskId: string, status: TaskStatus) => void;
}

export function TaskDetailModal({
  task,
  now,
  onClose,
  onEdit,
  onDelete,
  onChangeStatus,
}: TaskDetailModalProps) {
  useEffect(() => {
    if (!task) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [task, onClose]);

  if (!task) return null;

  const urgency = getDeadlineUrgency(task, now);
  const relativeDeadline = formatRelativeDeadline(task, now);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-lg">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium text-blue-700">{task.mataKuliah}</p>
            <h2 id="task-detail-title" className="text-lg font-bold text-slate-900 break-words">
              {task.judul}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail tugas"
            className="p-2 min-h-[36px] min-w-[36px] text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Status & Urgency Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="space-y-1">
              <span className="block text-xs font-medium text-slate-500">Status Pengerjaan</span>
              <div className="flex flex-wrap items-center gap-2">
                <QuickStatusSelect
                  value={task.status}
                  onChange={(status) => onChangeStatus(task.id, status)}
                  ariaLabel={`Ubah status ${task.judul}`}
                />
                <UrgencyLabel urgency={urgency} />
              </div>
            </div>
            {relativeDeadline && (
              <div className="text-right">
                <span className="block text-xs text-slate-500">Keterangan Waktu</span>
                <span
                  className={`text-xs font-semibold ${
                    urgency === 'terlambat'
                      ? 'text-red-600'
                      : urgency === 'segera'
                      ? 'text-amber-700'
                      : 'text-slate-700'
                  }`}
                >
                  {relativeDeadline}
                </span>
              </div>
            )}
          </div>

          {/* Structured Metadata */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs font-medium text-slate-500">Mata Kuliah</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{task.mataKuliah}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Nama Dosen</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {task.namaDosen || <span className="text-slate-400 font-normal">Tidak diisi</span>}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Tanggal Pemberian</dt>
              <dd className="mt-0.5 font-mono text-xs text-slate-800 tabular-nums">
                {task.tanggalPemberian ? (
                  formatIndonesianDate(task.tanggalPemberian)
                ) : (
                  <span className="font-sans text-slate-400">Tidak diisi</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Tanggal Pengumpulan (Deadline)</dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                {formatIndonesianDateTime(task.tanggalPengumpulan)}
              </dd>
            </div>
          </dl>

          {/* Description */}
          <div>
            <h3 className="text-xs font-medium text-slate-500 mb-1.5">Deskripsi Tugas</h3>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {task.deskripsi ? (
                task.deskripsi
              ) : (
                <span className="text-slate-400 italic">Tidak ada catatan atau deskripsi tambahan.</span>
              )}
            </div>
          </div>

          {/* Audit Timestamps */}
          <div className="pt-3 border-t border-slate-100 text-xs text-slate-400 space-y-1">
            <p>Dibuat: {formatFullDateTime(task.createdAt)}</p>
            <p>Terakhir diperbarui: {formatFullDateTime(task.updatedAt)}</p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onDelete(task)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-sm font-medium text-red-600 hover:bg-red-50 border border-red-200 rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Hapus</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-[40px] text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => onEdit(task)}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
              <span>Edit Tugas</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
