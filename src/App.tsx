import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  AlertCircle,
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import {
  auth,
  batchCreateTasksInFirestore,
  batchDeleteTasksInFirestore,
  createTaskInFirestore,
  deleteTaskInFirestore,
  loadOrCreateUserProfile,
  saveUserProfileToFirestore,
  signInWithGoogle,
  signOutUser,
  subscribeUserTasks,
  updateTaskInFirestore,
  updateTaskStatusInFirestore,
} from './firebase';
import {
  AppPreferences,
  PageView,
  SortOrder,
  TaskFormData,
  TaskItem,
  TaskStatus,
  UserProfile,
} from './types/task';
import { DEFAULT_PREFERENCES, DEFAULT_PROFILE, loadTasks, normalizeTask, saveTasks } from './utils/storage';
import { generateId } from './utils/taskUtils';
import { DashboardView } from './components/DashboardView';
import { TaskListView } from './components/TaskListView';
import { CalendarView } from './components/CalendarView';
import { SettingsView } from './components/SettingsView';
import { TaskFormModal } from './components/TaskFormModal';
import { TaskDetailModal } from './components/TaskDetailModal';
import { ConfirmModal } from './components/ConfirmModal';
import { LoginView } from './components/LoginView';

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
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [preferences, setPreferences] = useState<AppPreferences>(DEFAULT_PREFERENCES);
  const [localLegacyTasks, setLocalLegacyTasks] = useState<TaskItem[]>(() => loadTasks());

  const [activePage, setActivePage] = useState<PageView>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'semua'>('semua');
  const [sortOrder, setSortOrder] = useState<SortOrder>(DEFAULT_PREFERENCES.defaultSortOrder);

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

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setTasks([]);
        setProfile(DEFAULT_PROFILE);
        setPreferences(DEFAULT_PREFERENCES);
        setDetailTaskId(null);
        setIsFormOpen(false);
        setDeleteTarget(null);
        setIsClearAllOpen(false);
      }
    });
    return unsubscribe;
  }, []);

  // Load user profile & subscribe to user's Firestore tasks only when authenticated
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !user) return;

    let isCancelled = false;
    setIsLoadingTasks(true);

    loadOrCreateUserProfile(user)
      .then(({ profile: loadedProfile, preferences: loadedPrefs }) => {
        if (isCancelled) return;
        setProfile(loadedProfile);
        setPreferences(loadedPrefs);
        setSortOrder(loadedPrefs.defaultSortOrder);
      })
      .catch(() => {
        if (isCancelled) return;
        showToast('error', 'Gagal memuat profil pengguna dari server.');
      });

    const unsubscribeTasks = subscribeUserTasks(
      uid,
      (liveTasks) => {
        if (isCancelled) return;
        setTasks(liveTasks);
        setIsLoadingTasks(false);
      },
      () => {
        if (isCancelled) return;
        setIsLoadingTasks(false);
        showToast('error', 'Gagal memuat daftar tugas dari Firestore.');
      }
    );

    return () => {
      isCancelled = true;
      unsubscribeTasks();
    };
  }, [authReady, uid, user]);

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

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Login dibatalkan. Silakan klik Masuk dengan Google lagi untuk melanjutkan.');
      } else {
        setAuthError('Gagal masuk dengan Google. Pastikan popup tidak diblokir dan coba lagi.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      setActivePage('dashboard');
    } catch {
      showToast('error', 'Gagal keluar dari akun.');
    }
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

  const handleSaveTask = async (formData: TaskFormData) => {
    if (!uid) return;
    const combinedDeadline = `${formData.tanggalDeadline}T${formData.waktuDeadline || '23:59'}`;
    const payload = {
      judul: formData.judul,
      mataKuliah: formData.mataKuliah,
      namaDosen: formData.namaDosen,
      deskripsi: formData.deskripsi,
      tanggalPemberian: formData.tanggalPemberian,
      tanggalPengumpulan: combinedDeadline,
      status: formData.status,
    };

    try {
      if (editingTask) {
        await updateTaskInFirestore(uid, editingTask.id, payload);
        showToast('success', 'Perubahan tugas berhasil disimpan ke cloud.');
      } else {
        const newId = generateId();
        await createTaskInFirestore(uid, newId, payload);
        showToast('success', 'Tugas baru berhasil disimpan ke cloud.');
      }
      setIsFormOpen(false);
      setEditingTask(null);
      setPrefillDate(undefined);
    } catch {
      showToast('error', 'Gagal menyimpan tugas ke database Firebase.');
    }
  };

  const handleChangeStatus = async (taskId: string, newStatus: TaskStatus) => {
    try {
      await updateTaskStatusInFirestore(taskId, newStatus);
      showToast('success', 'Status pengerjaan tugas diperbarui.');
    } catch {
      showToast('error', 'Gagal memperbarui status tugas.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    try {
      await deleteTaskInFirestore(targetId);
      if (detailTaskId === targetId) {
        setDetailTaskId(null);
      }
      setDeleteTarget(null);
      showToast('success', 'Tugas berhasil dihapus.');
    } catch {
      showToast('error', 'Gagal menghapus tugas dari database.');
    }
  };

  const handleSaveProfile = async (nextProfile: UserProfile) => {
    if (!uid) return;
    try {
      await saveUserProfileToFirestore(uid, nextProfile, preferences);
      setProfile(nextProfile);
      showToast('success', 'Profil pengguna berhasil disimpan ke akun Anda.');
    } catch {
      showToast('error', 'Gagal menyimpan profil ke Firebase.');
    }
  };

  const handleSavePreferences = async (nextPrefs: AppPreferences) => {
    if (!uid) return;
    try {
      await saveUserProfileToFirestore(uid, profile, nextPrefs);
      setPreferences(nextPrefs);
      setSortOrder(nextPrefs.defaultSortOrder);
      showToast('success', 'Preferensi aplikasi berhasil disimpan ke akun Anda.');
    } catch {
      showToast('error', 'Gagal menyimpan preferensi ke Firebase.');
    }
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

  const handleImportTasks = async (imported: TaskItem[]) => {
    if (!uid) return;
    const normalized = imported
      .map((item) => normalizeTask(item, uid))
      .filter((item): item is TaskItem => item !== null);
    if (normalized.length === 0) {
      showToast('error', 'Tidak ada data tugas yang valid untuk diimpor.');
      return;
    }
    const existingIds = new Set(tasks.map((t) => t.id));
    const newItems = normalized.filter((item) => !existingIds.has(item.id));
    if (newItems.length === 0) {
      showToast('success', 'Semua tugas di file cadangan sudah ada di akun Anda.');
      return;
    }
    try {
      await batchCreateTasksInFirestore(uid, newItems);
      showToast('success', `${newItems.length} tugas baru berhasil diimpor ke akun Anda.`);
    } catch {
      showToast('error', 'Gagal mengimpor tugas ke database Firebase.');
    }
  };

  const handleMigrateLocalTasks = async () => {
    if (!uid || localLegacyTasks.length === 0) return;
    const existingIds = new Set(tasks.map((t) => t.id));
    const toMigrate = localLegacyTasks
      .map((item) => normalizeTask(item, uid))
      .filter((item): item is TaskItem => item !== null && !existingIds.has(item.id));

    try {
      if (toMigrate.length > 0) {
        await batchCreateTasksInFirestore(uid, toMigrate);
      }
      saveTasks([]);
      setLocalLegacyTasks([]);
      showToast(
        'success',
        toMigrate.length > 0
          ? `${toMigrate.length} tugas lokal berhasil dipindahkan ke akun Firebase.`
          : 'Data lokal sudah ada di akun Firebase Anda.'
      );
    } catch {
      showToast('error', 'Gagal memindahkan data lokal ke cloud.');
    }
  };

  const handleClearAllTasks = async () => {
    if (tasks.length === 0) {
      setIsClearAllOpen(false);
      return;
    }
    try {
      await batchDeleteTasksInFirestore(tasks.map((t) => t.id));
      setDetailTaskId(null);
      setIsClearAllOpen(false);
      showToast('success', 'Semua data tugas telah dihapus.');
    } catch {
      showToast('error', 'Gagal menghapus semua tugas dari database.');
    }
  };

  const handleNavigateWithFilter = (page: PageView, filter?: TaskStatus | 'semua') => {
    if (filter) {
      setStatusFilter(filter);
    }
    setActivePage(page);
  };

  // Auth loading gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center mx-auto">
            <BookOpenCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-slate-600">Memuat TugasKu...</p>
        </div>
      </div>
    );
  }

  // Require Google Sign-In when Firebase is active
  if (!user) {
    return (
      <LoginView
        isSigningIn={isSigningIn}
        errorMessage={authError}
        onSignIn={handleSignIn}
      />
    );
  }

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
              {profile.nama || user.displayName || 'Mahasiswa'}
            </p>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {profile.kelas || profile.nim
                ? [profile.kelas, profile.nim].filter(Boolean).join(' · ')
                : user.email || 'Atur profil di Pengaturan'}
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
          {isLoadingTasks ? (
            <div className="space-y-4">
              <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
                <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
                <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
                <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
              </div>
              <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : (
            <>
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
                  userEmail={user.email}
                  preferences={preferences}
                  tasksCount={tasks.length}
                  localTasksCount={localLegacyTasks.length}
                  onSaveProfile={handleSaveProfile}
                  onSavePreferences={handleSavePreferences}
                  onExportTasks={handleExportTasks}
                  onImportTasks={handleImportTasks}
                  onMigrateLocalTasks={handleMigrateLocalTasks}
                  onRequestClearAll={() => setIsClearAllOpen(true)}
                  onSignOut={handleSignOut}
                  onShowToast={showToast}
                />
              )}
            </>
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
            ? `Tugas "${deleteTarget.judul}" (${deleteTarget.mataKuliah}) akan dihapus secara permanen dari akun Anda.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        isOpen={isClearAllOpen}
        title="Hapus Semua Tugas?"
        message={`Seluruh ${tasks.length} tugas yang tersimpan di akun Anda akan dihapus permanen dan tidak dapat dikembalikan.`}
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
