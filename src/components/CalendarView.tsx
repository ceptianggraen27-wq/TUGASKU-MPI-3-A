import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { TaskItem, TaskStatus } from '../types/task';
import {
  formatIndonesianDate,
  formatTimeFromDeadline,
  getDateKeyFromDeadline,
  getDeadlineUrgency,
  parseDeadlineDate,
} from '../utils/taskUtils';
import { QuickStatusSelect, StatusIndicator, UrgencyLabel } from './StatusComponents';

interface CalendarViewProps {
  tasks: TaskItem[];
  now: Date;
  onSelectTask: (task: TaskItem) => void;
  onChangeStatus: (taskId: string, status: TaskStatus) => void;
  onAddTaskForDate: (dateKey: string) => void;
}

const DAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function toDateKey(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function CalendarView({
  tasks,
  now,
  onSelectTask,
  onChangeStatus,
  onAddTaskForDate,
}: CalendarViewProps) {
  const todayKey = toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  // Group tasks by YYYY-MM-DD deadline key
  const tasksByDate = useMemo(() => {
    const map = new Map<string, TaskItem[]>();
    for (const task of tasks) {
      const key = getDateKeyFromDeadline(task.tanggalPengumpulan);
      if (!key) continue;
      const list = map.get(key) || [];
      list.push(task);
      map.set(key, list);
    }
    // Sort tasks inside each day by deadline time
    for (const [key, list] of map.entries()) {
      list.sort(
        (a, b) =>
          parseDeadlineDate(a.tanggalPengumpulan).getTime() -
          parseDeadlineDate(b.tanggalPengumpulan).getTime()
      );
      map.set(key, list);
    }
    return map;
  }, [tasks]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    // Convert Sunday=0..Saturday=6 to Monday=0..Sunday=6
    const startWeekday = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ day: number | null; dateKey: string | null }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ day: null, dateKey: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ day, dateKey: toDateKey(viewYear, viewMonth, day) });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, dateKey: null });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDateKey(todayKey);
  };

  const selectedTasks = tasksByDate.get(selectedDateKey) || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Kalender Deadline</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pantau tanggal pengumpulan tugas pada tampilan bulanan dan pilih tanggal untuk melihat daftarnya.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onAddTaskForDate(selectedDateKey)}
          className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 min-h-[44px] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Tambah Tugas di Tanggal Ini</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Monthly Calendar Grid */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          {/* Month Controls */}
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </h2>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleGoToday}
                className="px-3 py-1.5 min-h-[36px] text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Bulan sebelumnya"
                className="p-2 min-h-[36px] min-w-[36px] text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Bulan berikutnya"
                className="p-2 min-h-[36px] min-w-[36px] text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 mb-1">
            {DAY_HEADERS.map((dayName) => (
              <div
                key={dayName}
                className="text-center text-xs font-semibold text-slate-500 py-2"
              >
                {dayName}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.dateKey) {
                return <div key={`empty-${idx}`} className="h-14 sm:h-16 rounded-lg bg-slate-50/40" />;
              }

              const dayTasks = tasksByDate.get(cell.dateKey) || [];
              const isSelected = selectedDateKey === cell.dateKey;
              const isToday = todayKey === cell.dateKey;

              const hasOverdue = dayTasks.some((t) => getDeadlineUrgency(t, now) === 'terlambat');
              const hasDueSoon = dayTasks.some((t) => getDeadlineUrgency(t, now) === 'segera');
              const hasActive = dayTasks.some((t) => t.status !== 'selesai');
              const allDone = dayTasks.length > 0 && dayTasks.every((t) => t.status === 'selesai');

              const markerColor = hasOverdue
                ? 'bg-red-600'
                : hasDueSoon
                ? 'bg-amber-500'
                : hasActive
                ? 'bg-blue-600'
                : allDone
                ? 'bg-emerald-600'
                : '';

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey!)}
                  aria-label={`${cell.day} ${MONTH_NAMES[viewMonth]} ${viewYear}${
                    dayTasks.length > 0 ? `, ${dayTasks.length} tugas` : ''
                  }`}
                  className={`h-14 sm:h-16 p-1.5 rounded-lg border flex flex-col items-center justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/80 text-blue-900'
                      : isToday
                      ? 'border-blue-300 bg-white text-blue-700 hover:bg-blue-50/40'
                      : 'border-slate-200/80 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`text-xs sm:text-sm font-semibold tabular-nums leading-none mt-0.5 ${
                      isToday && !isSelected ? 'text-blue-700' : ''
                    }`}
                  >
                    {cell.day}
                  </span>

                  {dayTasks.length > 0 ? (
                    <div className="flex items-center gap-1 mb-0.5">
                      <span className={`w-2 h-2 rounded-full ${markerColor}`} aria-hidden="true" />
                      <span className="text-[11px] font-medium tabular-nums text-slate-600">
                        {dayTasks.length}
                      </span>
                    </div>
                  ) : (
                    <span className="h-3" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Calendar Legend */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" aria-hidden="true" />
              <span>Tugas Aktif</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" aria-hidden="true" />
              <span>Segera Jatuh Tempo</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600" aria-hidden="true" />
              <span>Terlambat</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" aria-hidden="true" />
              <span>Semua Selesai</span>
            </span>
          </div>
        </section>

        {/* Selected Date Tasks Panel */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
              <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                Deadline: {formatIndonesianDate(selectedDateKey)}
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {selectedTasks.length} tugas
            </span>
          </div>

          {selectedTasks.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">Tidak ada deadline pada tanggal ini</p>
              <p className="mt-1 text-xs text-slate-500">
                Pilih tanggal bertanda pada kalender atau tambahkan tugas baru untuk tanggal ini.
              </p>
              <button
                type="button"
                onClick={() => onAddTaskForDate(selectedDateKey)}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tambah Tugas di Tanggal Ini</span>
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {selectedTasks.map((task) => {
                const urgency = getDeadlineUrgency(task, now);
                return (
                  <li key={task.id} className="p-4 space-y-2.5 hover:bg-slate-50/70 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectTask(task)}
                            className="text-sm font-semibold text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                          >
                            {task.judul}
                          </button>
                          <UrgencyLabel urgency={urgency} />
                        </div>
                        <p className="text-xs text-slate-500">
                          {task.mataKuliah}
                          {task.namaDosen ? ` · ${task.namaDosen}` : ''}
                          {' · '}
                          <span className="font-mono tabular-nums">
                            {formatTimeFromDeadline(task.tanggalPengumpulan)} WIB
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <StatusIndicator status={task.status} />
                      <div className="flex items-center gap-2">
                        <QuickStatusSelect
                          value={task.status}
                          onChange={(s) => onChangeStatus(task.id, s)}
                          ariaLabel={`Status untuk ${task.judul}`}
                        />
                        <button
                          type="button"
                          onClick={() => onSelectTask(task)}
                          className="text-xs font-medium text-slate-600 hover:text-blue-700 border border-slate-200 px-2.5 py-1.5 rounded-lg bg-white cursor-pointer"
                        >
                          Detail
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
