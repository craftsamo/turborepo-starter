import { countOrders } from '@/server/orders';

/** How many orders wait to be shipped, for the navigation. Nothing when none does. */
export const OrdersToShip = async () => {
  const count = await countOrders({ status: 'to-ship' });
  if (count === 0) return null;
  return (
    <>
      {count}
      <span className='sr-only'> to ship</span>
    </>
  );
};
