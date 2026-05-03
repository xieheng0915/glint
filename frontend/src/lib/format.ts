export function compactNumber(value: number | null | undefined) {
  if (!value) return '0';
  return new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatDate(value: string | null | undefined) {
  if (!value) return 'Unpublished';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unpublished';

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}
