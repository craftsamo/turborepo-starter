import '@testing-library/dom';
import { cookies } from 'next/headers';
import { render, waitFor } from '../../testUtils';
import { OrdersToShip } from '../../../app/dashboard/_components/OrdersToShip';
import { CHANGES_COOKIE, writeChanges } from '../../../server/changes';
import { findOrders } from '../../../server/orders';

beforeEach(async () => {
  (await cookies()).delete(CHANGES_COOKIE);
});

describe('OrdersToShip', () => {
  it('counts the orders that wait, and is empty when none does', async () => {
    const waiting = await findOrders({ status: 'to-ship', limit: 100 });
    const { container } = render(<>{await OrdersToShip()}</>);
    await waitFor(() => expect(container).toHaveTextContent(`${waiting.length} to ship`));

    await writeChanges({ statuses: waiting.map(({ id }) => [id, 'shipped']) });

    expect(await OrdersToShip()).toBeNull();
  });
});
