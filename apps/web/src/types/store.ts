/** What the owner says of the store, as customers read it on a receipt. */
export interface Store {
  name: string;
  /** What stands under the total. */
  message: string;
}

/** The most characters a receipt has room for. */
export const STORE_LIMITS: Record<keyof Store, number> = { name: 30, message: 140 };
