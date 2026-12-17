import { useRef } from 'react';
import { Calendar } from 'lucide-react';
import { cn } from '../../utils/cn';

function formatToIdDate(isoStr) {
  if (!isoStr) return '';
  const clean = String(isoStr).slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return clean;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

export default function IndonesianDateInput({
  value = '',
  onChange,
  required = false,
  disabled = false,
  placeholder = 'dd-mm-yyyy',
  className = '',
}) {
  const hiddenInputRef = useRef(null);

  const openPicker = () => {
    if (disabled) return;
    if (hiddenInputRef.current?.showPicker) {
      hiddenInputRef.current.showPicker();
    } else {
      hiddenInputRef.current?.focus();
      hiddenInputRef.current?.click();
    }
  };

  return (
    <div
      onClick={openPicker}
      className={cn(
        'relative flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 transition focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20',
        disabled && 'cursor-not-allowed bg-slate-100 text-slate-400',
        className
      )}
    >
      <span className={cn('font-mono text-xs font-medium', !value && 'text-slate-400')}>
        {value ? formatToIdDate(value) : placeholder}
      </span>
      <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
      <input
        ref={hiddenInputRef}
        type="date"
        required={required}
        disabled={disabled}
        value={value ? String(value).slice(0, 10) : ''}
        onChange={(e) => onChange?.(e.target.value)}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        tabIndex={-1}
      />
    </div>
  );
}
