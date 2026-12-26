import '@testing-library/dom';
import { render, screen, within } from '../../testUtils';
import { Receipt } from '../../../app/dashboard/_components';
import type { Order } from '../../../types/order';

const order: Order = {
  id: 2384,
  customer: { name: 'Elena Moreau', email: 'elena.moreau@example.com' },
  status: 'to-ship',
  placedAt: '2026-06-28T09:00:00Z',
  items: [
    { product: 'Fountain pen', quantity: 2, price: 8900 },
    { product: 'Ink bottle', quantity: 1, price: 2200 },
  ],
  total: 20_000,
};

describe('Receipt', () => {
  it('bills what was ordered, between the name of the store and its message', async () => {
    render(<Receipt store={{ name: 'Paper Boat', message: 'Until soon.' }} order={order} />);

    const receipt = await screen.findByRole('article', { name: 'Receipt of order 2384' });
    expect(receipt).toHaveTextContent(/^Paper Boat.*Elena Moreau, Sunday, Jun 28.*Until soon\.$/);
    const texts = (role: string) =>
      within(receipt)
        .getAllByRole(role)
        .map((element) => element.textContent);
    expect(texts('term')).toEqual(['2 × Fountain pen', 'Ink bottle', 'Total']);
    expect(texts('definition')).toEqual(['$178.00', '$22.00', '$200.00']);
  });
});
