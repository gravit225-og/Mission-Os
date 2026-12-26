/** Returns a calendar date key in the device's local timezone. */
export function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Converts a stored date or timestamp to the device's local calendar date. */
export function localDateKeyFromValue(value?: string): string | undefined {
  if (!value) return undefined;
  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return localDateKey(parsed);
}
