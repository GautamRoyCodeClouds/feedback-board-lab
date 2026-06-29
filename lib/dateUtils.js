/**
 * Formats an ISO 8601 date string into a human-readable relative time string.
 * Pure JS implementation — no external dependencies.
 *
 * @param {string} isoString - An ISO 8601 date string (e.g. "2024-11-14T12:00:01.000Z")
 * @returns {string} A relative time string (e.g. "just now", "5 minutes ago", "3 days ago")
 *                   or the original isoString if it cannot be parsed.
 */
export function formatRelativeTime(isoString) {
  if (!isoString) return isoString;

  const date = new Date(isoString);
  if (isNaN(date.getTime())) return isoString;

  const nowMs = Date.now();
  const diffMs = nowMs - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 0) return 'just now'; // future date guard
  if (diffSec < 60) return 'just now';

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return diffMin === 1 ? '1 minute ago' : `${diffMin} minutes ago`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return diffHr === 1 ? '1 hour ago' : `${diffHr} hours ago`;

  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return diffDay === 1 ? '1 day ago' : `${diffDay} days ago`;

  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return diffMonth === 1 ? '1 month ago' : `${diffMonth} months ago`;

  const diffYear = Math.floor(diffMonth / 12);
  return diffYear === 1 ? '1 year ago' : `${diffYear} years ago`;
}
