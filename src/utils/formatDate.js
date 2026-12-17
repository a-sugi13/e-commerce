import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export function formatDate(date, pattern = 'dd MMM yyyy') {
  if (!date) return '-';
  try {
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return '-';
    return format(parsed, pattern, { locale: id });
  } catch {
    return '-';
  }
}
