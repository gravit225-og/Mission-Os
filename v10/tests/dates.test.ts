import { describe, expect, it } from 'vitest';
import { localDateKey } from '../src/domain/dates';

describe('localDateKey', () => {
  it('formats the device-local calendar date without converting it to UTC', () => {
    const localMidnight = new Date(2026, 11, 24, 0, 15, 0);
    expect(localDateKey(localMidnight)).toBe('2026-12-24');
  });

  it('pads month and day values', () => {
    const localDate = new Date(2026, 0, 5, 12, 0, 0);
    expect(localDateKey(localDate)).toBe('2026-01-05');
  });

  it('uses the current local date when no date is supplied', () => {
    expect(localDateKey()).toBe(localDateKey(new Date()));
  });
});
