import { ArrowUpDown, Eye, Pencil, Plus, Search, Trash2, ClipboardList } from 'lucide-react';
import { SortOrder, TaskItem, TaskStatus } from '../types/task';
import { formatIndonesianDateTime, getDeadlineUrgency, sortTasks } from '../utils/taskUtils';
import { QuickStatusSelect, UrgencyLabel } from './StatusComponents';

interface TaskListViewProps {
  tasks: TaskItem[];
  now: Date;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: TaskStatus | 'semua';
  onStatusFilterChange: (filter: TaskStatus | 'semua') => void;
  sortOrder: SortOrder;
  onSortOrderChange: (sort: SortOrder) => void;
  onAddTask: () => void;
  onViewTask: (task: TaskItem) => void;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (task: TaskItem) => void;
  onChangeStatus: (taskId: string, status: TaskStatus) => void;
}

const FILTER_OPTIONS: Array<{ value: TaskStatus | 'semua'; label: string }> = [
  { value: 'semua', label: 'Semua' },
  { value: 'belum_dikerjakan', label: 'Belum Dikerjakan' },
  { value: 'sedang_dikerjakan', label: 'Sedang Dikerjakan' },
  { value: 'selesai', label: 'Selesai' },
];

export function TaskListView({
  tasks,
  now,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  sortOrder,
  onSortOrderChange,
  onAddTask,
  onViewTask,
  onEditTask,
  onDeleteTask,
  onChangeStatus,
}: TaskListViewProps) {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTasks = sortTasks(
    tasks.filter((task) => {
      const matchesStatus = statusFilter === 'semua' || task.status === statusFilter;
      if (!matchesStatus) return false;
      if (!normalizedQuery) return true;
      return (
        task.judul.toLowerCase().includes(normalizedQuery) ||
        task.mataKuliah.toLowerCase().includes(normalizedQuery) ||
        task.namaDosen.toLowerCase().includes(normalizedQuery)
      );
    }),
    sortOrder
  );

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Daftar Tugas</h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            Menampilkan {filteredTasks.length} dari {tasks.length} tugas tersimpan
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
      </div>

      {/* Search, Filter & Sort Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari judul tugas atau mata kuliah..."
              aria-label="Cari tugas berdasarkan judul atau mata kuliah"
              className="w-full pl-9 pr-3 py-2 min-h-[42px] text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
            />
          </div>

          {/* Sort Select */}
          <div className="flex items-center gap-2 shrink-0">
            <ArrowUpDown className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
            <label htmlFor="sort-order-select" className="text-xs font-medium text-slate-600 whitespace-nowrap">
              Urutkan:
            </label>
            <select
              id="sort-order-select"
              value={sortOrder}
              onChange={(e) => onSortOrderChange(e.target.value as SortOrder)}
              className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 min-h-[42px] text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
            >
              <option value="deadline_terdekat">Deadline Terdekat</option>
              <option value="deadline_terjauh">Deadline Terjauh</option>
              <option value="terbaru_dibuat">Terbaru Dibuat</option>
            </select>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div
          role="group"
          aria-label="Filter status pengerjaan"
          className="flex flex-wrap items-center gap-1.5 pt-1"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            const count =
              opt.value === 'semua'
                ? tasks.length
                : tasks.filter((t) => t.status === opt.value).length;

            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onStatusFilterChange(opt.value)}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                <span>{opt.label}</span>
                <span className={`ml-1.5 tabular-nums ${active ? 'text-blue-100' : 'text-slate-400'}`}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Task List / Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {tasks.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
              <ClipboardList className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">Daftar tugas masih kosong</h2>
            <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
              Belum ada tugas kuliah yang disimpan. Klik tombol di bawah untuk menambahkan tugas baru.
            </p>
            <button
              type="button"
              onClick={onAddTask}
              className="mt-4 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 min-h-[42px] rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Tambah Tugas</span>
            </button>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <h2 className="text-sm font-semibold text-slate-900">Tidak ada tugas yang cocok</h2>
            <p className="mt-1 text-sm text-slate-500">
              Coba ubah kata kunci pencarian atau pilih filter status lainnya.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onStatusFilterChange('semua');
              }}
              className="mt-3 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
            >
              Reset pencarian dan filter
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-5">Tugas & Mata Kuliah</th>
                    <th className="py-3 px-4">Dosen</th>
                    <th className="py-3 px-4">Tanggal Pengumpulan</th>
                    <th className="py-3 px-4">Status Pengerjaan</th>
                    <th className="py-3 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTasks.map((task) => {
                    const urgency = getDeadlineUrgency(task, now);
                    return (
                      <tr key={task.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5 max-w-[320px]">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onViewTask(task)}
                                className="text-sm font-semibold text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                              >
                                {task.judul}
                              </button>
                              <UrgencyLabel urgency={urgency} />
                            </div>
                            <p className="text-xs text-slate-500">{task.mataKuliah}</p>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-sm text-slate-600">
                          {task.namaDosen ? task.namaDosen : <span className="text-slate-400">-</span>}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            {formatIndonesianDateTime(task.tanggalPengumpulan)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <QuickStatusSelect
                            value={task.status}
                            onChange={(status) => onChangeStatus(task.id, status)}
                            ariaLabel={`Status untuk ${task.judul}`}
                          />
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewTask(task)}
                              title="Lihat detail tugas"
                              aria-label={`Lihat detail ${task.judul}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Detail</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditTask(task)}
                              title="Edit tugas"
                              aria-label={`Edit ${task.judul}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTask(task)}
                              title="Hapus tugas"
                              aria-label={`Hapus ${task.judul}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Card Rows */}
            <ul className="lg:hidden divide-y divide-slate-100">
              {filteredTasks.map((task) => {
                const urgency = getDeadlineUrgency(task, now);
                return (
                  <li key={task.id} className="p-4 space-y-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onViewTask(task)}
                          className="text-sm font-semibold text-slate-900 hover:text-blue-700 text-left cursor-pointer"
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
                      </div>
                      <p className="text-xs font-mono tabular-nums text-slate-600">
                        Deadline: {formatIndonesianDateTime(task.tanggalPengumpulan)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <QuickStatusSelect
                        value={task.status}
                        onChange={(status) => onChangeStatus(task.id, status)}
                        ariaLabel={`Status untuk ${task.judul}`}
                      />
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewTask(task)}
                          className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Detail</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task)}
                          aria-label={`Hapus ${task.judul}`}
                          className="inline-flex items-center justify-center p-2 min-h-[40px] min-w-[40px] text-red-600 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
