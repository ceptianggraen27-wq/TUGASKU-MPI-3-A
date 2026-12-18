import React, { useEffect, useRef, useState } from 'react';
import { CloudUpload, Download, Info, LogOut, Sliders, Trash2, Upload, User } from 'lucide-react';
import { BLUEPRINT_LIMITS } from '../firebase';
import { AppPreferences, PROJECT_INFO, SortOrder, TaskItem, UserProfile } from '../types/task';

interface SettingsViewProps {
  profile: UserProfile;
  userEmail: string | null;
  preferences: AppPreferences;
  tasksCount: number;
  localTasksCount: number;
  onSaveProfile: (profile: UserProfile) => Promise<void>;
  onSavePreferences: (prefs: AppPreferences) => Promise<void>;
  onExportTasks: () => void;
  onImportTasks: (tasks: TaskItem[]) => Promise<void>;
  onMigrateLocalTasks: () => Promise<void>;
  onRequestClearAll: () => void;
  onSignOut: () => Promise<void>;
  onShowToast: (type: 'success' | 'error', message: string) => void;
}

export function SettingsView({
  profile,
  userEmail,
  preferences,
  tasksCount,
  localTasksCount,
  onSaveProfile,
  onSavePreferences,
  onExportTasks,
  onImportTasks,
  onMigrateLocalTasks,
  onRequestClearAll,
  onSignOut,
  onShowToast,
}: SettingsViewProps) {
  const [nama, setNama] = useState(profile.nama);
  const [nim, setNim] = useState(profile.nim);
  const [kelas, setKelas] = useState(profile.kelas);
  const [institusi, setInstitusi] = useState(profile.institusi);

  const [defaultTime, setDefaultTime] = useState(preferences.defaultDeadlineTime);
  const [defaultSort, setDefaultSort] = useState<SortOrder>(preferences.defaultSortOrder);

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);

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

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      onShowToast('error', 'Nama pengguna tidak boleh kosong.');
      return;
    }
    setIsSavingProfile(true);
    try {
      await onSaveProfile({
        ...profile,
        nama: nama.trim().slice(0, BLUEPRINT_LIMITS.NAMA_MAX),
        nim: nim.trim().slice(0, BLUEPRINT_LIMITS.NIM_MAX),
        kelas: kelas.trim().slice(0, BLUEPRINT_LIMITS.KELAS_MAX),
        institusi: institusi.trim().slice(0, BLUEPRINT_LIMITS.INSTITUSI_MAX),
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePreferencesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPrefs(true);
    try {
      await onSavePreferences({
        defaultDeadlineTime: defaultTime || '23:59',
        defaultSortOrder: defaultSort,
      });
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          onShowToast('error', 'Format file cadangan tidak valid.');
          return;
        }
        await onImportTasks(parsed as TaskItem[]);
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

  const handleMigrateClick = async () => {
    setIsMigrating(true);
    try {
      await onMigrateLocalTasks();
    } finally {
      setIsMigrating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Pengaturan</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Kelola akun Google, profil mahasiswa, preferensi jadwal, cadangan data cloud, dan informasi proyek aplikasi.
        </p>
      </div>

      {/* 1. Akun & Profil Pengguna */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <User className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">Akun & Profil Pengguna</h2>
              <p className="text-xs text-slate-500">
                {userEmail
                  ? `Terhubung dengan akun ${userEmail} · Tersimpan aman di Firebase`
                  : 'Informasi profil mahasiswa yang tersimpan di akun Anda.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-slate-700 hover:text-red-700 bg-white border border-slate-200 hover:border-red-200 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Keluar Akun</span>
          </button>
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
                maxLength={BLUEPRINT_LIMITS.NAMA_MAX}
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
                maxLength={BLUEPRINT_LIMITS.NIM_MAX}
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
                maxLength={BLUEPRINT_LIMITS.KELAS_MAX}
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
                maxLength={BLUEPRINT_LIMITS.INSTITUSI_MAX}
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
              disabled={isSavingProfile}
              className="px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {isSavingProfile ? 'Menyimpan...' : 'Simpan Profil'}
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
              disabled={isSavingPrefs}
              className="px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {isSavingPrefs ? 'Menyimpan...' : 'Simpan Preferensi'}
            </button>
          </div>
        </form>
      </section>

      {/* 3. Penyimpanan Cloud & Cadangan Data */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Penyimpanan Cloud & Cadangan Data</h2>
            <p className="text-xs text-slate-500">
              Data tersinkronisasi aman di Firebase Firestore ({tasksCount} tugas tersimpan di akun Anda).
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {localTasksCount > 0 && (
            <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-blue-900">
                Ditemukan <strong className="tabular-nums">{localTasksCount}</strong> tugas dari penyimpanan browser sebelumnya. Pindahkan ke akun Firebase Anda?
              </p>
              <button
                type="button"
                onClick={handleMigrateClick}
                disabled={isMigrating}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isMigrating ? 'Memindahkan...' : 'Pindahkan ke Cloud'}</span>
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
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
