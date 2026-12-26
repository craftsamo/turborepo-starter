import { ORDER_STATUSES, type OrderStatus } from '@/types/order';

export const STATUS_LABELS: Record<OrderStatus, string> = {
  'to-ship': 'To ship',
  shipped: 'Shipped',
  refunded: 'Refunded',
};

/** Reads a status from a search parameter, or undefined when it is none. */
export const parseStatus = (value: string | string[] | undefined): OrderStatus | undefined =>
  ORDER_STATUSES.find((status) => status === value);
