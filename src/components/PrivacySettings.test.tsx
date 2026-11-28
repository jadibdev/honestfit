import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PrivacySettings } from './PrivacySettings';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

describe('PrivacySettings copy', () => {
  it("says history-off results are not stored in this site's database", () => {
    render(<PrivacySettings />);
    expect(screen.getByText(/never stored in this site's database/)).toBeTruthy();
    expect(screen.queryByText(/our servers/i)).toBeNull();
  });
});
