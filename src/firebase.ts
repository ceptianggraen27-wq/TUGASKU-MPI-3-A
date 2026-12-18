import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { AppPreferences, SortOrder, TaskItem, TaskStatus, UserProfile } from './types/task';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export const BLUEPRINT_LIMITS = {
  USER_ID_MAX: 128,
  JUDUL_MAX: 160,
  MATA_KULIAH_MAX: 120,
  NAMA_DOSEN_MAX: 120,
  DESKRIPSI_MAX: 2000,
  TANGGAL_PEMBERIAN_REGEX: /^(|\d{4}-\d{2}-\d{2})$/,
  TANGGAL_PENGUMPULAN_REGEX: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
  NAMA_MAX: 120,
  NIM_MAX: 40,
  KELAS_MAX: 80,
  INSTITUSI_MAX: 120,
  DEADLINE_TIME_REGEX: /^([01]\d|2[0-3]):[0-5]\d$/,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
} as const;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function timestampToIso(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof ts === 'string' && ts) {
    return ts;
  }
  return new Date().toISOString();
}

export function sanitizeTaskPayload(
  uid: string,
  input: {
    judul: string;
    mataKuliah: string;
    namaDosen: string;
    deskripsi: string;
    tanggalPemberian: string;
    tanggalPengumpulan: string;
    status: TaskStatus;
  }
) {
  const cleanPemberian = BLUEPRINT_LIMITS.TANGGAL_PEMBERIAN_REGEX.test(input.tanggalPemberian)
    ? input.tanggalPemberian
    : '';
  const cleanPengumpulan = BLUEPRINT_LIMITS.TANGGAL_PENGUMPULAN_REGEX.test(input.tanggalPengumpulan)
    ? input.tanggalPengumpulan
    : `${new Date().toISOString().slice(0, 10)}T23:59`;

  return {
    userId: clampString(uid, BLUEPRINT_LIMITS.USER_ID_MAX),
    judul: clampString(input.judul, BLUEPRINT_LIMITS.JUDUL_MAX) || 'Tugas',
    mataKuliah: clampString(input.mataKuliah, BLUEPRINT_LIMITS.MATA_KULIAH_MAX) || 'Umum',
    namaDosen: clampString(input.namaDosen, BLUEPRINT_LIMITS.NAMA_DOSEN_MAX),
    deskripsi: input.deskripsi.trim().slice(0, BLUEPRINT_LIMITS.DESKRIPSI_MAX),
    tanggalPemberian: cleanPemberian,
    tanggalPengumpulan: cleanPengumpulan,
    status: input.status,
  };
}

export async function loadOrCreateUserProfile(
  user: User
): Promise<{ profile: UserProfile; preferences: AppPreferences }> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      const sortOrder: SortOrder =
        data.defaultSortOrder === 'deadline_terdekat' ||
        data.defaultSortOrder === 'deadline_terjauh' ||
        data.defaultSortOrder === 'terbaru_dibuat'
          ? data.defaultSortOrder
          : 'deadline_terdekat';

      return {
        profile: {
          id: user.uid,
          nama: typeof data.nama === 'string' && data.nama ? data.nama : user.displayName || 'Mahasiswa',
          nim: typeof data.nim === 'string' ? data.nim : '',
          kelas: typeof data.kelas === 'string' ? data.kelas : '',
          institusi: typeof data.institusi === 'string' ? data.institusi : '',
        },
        preferences: {
          defaultDeadlineTime:
            typeof data.defaultDeadlineTime === 'string' &&
            BLUEPRINT_LIMITS.DEADLINE_TIME_REGEX.test(data.defaultDeadlineTime)
              ? data.defaultDeadlineTime
              : '23:59',
          defaultSortOrder: sortOrder,
        },
      };
    }

    const defaultNama = clampString(user.displayName || 'Mahasiswa', BLUEPRINT_LIMITS.NAMA_MAX) || 'Mahasiswa';
    await setDoc(userRef, {
      userId: user.uid,
      nama: defaultNama,
      nim: '',
      kelas: '',
      institusi: '',
      defaultDeadlineTime: '23:59',
      defaultSortOrder: 'deadline_terdekat',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      profile: {
        id: user.uid,
        nama: defaultNama,
        nim: '',
        kelas: '',
        institusi: '',
      },
      preferences: {
        defaultDeadlineTime: '23:59',
        defaultSortOrder: 'deadline_terdekat',
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfileToFirestore(
  uid: string,
  profile: UserProfile,
  preferences: AppPreferences
): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const cleanNama = clampString(profile.nama, BLUEPRINT_LIMITS.NAMA_MAX) || 'Mahasiswa';
  const cleanTime = BLUEPRINT_LIMITS.DEADLINE_TIME_REGEX.test(preferences.defaultDeadlineTime)
    ? preferences.defaultDeadlineTime
    : '23:59';

  try {
    await updateDoc(userRef, {
      nama: cleanNama,
      nim: clampString(profile.nim, BLUEPRINT_LIMITS.NIM_MAX),
      kelas: clampString(profile.kelas, BLUEPRINT_LIMITS.KELAS_MAX),
      institusi: clampString(profile.institusi, BLUEPRINT_LIMITS.INSTITUSI_MAX),
      defaultDeadlineTime: cleanTime,
      defaultSortOrder: preferences.defaultSortOrder,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserTasks(
  uid: string,
  onData: (tasks: TaskItem[]) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const path = 'tasks';
  const q = query(collection(db, path), where('userId', '==', uid), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: TaskItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const status: TaskStatus =
          d.status === 'belum_dikerjakan' ||
          d.status === 'sedang_dikerjakan' ||
          d.status === 'selesai'
            ? d.status
            : 'belum_dikerjakan';
        return {
          id: docSnap.id,
          userId: typeof d.userId === 'string' ? d.userId : uid,
          judul: typeof d.judul === 'string' ? d.judul : '',
          mataKuliah: typeof d.mataKuliah === 'string' ? d.mataKuliah : '',
          namaDosen: typeof d.namaDosen === 'string' ? d.namaDosen : '',
          deskripsi: typeof d.deskripsi === 'string' ? d.deskripsi : '',
          tanggalPemberian: typeof d.tanggalPemberian === 'string' ? d.tanggalPemberian : '',
          tanggalPengumpulan: typeof d.tanggalPengumpulan === 'string' ? d.tanggalPengumpulan : '',
          status,
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createTaskInFirestore(
  uid: string,
  taskId: string,
  input: {
    judul: string;
    mataKuliah: string;
    namaDosen: string;
    deskripsi: string;
    tanggalPemberian: string;
    tanggalPengumpulan: string;
    status: TaskStatus;
  }
): Promise<void> {
  const path = `tasks/${taskId}`;
  const payload = sanitizeTaskPayload(uid, input);
  try {
    await setDoc(doc(db, 'tasks', taskId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTaskInFirestore(
  uid: string,
  taskId: string,
  input: {
    judul: string;
    mataKuliah: string;
    namaDosen: string;
    deskripsi: string;
    tanggalPemberian: string;
    tanggalPengumpulan: string;
    status: TaskStatus;
  }
): Promise<void> {
  const path = `tasks/${taskId}`;
  const payload = sanitizeTaskPayload(uid, input);
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      judul: payload.judul,
      mataKuliah: payload.mataKuliah,
      namaDosen: payload.namaDosen,
      deskripsi: payload.deskripsi,
      tanggalPemberian: payload.tanggalPemberian,
      tanggalPengumpulan: payload.tanggalPengumpulan,
      status: payload.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTaskStatusInFirestore(
  taskId: string,
  status: TaskStatus
): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTaskInFirestore(taskId: string): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchCreateTasksInFirestore(
  uid: string,
  items: TaskItem[]
): Promise<void> {
  const path = 'tasks';
  const chunkSize = 400;
  try {
    for (let i = 0; i < items.length; i += chunkSize) {
      const chunk = items.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const item of chunk) {
        const safeId = BLUEPRINT_LIMITS.ID_REGEX.test(item.id)
          ? item.id.slice(0, BLUEPRINT_LIMITS.USER_ID_MAX)
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const payload = sanitizeTaskPayload(uid, item);
        batch.set(doc(db, 'tasks', safeId), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function batchDeleteTasksInFirestore(taskIds: string[]): Promise<void> {
  const path = 'tasks';
  const chunkSize = 400;
  try {
    for (let i = 0; i < taskIds.length; i += chunkSize) {
      const chunk = taskIds.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.delete(doc(db, 'tasks', id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
