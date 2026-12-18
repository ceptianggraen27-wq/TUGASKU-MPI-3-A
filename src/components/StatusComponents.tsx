import { AlertTriangle, CheckCircle2, Clock, CircleDashed } from 'lucide-react';
import { DeadlineUrgency, TaskStatus } from '../types/task';
import { STATUS_LABELS, URGENCY_LABELS } from '../utils/taskUtils';

interface StatusIndicatorProps {
  status: TaskStatus;
}

export function StatusIndicator({ status }: StatusIndicatorProps) {
  if (status === 'selesai') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
        <span>{STATUS_LABELS[status]}</span>
      </span>
    );
  }
  if (status === 'sedang_dikerjakan') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0 text-blue-600" aria-hidden="true" />
        <span>{STATUS_LABELS[status]}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <CircleDashed className="w-3.5 h-3.5 shrink-0 text-slate-500" aria-hidden="true" />
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}

interface UrgencyLabelProps {
  urgency: DeadlineUrgency;
}

export function UrgencyLabel({ urgency }: UrgencyLabelProps) {
  if (urgency === 'normal') return null;

  if (urgency === 'terlambat') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-md whitespace-nowrap">
        <AlertTriangle className="w-3 h-3 shrink-0 text-red-600" aria-hidden="true" />
        <span>{URGENCY_LABELS.terlambat}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md whitespace-nowrap">
      <Clock className="w-3 h-3 shrink-0 text-amber-600" aria-hidden="true" />
      <span>{URGENCY_LABELS.segera}</span>
    </span>
  );
}

interface QuickStatusSelectProps {
  value: TaskStatus;
  onChange: (status: TaskStatus) => void;
  ariaLabel?: string;
}

export function QuickStatusSelect({ value, onChange, ariaLabel }: QuickStatusSelectProps) {
  const colorStyles =
    value === 'selesai'
      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 focus:border-emerald-500 focus:ring-emerald-500/20'
      : value === 'sedang_dikerjakan'
      ? 'border-blue-200 bg-blue-50/70 text-blue-800 focus:border-blue-500 focus:ring-blue-500/20'
      : 'border-slate-200 bg-white text-slate-700 focus:border-blue-500 focus:ring-blue-500/20';

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as TaskStatus)}
      aria-label={ariaLabel || 'Ubah status pengerjaan'}
      className={`text-xs font-medium rounded-lg border px-2.5 py-1.5 min-h-[34px] transition-colors cursor-pointer focus:outline-none focus:ring-2 ${colorStyles}`}
    >
      <option value="belum_dikerjakan">Belum Dikerjakan</option>
      <option value="sedang_dikerjakan">Sedang Dikerjakan</option>
      <option value="selesai">Selesai</option>
    </select>
  );
}
