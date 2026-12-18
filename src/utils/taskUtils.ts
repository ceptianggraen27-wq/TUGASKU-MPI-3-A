import { DeadlineUrgency, SortOrder, TaskItem, TaskStatus } from '../types/task';

export const STATUS_LABELS: Record<TaskStatus, string> = {
  belum_dikerjakan: 'Belum Dikerjakan',
  sedang_dikerjakan: 'Sedang Dikerjakan',
  selesai: 'Selesai',
};

export const URGENCY_LABELS: Record<Exclude<DeadlineUrgency, 'normal'>, string> = {
  segera: 'Segera Jatuh Tempo',
  terlambat: 'Terlambat',
};

export function parseDeadlineDate(tanggalPengumpulan: string): Date {
  if (!tanggalPengumpulan) return new Date(NaN);
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggalPengumpulan);
  if (dateOnlyMatch) {
    const [, y, m, d] = dateOnlyMatch;
    return new Date(Number(y), Number(m) - 1, Number(d), 23, 59, 0, 0);
  }
  const dateTimeMatch = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(
    tanggalPengumpulan
  );
  if (dateTimeMatch) {
    const [, y, m, d, hh, mm, ss] = dateTimeMatch;
    return new Date(
      Number(y),
      Number(m) - 1,
      Number(d),
      Number(hh),
      Number(mm),
      Number(ss || '0'),
      0
    );
  }
  return new Date(tanggalPengumpulan);
}

export function getDeadlineUrgency(task: TaskItem, now: Date = new Date()): DeadlineUrgency {
  if (task.status === 'selesai') {
    return 'normal';
  }
  const deadline = parseDeadlineDate(task.tanggalPengumpulan);
  if (Number.isNaN(deadline.getTime())) {
    return 'normal';
  }
  const diffMs = deadline.getTime() - now.getTime();
  const oneDayMs = 24 * 60 * 60 * 1000;

  if (diffMs < 0) {
    return 'terlambat';
  }
  if (diffMs <= oneDayMs) {
    return 'segera';
  }
  return 'normal';
}

export function getDateKeyFromDeadline(tanggalPengumpulan: string): string {
  if (!tanggalPengumpulan) return '';
  return tanggalPengumpulan.slice(0, 10);
}

export function formatTimeFromDeadline(tanggalPengumpulan: string): string {
  const date = parseDeadlineDate(tanggalPengumpulan);
  if (Number.isNaN(date.getTime())) return '23:59';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatIndonesianDate(dateStr: string): string {
  if (!dateStr) return '-';
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  const date = dateOnlyMatch
    ? new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]), 0, 0, 0, 0)
    : new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatIndonesianDateTime(tanggalPengumpulan: string): string {
  const date = parseDeadlineDate(tanggalPengumpulan);
  if (Number.isNaN(date.getTime())) return '-';
  const tanggal = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
  const jam = formatTimeFromDeadline(tanggalPengumpulan);
  return `${tanggal}, ${jam} WIB`;
}

export function formatFullDateTime(isoString: string): string {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getGreetingByHour(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export function formatTodayIndonesian(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
}

export function formatRelativeDeadline(task: TaskItem, now: Date = new Date()): string {
  if (task.status === 'selesai') return 'Sudah selesai';
  const deadline = parseDeadlineDate(task.tanggalPengumpulan);
  if (Number.isNaN(deadline.getTime())) return '';

  const diffMs = deadline.getTime() - now.getTime();
  const absHours = Math.floor(Math.abs(diffMs) / (1000 * 60 * 60));
  const absDays = Math.floor(absHours / 24);

  if (diffMs < 0) {
    if (absHours < 1) return 'Lewat kurang dari 1 jam';
    if (absHours < 24) return `Lewat ${absHours} jam`;
    return `Lewat ${absDays} hari`;
  }

  if (absHours < 1) {
    const mins = Math.max(1, Math.floor(diffMs / (1000 * 60)));
    return `Dalam ${mins} menit`;
  }
  if (absHours < 24) {
    return `Dalam ${absHours} jam`;
  }
  return `${absDays} hari lagi`;
}

export function sortTasks(tasks: TaskItem[], sortOrder: SortOrder): TaskItem[] {
  return [...tasks].sort((a, b) => {
    if (sortOrder === 'terbaru_dibuat') {
      const createdA = new Date(a.createdAt).getTime();
      const createdB = new Date(b.createdAt).getTime();
      return (Number.isNaN(createdB) ? 0 : createdB) - (Number.isNaN(createdA) ? 0 : createdA);
    }
    const rawA = parseDeadlineDate(a.tanggalPengumpulan).getTime();
    const rawB = parseDeadlineDate(b.tanggalPengumpulan).getTime();
    const timeA = Number.isNaN(rawA) ? Number.MAX_SAFE_INTEGER : rawA;
    const timeB = Number.isNaN(rawB) ? Number.MAX_SAFE_INTEGER : rawB;
    if (sortOrder === 'deadline_terjauh') {
      return timeB - timeA;
    }
    return timeA - timeB;
  });
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tgs-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
