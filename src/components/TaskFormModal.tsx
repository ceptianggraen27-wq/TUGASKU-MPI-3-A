import React, { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { BLUEPRINT_LIMITS } from '../firebase';
import { TaskFormData, TaskItem, TaskStatus } from '../types/task';
import { formatTimeFromDeadline, getDateKeyFromDeadline } from '../utils/taskUtils';

interface TaskFormModalProps {
  isOpen: boolean;
  editingTask: TaskItem | null;
  initialDeadlineDate?: string;
  defaultDeadlineTime: string;
  onSave: (data: TaskFormData) => void;
  onCancel: () => void;
}

export function TaskFormModal({
  isOpen,
  editingTask,
  initialDeadlineDate,
  defaultDeadlineTime,
  onSave,
  onCancel,
}: TaskFormModalProps) {
  const [judul, setJudul] = useState('');
  const [mataKuliah, setMataKuliah] = useState('');
  const [namaDosen, setNamaDosen] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [tanggalPemberian, setTanggalPemberian] = useState('');
  const [tanggalDeadline, setTanggalDeadline] = useState('');
  const [waktuDeadline, setWaktuDeadline] = useState(defaultDeadlineTime);
  const [status, setStatus] = useState<TaskStatus>('belum_dikerjakan');
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setErrors([]);

    if (editingTask) {
      setJudul(editingTask.judul);
      setMataKuliah(editingTask.mataKuliah);
      setNamaDosen(editingTask.namaDosen);
      setDeskripsi(editingTask.deskripsi);
      setTanggalPemberian(editingTask.tanggalPemberian);
      setTanggalDeadline(getDateKeyFromDeadline(editingTask.tanggalPengumpulan));
      setWaktuDeadline(formatTimeFromDeadline(editingTask.tanggalPengumpulan));
      setStatus(editingTask.status);
    } else {
      setJudul('');
      setMataKuliah('');
      setNamaDosen('');
      setDeskripsi('');
      setTanggalPemberian('');
      setTanggalDeadline(initialDeadlineDate || '');
      setWaktuDeadline(defaultDeadlineTime || '23:59');
      setStatus('belum_dikerjakan');
    }
  }, [isOpen, editingTask, initialDeadlineDate, defaultDeadlineTime]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors: string[] = [];

    if (!judul.trim()) {
      validationErrors.push('Judul tugas wajib diisi.');
    } else if (judul.trim().length > BLUEPRINT_LIMITS.JUDUL_MAX) {
      validationErrors.push(`Judul tugas maksimal ${BLUEPRINT_LIMITS.JUDUL_MAX} karakter.`);
    }

    if (!mataKuliah.trim()) {
      validationErrors.push('Mata kuliah wajib diisi.');
    } else if (mataKuliah.trim().length > BLUEPRINT_LIMITS.MATA_KULIAH_MAX) {
      validationErrors.push(`Mata kuliah maksimal ${BLUEPRINT_LIMITS.MATA_KULIAH_MAX} karakter.`);
    }

    if (namaDosen.trim().length > BLUEPRINT_LIMITS.NAMA_DOSEN_MAX) {
      validationErrors.push(`Nama dosen maksimal ${BLUEPRINT_LIMITS.NAMA_DOSEN_MAX} karakter.`);
    }

    if (deskripsi.trim().length > BLUEPRINT_LIMITS.DESKRIPSI_MAX) {
      validationErrors.push(`Deskripsi maksimal ${BLUEPRINT_LIMITS.DESKRIPSI_MAX} karakter.`);
    }

    if (!tanggalDeadline) {
      validationErrors.push('Tanggal pengumpulan (deadline) wajib diisi.');
    }

    if (tanggalPemberian && tanggalDeadline && tanggalDeadline < tanggalPemberian) {
      validationErrors.push('Tanggal pengumpulan tidak boleh lebih awal dari tanggal pemberian tugas.');
    }

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSave({
      judul: judul.trim(),
      mataKuliah: mataKuliah.trim(),
      namaDosen: namaDosen.trim(),
      deskripsi: deskripsi.trim(),
      tanggalPemberian,
      tanggalDeadline,
      waktuDeadline: waktuDeadline || '23:59',
      status,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-lg">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="task-form-title" className="text-lg font-bold text-slate-900">
            {editingTask ? 'Edit Tugas' : 'Tambah Tugas Baru'}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup formulir"
            className="p-2 min-h-[36px] min-w-[36px] text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form id="task-form" onSubmit={handleSubmit} noValidate className="p-5 overflow-y-auto space-y-4">
          {errors.length > 0 && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs space-y-1"
            >
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                <span>Mohon periksa kembali isian formulir:</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5">
                {errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* 1. Judul tugas (wajib) */}
          <div>
            <label htmlFor="input-judul" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Judul Tugas <span className="text-red-600">*</span>
            </label>
            <input
              id="input-judul"
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.JUDUL_MAX}
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Makalah Manajemen Kurikulum"
              className="w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          {/* 2. Mata kuliah (wajib) */}
          <div>
            <label htmlFor="input-matkul" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mata Kuliah <span className="text-red-600">*</span>
            </label>
            <input
              id="input-matkul"
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.MATA_KULIAH_MAX}
              value={mataKuliah}
              onChange={(e) => setMataKuliah(e.target.value)}
              placeholder="Contoh: Manajemen Pendidikan Islam"
              className="w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          {/* 3. Nama dosen (opsional) */}
          <div>
            <label htmlFor="input-dosen" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Dosen <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <input
              id="input-dosen"
              type="text"
              maxLength={BLUEPRINT_LIMITS.NAMA_DOSEN_MAX}
              value={namaDosen}
              onChange={(e) => setNamaDosen(e.target.value)}
              placeholder="Contoh: Dr. Ahmad Fauzi, M.Pd."
              className="w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          {/* 4. Deskripsi tugas (opsional) */}
          <div>
            <label htmlFor="input-deskripsi" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Deskripsi Tugas <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <textarea
              id="input-deskripsi"
              rows={3}
              maxLength={BLUEPRINT_LIMITS.DESKRIPSI_MAX}
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Catat ketentuan format, jumlah halaman, tautan pengumpulan, atau catatan penting lainnya..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 resize-y"
            />
          </div>

          {/* 5. Tanggal pemberian (opsional) & 6. Tanggal pengumpulan / deadline (wajib) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="input-tgl-pemberian" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal Pemberian <span className="font-normal text-slate-400">(opsional)</span>
              </label>
              <input
                id="input-tgl-pemberian"
                type="date"
                value={tanggalPemberian}
                onChange={(e) => setTanggalPemberian(e.target.value)}
                className="w-full px-3 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="input-tgl-deadline" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal Pengumpulan <span className="text-red-600">*</span>
              </label>
              <input
                id="input-tgl-deadline"
                type="date"
                required
                value={tanggalDeadline}
                onChange={(e) => setTanggalDeadline(e.target.value)}
                className="w-full px-3 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="input-jam-deadline" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Batas Jam Pengumpulan
              </label>
              <input
                id="input-jam-deadline"
                type="time"
                value={waktuDeadline}
                onChange={(e) => setWaktuDeadline(e.target.value)}
                className="w-full px-3 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            {/* 7. Status pengerjaan */}
            <div>
              <label htmlFor="input-status" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Status Pengerjaan
              </label>
              <select
                id="input-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 cursor-pointer"
              >
                <option value="belum_dikerjakan">Belum Dikerjakan</option>
                <option value="sedang_dikerjakan">Sedang Dikerjakan</option>
                <option value="selesai">Selesai</option>
              </select>
            </div>
          </div>
        </form>

        {/* Footer Buttons */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 min-h-[40px] text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form="task-form"
            className="px-5 py-2 min-h-[40px] text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg transition-colors cursor-pointer"
          >
            Simpan
          </button>
        </div>
      </div>
    </div>
  );
}
