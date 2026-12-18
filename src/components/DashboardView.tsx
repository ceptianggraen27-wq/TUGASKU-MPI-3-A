import { ArrowRight, CalendarClock, CheckCircle2, ClipboardList, Plus } from 'lucide-react';
import { PageView, TaskItem, TaskStatus, UserProfile } from '../types/task';
import {
  formatIndonesianDateTime,
  formatRelativeDeadline,
  formatTodayIndonesian,
  getDeadlineUrgency,
  getGreetingByHour,
  parseDeadlineDate,
} from '../utils/taskUtils';
import { QuickStatusSelect, UrgencyLabel } from './StatusComponents';

interface DashboardViewProps {
  tasks: TaskItem[];
  profile: UserProfile;
  now: Date;
  onAddTask: () => void;
  onSelectTask: (task: TaskItem) => void;
  onChangeStatus: (taskId: string, status: TaskStatus) => void;
  onNavigateWithFilter: (page: PageView, filter?: TaskStatus | 'semua') => void;
}

export function DashboardView({
  tasks,
  profile,
  now,
  onAddTask,
  onSelectTask,
  onChangeStatus,
  onNavigateWithFilter,
}: DashboardViewProps) {
  const totalTasks = tasks.length;
  const belumCount = tasks.filter((t) => t.status === 'belum_dikerjakan').length;
  const sedangCount = tasks.filter((t) => t.status === 'sedang_dikerjakan').length;
  const selesaiCount = tasks.filter((t) => t.status === 'selesai').length;

  // Upcoming deadlines: active tasks (not selesai) sorted by closest deadline
  const upcomingDeadlines = tasks
    .filter((t) => t.status !== 'selesai')
    .sort(
      (a, b) =>
        parseDeadlineDate(a.tanggalPengumpulan).getTime() -
        parseDeadlineDate(b.tanggalPengumpulan).getTime()
    )
    .slice(0, 6);

  const overdueCount = tasks.filter((t) => getDeadlineUrgency(t, now) === 'terlambat').length;
  const dueSoonCount = tasks.filter((t) => getDeadlineUrgency(t, now) === 'segera').length;

  const greeting = getGreetingByHour(now);
  const displayName = profile.nama.trim() || 'Mahasiswa';
  const todayLabel = formatTodayIndonesian(now);

  const kpiCards: Array<{
    label: string;
    value: number;
    description: string;
    filter: TaskStatus | 'semua';
    accentClass: string;
  }> = [
    {
      label: 'Total Tugas',
      value: totalTasks,
      description: 'Seluruh tugas tercatat',
      filter: 'semua',
      accentClass: 'text-slate-900',
    },
    {
      label: 'Belum Dikerjakan',
      value: belumCount,
      description: 'Menunggu dikerjakan',
      filter: 'belum_dikerjakan',
      accentClass: 'text-slate-700',
    },
    {
      label: 'Sedang Dikerjakan',
      value: sedangCount,
      description: 'Dalam proses pengerjaan',
      filter: 'sedang_dikerjakan',
      accentClass: 'text-blue-700',
    },
    {
      label: 'Selesai',
      value: selesaiCount,
      description: 'Telah dituntaskan',
      filter: 'selesai',
      accentClass: 'text-emerald-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting & Primary CTA */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-blue-700">{todayLabel}</p>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight text-balance">
            {greeting}, {displayName}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            {totalTasks === 0
              ? 'Belum ada tugas kuliah yang dicatat. Mulai tambahkan jadwal tugas agar deadline lebih terpantau.'
              : overdueCount > 0
              ? `Ada ${overdueCount} tugas melewati batas pengumpulan dan ${dueSoonCount} tugas segera jatuh tempo dalam 24 jam.`
              : dueSoonCount > 0
              ? `Ada ${dueSoonCount} tugas yang harus dikumpulkan dalam 24 jam ke depan.`
              : belumCount + sedangCount > 0
              ? `Anda memiliki ${belumCount + sedangCount} tugas aktif yang sedang berjalan.`
              : 'Seluruh tugas kuliah Anda sudah selesai dikerjakan.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onAddTask}
          className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-semibold px-4 py-2.5 min-h-[44px] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Tambah Tugas</span>
        </button>
      </section>

      {/* 4-Column KPI Summary Strip */}
      <section aria-label="Ringkasan Jumlah Tugas" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpiCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigateWithFilter('daftar_tugas', card.filter)}
            className="text-left bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-4 sm:p-5 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">{card.label}</span>
              <ArrowRight
                className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-600 transition-colors shrink-0"
                aria-hidden="true"
              />
            </div>
            <p className={`mt-2 text-2xl sm:text-3xl font-bold tabular-nums tracking-tight ${card.accentClass}`}>
              {card.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{card.description}</p>
          </button>
        ))}
      </section>

      {/* Nearest Deadlines Section */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <CalendarClock className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">Deadline Terdekat</h2>
          </div>
          {totalTasks > 0 && (
            <button
              type="button"
              onClick={() => onNavigateWithFilter('daftar_tugas', 'semua')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lihat semua tugas
            </button>
          )}
        </div>

        {totalTasks === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
              <ClipboardList className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">Belum ada jadwal tugas</h3>
            <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
              Tambahkan tugas kuliah pertama Anda beserta tanggal pengumpulannya untuk mulai memantau deadline.
            </p>
            <button
              type="button"
              onClick={onAddTask}
              className="mt-4 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 min-h-[42px] rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Tambah Tugas Pertama</span>
            </button>
          </div>
        ) : upcomingDeadlines.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">Semua tugas telah selesai</h3>
            <p className="mt-1 text-sm text-slate-500">
              Tidak ada deadline aktif saat ini. Anda dapat menambah tugas baru atau meninjau riwayat di Daftar Tugas.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {upcomingDeadlines.map((task) => {
              const urgency = getDeadlineUrgency(task, now);
              const relativeText = formatRelativeDeadline(task, now);

              return (
                <li
                  key={task.id}
                  className="px-5 py-4 hover:bg-slate-50/70 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectTask(task)}
                        className="text-sm font-semibold text-slate-900 hover:text-blue-700 text-left transition-colors cursor-pointer truncate max-w-full"
                      >
                        {task.judul}
                      </button>
                      <UrgencyLabel urgency={urgency} />
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{task.mataKuliah}</span>
                      {task.namaDosen && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{task.namaDosen}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {formatIndonesianDateTime(task.tanggalPengumpulan)}
                      </span>
                      {relativeText && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              urgency === 'terlambat'
                                ? 'text-red-600 font-medium'
                                : urgency === 'segera'
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-500'
                            }
                          >
                            {relativeText}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <QuickStatusSelect
                      value={task.status}
                      onChange={(newStatus) => onChangeStatus(task.id, newStatus)}
                      ariaLabel={`Status untuk ${task.judul}`}
                    />
                    <button
                      type="button"
                      onClick={() => onSelectTask(task)}
                      className="text-xs font-medium text-slate-600 hover:text-blue-700 border border-slate-200 hover:border-blue-200 bg-white px-3 py-1.5 min-h-[34px] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Detail
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
