import { useEffect, useRef, useState } from 'react';
import { GripHorizontal, X } from 'lucide-react';
import { cn } from '../../utils/cn';

const HEADER_VARIANTS = {
  indigo: {
    bar: 'bg-gradient-to-r from-indigo-600 to-brand-600 text-white',
    subtitle: 'text-indigo-100',
    grip: 'text-indigo-200',
    close: 'text-indigo-100 hover:bg-white/15 hover:text-white',
  },
  emerald: {
    bar: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white',
    subtitle: 'text-emerald-100',
    grip: 'text-emerald-200',
    close: 'text-emerald-100 hover:bg-white/15 hover:text-white',
  },
  sky: {
    bar: 'bg-gradient-to-r from-sky-600 to-blue-600 text-white',
    subtitle: 'text-sky-100',
    grip: 'text-sky-200',
    close: 'text-sky-100 hover:bg-white/15 hover:text-white',
  },
  amber: {
    bar: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white',
    subtitle: 'text-amber-50',
    grip: 'text-amber-100',
    close: 'text-amber-50 hover:bg-white/15 hover:text-white',
  },
  purple: {
    bar: 'bg-gradient-to-r from-purple-600 to-violet-600 text-white',
    subtitle: 'text-purple-100',
    grip: 'text-purple-200',
    close: 'text-purple-100 hover:bg-white/15 hover:text-white',
  },
  rose: {
    bar: 'bg-gradient-to-r from-rose-600 to-pink-600 text-white',
    subtitle: 'text-rose-100',
    grip: 'text-rose-200',
    close: 'text-rose-100 hover:bg-white/15 hover:text-white',
  },
};

export default function DraggableModal({
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-md',
  variant = 'indigo',
  children,
}) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const draggingRef = useRef(false);
  const startRef = useRef({ x: 0, y: 0 });
  const theme = HEADER_VARIANTS[variant] || HEADER_VARIANTS.indigo;

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!draggingRef.current) return;
      setPos({
        x: e.clientX - startRef.current.x,
        y: e.clientY - startRef.current.y,
      });
    };

    const handleMouseUp = () => {
      draggingRef.current = false;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const handleMouseDown = (e) => {
    if (e.target.closest('button')) return;
    draggingRef.current = true;
    startRef.current = {
      x: e.clientX - pos.x,
      y: e.clientY - pos.y,
    };
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
        className={cn(
          'max-h-[90vh] w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl',
          maxWidth
        )}
      >
        <div
          onMouseDown={handleMouseDown}
          title="Tahan & geser untuk memindahkan jendela"
          className={cn(
            'flex cursor-move select-none items-center justify-between px-6 py-4',
            theme.bar
          )}
        >
          <div className="flex items-center gap-2.5">
            <GripHorizontal className={cn('h-4 w-4 shrink-0', theme.grip)} />
            <div>
              <h3 className="text-base font-bold">{title}</h3>
              {subtitle && <p className={cn('text-xs', theme.subtitle)}>{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={cn('rounded-lg p-1 transition', theme.close)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[calc(90vh-4.5rem)] overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}
