import { describe, expect, it } from 'vitest';
import { safeSectionTitle } from './templates';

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
