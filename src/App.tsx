import { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Plus,
  Settings,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  AppPreferences,
  PageView,
  SortOrder,
  TaskFormData,
  TaskItem,
  TaskStatus,
  UserProfile,
} from './types/task';
import {
  loadPreferences,
  loadTasks,
  loadUserProfile,
  normalizeTask,
  savePreferences,
  saveTasks,
  saveUserProfile,
} from './utils/storage';
import { generateId } from './utils/taskUtils';
import { DashboardView } from './components/DashboardView';
import { TaskListView } from './components/TaskListView';
import { CalendarView } from './components/CalendarView';
import { SettingsView } from './components/SettingsView';
import { TaskFormModal } from './components/TaskFormModal';
import { TaskDetailModal } from './components/TaskDetailModal';
import { ConfirmModal } from './components/ConfirmModal';

interface ToastState {
  id: number;
  type: 'success' | 'error';
  message: string;
}

const NAV_ITEMS: Array<{
  id: PageView;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Dashboard', icon: LayoutDashboard },
  { id: 'daftar_tugas', label: 'Daftar Tugas', mobileLabel: 'Tugas', icon: ClipboardList },
  { id: 'kalender', label: 'Kalender', mobileLabel: 'Kalender', icon: Calendar },
  { id: 'pengaturan', label: 'Pengaturan', mobileLabel: 'Pengaturan', icon: Settings },
];

export default function App() {
  const [tasks, setTasks] = useState<TaskItem[]>(() => loadTasks());
  const [profile, setProfile] = useState<UserProfile>(() => loadUserProfile());
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());

  const [activePage, setActivePage] = useState<PageView>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'semua'>('semua');
  const [sortOrder, setSortOrder] = useState<SortOrder>(() => loadPreferences().defaultSortOrder);

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [prefillDate, setPrefillDate] = useState<string | undefined>(undefined);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);
  const [isClearAllOpen, setIsClearAllOpen] = useState(false);

  // Live current time for accurate 24h deadline checks
  const [now, setNow] = useState<Date>(() => new Date());
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  };

  const updateTasks = (updater: (prev: TaskItem[]) => TaskItem[]) => {
    setTasks((prev) => {
      const next = updater(prev);
      const saved = saveTasks(next);
      if (!saved) {
        showToast('error', 'Gagal menyimpan perubahan ke penyimpanan peramban.');
      }
      return next;
    });
  };

  const handleOpenAddModal = (initialDate?: string) => {
    setEditingTask(null);
    setPrefillDate(initialDate);
    setIsFormOpen(true);
  };

  const handleOpenEditModal = (task: TaskItem) => {
    setDetailTaskId(null);
    setEditingTask(task);
    setPrefillDate(undefined);
    setIsFormOpen(true);
  };

  const handleSaveTask = (formData: TaskFormData) => {
    const timestamp = new Date().toISOString();
    const combinedDeadline = `${formData.tanggalDeadline}T${formData.waktuDeadline || '23:59'}`;

    if (editingTask) {
      updateTasks((prev) =>
        prev.map((item) =>
          item.id === editingTask.id
            ? {
                ...item,
                judul: formData.judul,
                mataKuliah: formData.mataKuliah,
                namaDosen: formData.namaDosen,
                deskripsi: formData.deskripsi,
                tanggalPemberian: formData.tanggalPemberian,
                tanggalPengumpulan: combinedDeadline,
                status: formData.status,
                updatedAt: timestamp,
              }
            : item
        )
      );
      showToast('success', 'Perubahan tugas berhasil disimpan.');
    } else {
      const newTask: TaskItem = {
        id: generateId(),
        userId: profile.id,
        judul: formData.judul,
        mataKuliah: formData.mataKuliah,
        namaDosen: formData.namaDosen,
        deskripsi: formData.deskripsi,
        tanggalPemberian: formData.tanggalPemberian,
        tanggalPengumpulan: combinedDeadline,
        status: formData.status,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      updateTasks((prev) => [newTask, ...prev]);
      showToast('success', 'Tugas baru berhasil ditambahkan.');
    }

    setIsFormOpen(false);
    setEditingTask(null);
    setPrefillDate(undefined);
  };

  const handleChangeStatus = (taskId: string, newStatus: TaskStatus) => {
    const timestamp = new Date().toISOString();
    updateTasks((prev) =>
      prev.map((item) =>
        item.id === taskId ? { ...item, status: newStatus, updatedAt: timestamp } : item
      )
    );
    showToast('success', 'Status pengerjaan tugas diperbarui.');
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    updateTasks((prev) => prev.filter((item) => item.id !== targetId));
    if (detailTaskId === targetId) {
      setDetailTaskId(null);
    }
    setDeleteTarget(null);
    showToast('success', 'Tugas berhasil dihapus.');
  };

  const handleSaveProfile = (nextProfile: UserProfile) => {
    setProfile(nextProfile);
    const ok = saveUserProfile(nextProfile);
    showToast(
      ok ? 'success' : 'error',
      ok ? 'Profil pengguna berhasil disimpan.' : 'Gagal menyimpan profil ke peramban.'
    );
  };

  const handleSavePreferences = (nextPrefs: AppPreferences) => {
    setPreferences(nextPrefs);
    const ok = savePreferences(nextPrefs);
    setSortOrder(nextPrefs.defaultSortOrder);
    showToast(
      ok ? 'success' : 'error',
      ok ? 'Preferensi aplikasi berhasil disimpan.' : 'Gagal menyimpan preferensi ke peramban.'
    );
  };

  const handleExportTasks = () => {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `tugasku-cadangan-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('success', 'Data tugas berhasil diekspor.');
  };

  const handleImportTasks = (imported: TaskItem[]) => {
    const normalized = imported
      .map((item) => normalizeTask(item, profile.id))
      .filter((item): item is TaskItem => item !== null);
    if (normalized.length === 0) {
      showToast('error', 'Tidak ada data tugas yang valid untuk diimpor.');
      return;
    }
    const existingIds = new Set(tasks.map((t) => t.id));
    const newItems = normalized.filter((item) => !existingIds.has(item.id));
    if (newItems.length === 0) {
      showToast('success', 'Semua tugas di file cadangan sudah ada di daftar Anda.');
      return;
    }
    updateTasks((prev) => {
      const prevIds = new Set(prev.map((t) => t.id));
      return [...prev, ...newItems.filter((item) => !prevIds.has(item.id))];
    });
    showToast('success', `${newItems.length} tugas baru berhasil diimpor.`);
  };

  const handleClearAllTasks = () => {
    updateTasks(() => []);
    setDetailTaskId(null);
    setIsClearAllOpen(false);
    showToast('success', 'Semua data tugas telah dihapus.');
  };

  const handleNavigateWithFilter = (page: PageView, filter?: TaskStatus | 'semua') => {
    if (filter) {
      setStatusFilter(filter);
    }
    setActivePage(page);
  };

  const detailTask = detailTaskId ? tasks.find((t) => t.id === detailTaskId) || null : null;
  const activeTasksCount = tasks.filter((t) => t.status !== 'selesai').length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        {/* Brand */}
        <div className="h-16 px-5 border-b border-slate-200 flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <BookOpenCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            TugasKu
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Menu utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePage(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[42px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                {item.id === 'daftar_tugas' && activeTasksCount > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isActive ? 'text-blue-700' : 'text-slate-400'
                    }`}
                  >
                    {activeTasksCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Student Profile Footer */}
        <div className="p-3 border-t border-slate-200">
          <button
            type="button"
            onClick={() => setActivePage('pengaturan')}
            className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <p className="text-xs font-semibold text-slate-900 truncate">
              {profile.nama || 'Mahasiswa'}
            </p>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {profile.kelas || profile.nim
                ? [profile.kelas, profile.nim].filter(Boolean).join(' · ')
                : 'Atur profil di Pengaturan'}
            </p>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <BookOpenCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            TugasKu
          </span>
        </div>

        <button
          type="button"
          onClick={() => handleOpenAddModal()}
          className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-2 min-h-[36px] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Tambah Tugas</span>
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-20 lg:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activePage === 'dashboard' && (
            <DashboardView
              tasks={tasks}
              profile={profile}
              now={now}
              onAddTask={() => handleOpenAddModal()}
              onSelectTask={(task) => setDetailTaskId(task.id)}
              onChangeStatus={handleChangeStatus}
              onNavigateWithFilter={handleNavigateWithFilter}
            />
          )}

          {activePage === 'daftar_tugas' && (
            <TaskListView
              tasks={tasks}
              now={now}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              sortOrder={sortOrder}
              onSortOrderChange={setSortOrder}
              onAddTask={() => handleOpenAddModal()}
              onViewTask={(task) => setDetailTaskId(task.id)}
              onEditTask={handleOpenEditModal}
              onDeleteTask={(task) => setDeleteTarget(task)}
              onChangeStatus={handleChangeStatus}
            />
          )}

          {activePage === 'kalender' && (
            <CalendarView
              tasks={tasks}
              now={now}
              onSelectTask={(task) => setDetailTaskId(task.id)}
              onChangeStatus={handleChangeStatus}
              onAddTaskForDate={(dateKey) => handleOpenAddModal(dateKey)}
            />
          )}

          {activePage === 'pengaturan' && (
            <SettingsView
              profile={profile}
              preferences={preferences}
              tasksCount={tasks.length}
              onSaveProfile={handleSaveProfile}
              onSavePreferences={handleSavePreferences}
              onExportTasks={handleExportTasks}
              onImportTasks={handleImportTasks}
              onRequestClearAll={() => setIsClearAllOpen(true)}
              onShowToast={showToast}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi seluler"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white border-t border-slate-200 grid grid-cols-4"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePage(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                isActive ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full px-1">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <TaskFormModal
        isOpen={isFormOpen}
        editingTask={editingTask}
        initialDeadlineDate={prefillDate}
        defaultDeadlineTime={preferences.defaultDeadlineTime}
        onSave={handleSaveTask}
        onCancel={() => {
          setIsFormOpen(false);
          setEditingTask(null);
          setPrefillDate(undefined);
        }}
      />

      <TaskDetailModal
        task={detailTask}
        now={now}
        onClose={() => setDetailTaskId(null)}
        onEdit={handleOpenEditModal}
        onDelete={(task) => setDeleteTarget(task)}
        onChangeStatus={handleChangeStatus}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Hapus Tugas?"
        message={
          deleteTarget
            ? `Tugas "${deleteTarget.judul}" (${deleteTarget.mataKuliah}) akan dihapus secara permanen.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        isOpen={isClearAllOpen}
        title="Hapus Semua Tugas?"
        message={`Seluruh ${tasks.length} tugas yang tersimpan di peramban ini akan dihapus permanen dan tidak dapat dikembalikan.`}
        confirmLabel="Hapus Semua"
        onConfirm={handleClearAllTasks}
        onCancel={() => setIsClearAllOpen(false)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-16 lg:bottom-6 right-4 sm:right-6 z-[70] max-w-sm bg-white border rounded-xl px-4 py-3 shadow-lg flex items-center gap-3 ${
            toast.type === 'error' ? 'border-red-200 text-red-800' : 'border-blue-200 text-slate-900'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
          )}
          <span className="text-xs sm:text-sm font-medium flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
