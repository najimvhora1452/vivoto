/**
 * Mirrors TrimVideoUtils.stringForTime from Android app.
 * Formats milliseconds into MM:SS.ms or H:MM:SS.ms.
 */
export function stringForTime(timeMs: number): string {
  const safeMs = Math.max(0, Number.isFinite(timeMs) ? timeMs : 0);
  const totalSeconds = safeMs / 1000;
  const seconds = totalSeconds % 60;
  const minutes = Math.floor((totalSeconds / 60) % 60);
  const hours = Math.floor(totalSeconds / 3600);

  const secStr = seconds.toFixed(2).padStart(5, '0');
  const minStr = String(minutes).padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${minStr}:${secStr}`;
  }
  return `${minStr}:${secStr}`;
}

export function formatProjectTimestamp(ms: number): string {
  const d = new Date(ms);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
}
