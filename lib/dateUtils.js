export function formatRelativeTime(value, now = new Date()) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const elapsedSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  const absoluteSeconds = Math.abs(elapsedSeconds);
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  if (absoluteSeconds < 60) {
    return formatter.format(-elapsedSeconds, 'second');
  }

  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  if (Math.abs(elapsedMinutes) < 60) {
    return formatter.format(-elapsedMinutes, 'minute');
  }

  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (Math.abs(elapsedHours) < 24) {
    return formatter.format(-elapsedHours, 'hour');
  }

  const elapsedDays = Math.floor(elapsedHours / 24);
  if (Math.abs(elapsedDays) < 30) {
    return formatter.format(-elapsedDays, 'day');
  }

  const elapsedMonths = Math.floor(elapsedDays / 30);
  if (Math.abs(elapsedMonths) < 12) {
    return formatter.format(-elapsedMonths, 'month');
  }

  const elapsedYears = Math.floor(elapsedDays / 365);
  return formatter.format(-elapsedYears, 'year');
}
