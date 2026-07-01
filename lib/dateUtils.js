const UNITS = [
  { limit: 60, seconds: 1, label: 'second' },
  { limit: 60 * 60, seconds: 60, label: 'minute' },
  { limit: 60 * 60 * 24, seconds: 60 * 60, label: 'hour' },
  { limit: 60 * 60 * 24 * 30, seconds: 60 * 60 * 24, label: 'day' },
  { limit: 60 * 60 * 24 * 365, seconds: 60 * 60 * 24 * 30, label: 'month' },
];

// Formats an ISO timestamp as a short relative-time string, e.g. "5 minutes ago".
// Falls back to the raw ISO string for invalid input.
export function formatRelativeTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffSeconds < 0) {
    return 'just now';
  }
  if (diffSeconds < 5) {
    return 'just now';
  }

  for (const unit of UNITS) {
    if (diffSeconds < unit.limit) {
      const value = Math.floor(diffSeconds / unit.seconds);
      return `${value} ${unit.label}${value === 1 ? '' : 's'} ago`;
    }
  }

  const years = Math.floor(diffSeconds / (60 * 60 * 24 * 365));
  return `${years} year${years === 1 ? '' : 's'} ago`;
}
