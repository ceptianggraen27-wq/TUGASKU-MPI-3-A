export type TaskStatus = 'belum_dikerjakan' | 'sedang_dikerjakan' | 'selesai';

export type DeadlineUrgency = 'normal' | 'segera' | 'terlambat';

export type SortOrder = 'deadline_terdekat' | 'deadline_terjauh' | 'terbaru_dibuat';

export type PageView = 'dashboard' | 'daftar_tugas' | 'kalender' | 'pengaturan';

export interface TaskItem {
  id: string;
  userId: string;
  judul: string;
  mataKuliah: string;
  namaDosen: string;
  deskripsi: string;
  tanggalPemberian: string; // YYYY-MM-DD or ''
  tanggalPengumpulan: string; // YYYY-MM-DDTHH:mm
  status: TaskStatus;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface TaskFormData {
  judul: string;
  mataKuliah: string;
  namaDosen: string;
  deskripsi: string;
  tanggalPemberian: string;
  tanggalDeadline: string; // YYYY-MM-DD
  waktuDeadline: string; // HH:mm
  status: TaskStatus;
}

export interface UserProfile {
  id: string;
  nama: string;
  nim: string;
  kelas: string;
  institusi: string;
}

export interface AppPreferences {
  defaultDeadlineTime: string; // HH:mm, e.g. '23:59'
  defaultSortOrder: SortOrder;
}

export const PROJECT_INFO = {
  namaAplikasi: 'TugasKu',
  namaPenyusun: 'Septi Anggraeni',
  nim: '2530109016',
  kelas: 'MPI 3A',
  dosenPengampu: 'Kukuh Rahman Hidayat',
  institusi: 'UIN Siber Syekh Nurjati Cirebon',
  tahun: '2026',
  jenisProduk: 'Aplikasi berbasis web',
  penggunaUtama: 'Mahasiswa',
} as const;
