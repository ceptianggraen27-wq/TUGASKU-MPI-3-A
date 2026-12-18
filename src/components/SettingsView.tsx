import React, { useEffect, useRef, useState } from 'react';
import { Download, Info, Sliders, Trash2, Upload, User } from 'lucide-react';
import { AppPreferences, PROJECT_INFO, SortOrder, TaskItem, UserProfile } from '../types/task';

interface SettingsViewProps {
  profile: UserProfile;
  preferences: AppPreferences;
  tasksCount: number;
  onSaveProfile: (profile: UserProfile) => void;
  onSavePreferences: (prefs: AppPreferences) => void;
  onExportTasks: () => void;
  onImportTasks: (tasks: TaskItem[]) => void;
  onRequestClearAll: () => void;
  onShowToast: (type: 'success' | 'error', message: string) => void;
}

export function SettingsView({
  profile,
  preferences,
  tasksCount,
  onSaveProfile,
  onSavePreferences,
  onExportTasks,
  onImportTasks,
  onRequestClearAll,
  onShowToast,
}: SettingsViewProps) {
  const [nama, setNama] = useState(profile.nama);
  const [nim, setNim] = useState(profile.nim);
  const [kelas, setKelas] = useState(profile.kelas);
  const [institusi, setInstitusi] = useState(profile.institusi);

  const [defaultTime, setDefaultTime] = useState(preferences.defaultDeadlineTime);
  const [defaultSort, setDefaultSort] = useState<SortOrder>(preferences.defaultSortOrder);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setNama(profile.nama);
    setNim(profile.nim);
    setKelas(profile.kelas);
    setInstitusi(profile.institusi);
  }, [profile]);

  useEffect(() => {
    setDefaultTime(preferences.defaultDeadlineTime);
    setDefaultSort(preferences.defaultSortOrder);
  }, [preferences]);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      onShowToast('error', 'Nama pengguna tidak boleh kosong.');
      return;
    }
    onSaveProfile({
      ...profile,
      nama: nama.trim(),
      nim: nim.trim(),
      kelas: kelas.trim(),
      institusi: institusi.trim(),
    });
  };

  const handlePreferencesSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePreferences({
      defaultDeadlineTime: defaultTime || '23:59',
      defaultSortOrder: defaultSort,
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          onShowToast('error', 'Format file cadangan tidak valid.');
          return;
        }
        const validTasks: TaskItem[] = parsed.filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            typeof item.judul === 'string' &&
            typeof item.mataKuliah === 'string' &&
            typeof item.tanggalPengumpulan === 'string' &&
            typeof item.status === 'string'
        );
        if (validTasks.length === 0 && parsed.length > 0) {
          onShowToast('error', 'Tidak ditemukan data tugas yang valid di dalam file.');
          return;
        }
        onImportTasks(validTasks);
      } catch {
        onShowToast('error', 'Gagal membaca file JSON. Pastikan file tidak rusak.');
      } finally {
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Pengaturan</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Kelola profil pengguna, preferensi jadwal, cadangan data, dan informasi proyek aplikasi.
        </p>
      </div>

      {/* 1. Profil Pengguna (Editable) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2.5">
          <User className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">Profil Pengguna</h2>
            <p className="text-xs text-slate-500">
              Informasi ini dapat diubah kapan saja dan digunakan untuk sapaan pada Dashboard.
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-nama" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Lengkap <span className="text-red-600">*</span>
              </label>
              <input
                id="prof-nama"
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Nama mahasiswa"
                className="w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="prof-nim" className="block text-xs font-semibold text-slate-700 mb-1.5">
                NIM <span className="font-normal text-slate-400">(opsional)</span>
              </label>
              <input
                id="prof-nim"
                type="text"
                value={nim}
                onChange={(e) => setNim(e.target.value)}
                placeholder="Contoh: 2530109001"
                className="w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="prof-kelas" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kelas / Program Studi <span className="font-normal text-slate-400">(opsional)</span>
              </label>
              <input
                id="prof-kelas"
                type="text"
                value={kelas}
                onChange={(e) => setKelas(e.target.value)}
                placeholder="Contoh: MPI 3A"
                className="w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="prof-institusi" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kampus / Institusi <span className="font-normal text-slate-400">(opsional)</span>
              </label>
              <input
                id="prof-institusi"
                type="text"
                value={institusi}
                onChange={(e) => setInstitusi(e.target.value)}
                placeholder="Contoh: UIN Siber Syekh Nurjati Cirebon"
                className="w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
            >
              Simpan Profil
            </button>
          </div>
        </form>
      </section>

      {/* 2. Preferensi Dasar */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2.5">
          <Sliders className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">Preferensi Dasar</h2>
            <p className="text-xs text-slate-500">
              Atur jam batas pengumpulan bawaan dan urutan awal pada Daftar Tugas.
            </p>
          </div>
        </div>

        <form onSubmit={handlePreferencesSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pref-time" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jam Batas Pengumpulan Bawaan
              </label>
              <input
                id="pref-time"
                type="time"
                value={defaultTime}
                onChange={(e) => setDefaultTime(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="pref-sort" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Urutan Awal Daftar Tugas
              </label>
              <select
                id="pref-sort"
                value={defaultSort}
                onChange={(e) => setDefaultSort(e.target.value as SortOrder)}
                className="w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 cursor-pointer"
              >
                <option value="deadline_terdekat">Deadline Terdekat</option>
                <option value="deadline_terjauh">Deadline Terjauh</option>
                <option value="terbaru_dibuat">Terbaru Dibuat</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
            >
              Simpan Preferensi
            </button>
          </div>
        </form>
      </section>

      {/* 3. Pengelolaan Data Lokal */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Penyimpanan & Cadangan Data</h2>
            <p className="text-xs text-slate-500">
              Data tersimpan otomatis di peramban Anda ({tasksCount} tugas tercatat).
            </p>
          </div>
        </div>

        <div className="p-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportTasks}
            disabled={tasksCount === 0}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-blue-600" aria-hidden="true" />
            <span>Ekspor Data (JSON)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Pilih file JSON cadangan tugas"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4 text-blue-600" aria-hidden="true" />
            <span>Impor Data (JSON)</span>
          </button>

          {tasksCount > 0 && (
            <button
              type="button"
              onClick={onRequestClearAll}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-medium text-red-600 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors cursor-pointer sm:ml-auto"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Hapus Semua Tugas</span>
            </button>
          )}
        </div>
      </section>

      {/* 4. Informasi Aplikasi & Profil Proyek */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2.5">
          <Info className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">Informasi Aplikasi & Profil Proyek</h2>
            <p className="text-xs text-slate-500">
              Identitas penyusun dan keterangan pengembangan aplikasi TugasKu.
            </p>
          </div>
        </div>

        <dl className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 text-sm">
          <div>
            <dt className="text-xs font-medium text-slate-500">Nama Aplikasi</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">{PROJECT_INFO.namaAplikasi}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Nama Penyusun</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{PROJECT_INFO.namaPenyusun}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">NIM</dt>
            <dd className="mt-0.5 font-mono text-xs text-slate-900 tabular-nums">{PROJECT_INFO.nim}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Kelas</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{PROJECT_INFO.kelas}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Dosen Pengampu</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{PROJECT_INFO.dosenPengampu}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Institusi</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{PROJECT_INFO.institusi}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Tahun</dt>
            <dd className="mt-0.5 font-mono text-xs text-slate-900 tabular-nums">{PROJECT_INFO.tahun}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Jenis Produk</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{PROJECT_INFO.jenisProduk}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Pengguna Utama</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{PROJECT_INFO.penggunaUtama}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
