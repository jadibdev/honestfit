import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { APP_CONFIG } from '@/lib/config';
import { PricingDialog } from './PricingDialog';

it('offers one pack at the price checkout charges, and sends a pack checkout accepts', async () => {
  const onSelectPack = vi.fn(async (_packId: string) => {});
  render(<PricingDialog open onOpenChange={() => {}} onSelectPack={onSelectPack} />);

  expect(screen.getByRole('heading').textContent).toBe('250 job applications for $5');
  fireEvent.click(screen.getByRole('button', { name: 'Buy for $5' }));
  await screen.findByRole('button', { name: 'Buy for $5' });

  const [packId] = onSelectPack.mock.calls[0]!;
  expect(APP_CONFIG.PACKS).toHaveProperty(packId, { price_cents: 500, generations: 250 });
});
