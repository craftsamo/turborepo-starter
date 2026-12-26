'use server';

import { getOrder, saveOrderStatus } from '@/server/orders';
import type { OrderStatus } from '@/types/order';

/** Marks an order as shipped, or takes that back. */
export async function changeOrderStatus(id: number, status: OrderStatus): Promise<void> {
  // Anyone can call a Server Function with anything, so it checks what the page does not offer.
  const order = await getOrder(id);
  if (!order || order.status === 'refunded' || !['to-ship', 'shipped'].includes(status)) {
    throw new Error(`Order ${id} cannot become ${status}.`);
  }
  await saveOrderStatus(id, status);
}
