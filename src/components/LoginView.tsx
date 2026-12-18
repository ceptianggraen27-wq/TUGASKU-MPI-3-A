import { BookOpenCheck, CalendarCheck2, Lock, ShieldCheck } from 'lucide-react';
import { PROJECT_INFO } from '../types/task';

interface LoginViewProps {
  isSigningIn: boolean;
  errorMessage: string | null;
  onSignIn: () => void;
}

export function LoginView({ isSigningIn, errorMessage, onSignIn }: LoginViewProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          {/* Brand Header */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <BookOpenCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">TugasKu</h1>
              <p className="text-xs text-slate-500">Manajemen Jadwal Pengumpulan Tugas Mahasiswa</p>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">Masuk ke Akun Mahasiswa</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Masuk dengan akun Google Anda agar jadwal tugas tersimpan aman di cloud, tidak hilang saat ganti perangkat, dan terpisah dari pengguna lain.
            </p>
          </div>

          {/* Key Benefits */}
          <ul className="space-y-2.5 pt-1 text-xs text-slate-600">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Data pribadi tersimpan aman dan hanya dapat diakses oleh akun Anda.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CalendarCheck2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Sinkronisasi otomatis di HP dan laptop tanpa perlu ekspor manual.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Dilindungi autentikasi Google dan aturan keamanan Firestore.</span>
            </li>
          </ul>

          {errorMessage && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
            >
              {errorMessage}
            </div>
          )}

          <button
            type="button"
            onClick={onSignIn}
            disabled={isSigningIn}
            className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 min-h-[46px] bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>{isSigningIn ? 'Menghubungkan akun Google...' : 'Masuk dengan Google'}</span>
          </button>
        </div>
      </div>

      <footer className="text-center text-xs text-slate-400 py-2">
        {PROJECT_INFO.namaAplikasi} · {PROJECT_INFO.institusi} · {PROJECT_INFO.tahun}
      </footer>
    </div>
  );
}
