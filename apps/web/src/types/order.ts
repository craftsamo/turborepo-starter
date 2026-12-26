export const ORDER_STATUSES = ['to-ship', 'shipped', 'refunded'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderItem {
  product: string;
  quantity: number;
  /** Price of one, in cents. */
  price: number;
}

export interface Order {
  id: number;
  customer: { name: string; email: string };
  status: OrderStatus;
  /** When it was placed, as an ISO 8601 date and time in UTC. */
  placedAt: string;
  items: OrderItem[];
  /** Sum of the items, in cents. */
  total: number;
}

/** What was sold on a day. Refunded orders count for nothing. */
export interface SalesDay {
  /** As `YYYY-MM-DD`. */
  day: string;
  /** In cents. */
  revenue: number;
  orders: number;
}

/** The sales of a period and of the one of the same length before it, each day by day. */
export interface Sales {
  current: SalesDay[];
  previous: SalesDay[];
}
