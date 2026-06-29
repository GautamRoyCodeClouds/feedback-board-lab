// FIX #6: Real implementation of the previously-hallucinated helper.
// Converts an ISO timestamp into a short relative string like "3 hours ago".
// No external dependency — uses the built-in Intl.RelativeTimeFormat.

const DIVISIONS = [
  { amount: 60, unit: 'second' },
  { amount: 60, unit: 'minute' },
  { amount: 24, unit: 'hour' },
  { amount: 7, unit: 'day' },
  { amount: 4.34524, unit: 'week' },
  { amount: 12, unit: 'month' },
  { amount: Number.POSITIVE_INFINITY, unit: 'year' },
];

export function formatRelativeTime(isoString, now = Date.now()) {
  const then = new Date(isoString).getTime();
  if (Number.isNaN(then)) {
    // Fall back to the raw value if the input isn't a valid date.
    return isoString ?? '';
  }

  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  let duration = (then - now) / 1000; // seconds, negative for the past

  for (const division of DIVISIONS) {
    if (Math.abs(duration) < division.amount) {
      return rtf.format(Math.round(duration), division.unit);
    }
    duration /= division.amount;
  }

  return rtf.format(Math.round(duration), 'year');
}
