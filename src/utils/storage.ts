import { AppPreferences, TaskItem, TaskStatus, UserProfile } from '../types/task';
import { generateId } from './taskUtils';

const STORAGE_KEYS = {
  TASKS: 'tugasku_tasks_v1',
  PROFILE: 'tugasku_profile_v1',
  PREFERENCES: 'tugasku_preferences_v1',
} as const;

export const DEFAULT_PROFILE: UserProfile = {
  id: 'mhs-lokal-1',
  nama: 'Mahasiswa',
  nim: '',
  kelas: '',
  institusi: '',
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  defaultDeadlineTime: '23:59',
  defaultSortOrder: 'deadline_terdekat',
};

function isValidStatus(value: unknown): value is TaskStatus {
  return value === 'belum_dikerjakan' || value === 'sedang_dikerjakan' || value === 'selesai';
}

export function normalizeTask(raw: unknown, fallbackUserId: string): TaskItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  if (
    typeof item.judul !== 'string' ||
    !item.judul.trim() ||
    typeof item.mataKuliah !== 'string' ||
    !item.mataKuliah.trim() ||
    typeof item.tanggalPengumpulan !== 'string' ||
    !item.tanggalPengumpulan.trim()
  ) {
    return null;
  }

  const nowIso = new Date().toISOString();
  return {
    id: typeof item.id === 'string' && item.id.trim() ? item.id : generateId(),
    userId: typeof item.userId === 'string' && item.userId.trim() ? item.userId : fallbackUserId,
    judul: item.judul.trim(),
    mataKuliah: item.mataKuliah.trim(),
    namaDosen: typeof item.namaDosen === 'string' ? item.namaDosen.trim() : '',
    deskripsi: typeof item.deskripsi === 'string' ? item.deskripsi.trim() : '',
    tanggalPemberian: typeof item.tanggalPemberian === 'string' ? item.tanggalPemberian : '',
    tanggalPengumpulan: item.tanggalPengumpulan.trim(),
    status: isValidStatus(item.status) ? item.status : 'belum_dikerjakan',
    createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : nowIso,
    updatedAt: typeof item.updatedAt === 'string' && item.updatedAt ? item.updatedAt : nowIso,
  };
}

export function loadTasks(): TaskItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TASKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const profile = loadUserProfile();
    return parsed
      .map((item) => normalizeTask(item, profile.id))
      .filter((item): item is TaskItem => item !== null);
  } catch {
    return [];
  }
}

export function saveTasks(tasks: TaskItem[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
    return true;
  } catch {
    return false;
  }
}

export function loadUserProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (!raw) {
      const initial: UserProfile = { ...DEFAULT_PROFILE, id: generateId() };
      saveUserProfile(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    return {
      id: typeof parsed.id === 'string' && parsed.id ? parsed.id : generateId(),
      nama: typeof parsed.nama === 'string' && parsed.nama.trim() ? parsed.nama : 'Mahasiswa',
      nim: typeof parsed.nim === 'string' ? parsed.nim : '',
      kelas: typeof parsed.kelas === 'string' ? parsed.kelas : '',
      institusi: typeof parsed.institusi === 'string' ? parsed.institusi : '',
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveUserProfile(profile: UserProfile): boolean {
  try {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

export function loadPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PREFERENCES);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw);
    return {
      defaultDeadlineTime:
        typeof parsed.defaultDeadlineTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.defaultDeadlineTime)
          ? parsed.defaultDeadlineTime
          : DEFAULT_PREFERENCES.defaultDeadlineTime,
      defaultSortOrder:
        parsed.defaultSortOrder === 'deadline_terdekat' ||
        parsed.defaultSortOrder === 'deadline_terjauh' ||
        parsed.defaultSortOrder === 'terbaru_dibuat'
          ? parsed.defaultSortOrder
          : DEFAULT_PREFERENCES.defaultSortOrder,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: AppPreferences): boolean {
  try {
    localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}
