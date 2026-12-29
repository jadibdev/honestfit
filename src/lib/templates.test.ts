import { describe, expect, it } from 'vitest';
import { formatDateRange, safeSectionTitle } from './templates';

describe('safeSectionTitle', () => {
  it('keeps short single section titles', () => {
    expect(safeSectionTitle('SHIPPED PRODUCTS', 'Projects')).toBe('SHIPPED PRODUCTS');
    expect(safeSectionTitle('  Open Source  ', 'Projects')).toBe('Open Source');
  });

  it('falls back for empty, semicolon-joined, or overly long titles', () => {
    expect(safeSectionTitle(undefined, 'Projects')).toBe('Projects');
    expect(safeSectionTitle('   ', 'Experience')).toBe('Experience');
    expect(
      safeSectionTitle('OPEN SOURCE · MERGED; EARLIER PROJECTS · LATE 2025 – MID 2026', 'Projects')
    ).toBe('Projects');
    expect(safeSectionTitle('A'.repeat(36), 'Projects')).toBe('Projects');
  });
});

describe('formatDateRange', () => {
  it('joins both dates with the separator and omits dangling separators', () => {
    expect(formatDateRange('Jan 2022', 'Present')).toBe('Jan 2022 – Present');
    expect(formatDateRange('2025', undefined)).toBe('2025');
    expect(formatDateRange('', 'Nov 2026')).toBe('Nov 2026');
    expect(formatDateRange('', '')).toBe('');
    expect(formatDateRange(undefined, undefined)).toBe('');
    expect(formatDateRange('Oct 2026', 'Nov 2026', ' -> ')).toBe('Oct 2026 -> Nov 2026');
    expect(formatDateRange('Dec 2026', 'Dec 2026')).toBe('Dec 2026');
  });
});
