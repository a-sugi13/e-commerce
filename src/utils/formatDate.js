import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export function formatDate(date, pattern = 'dd MMM yyyy') {
  if (!date) return '-';
  return format(new Date(date), pattern, { locale: id });
}
