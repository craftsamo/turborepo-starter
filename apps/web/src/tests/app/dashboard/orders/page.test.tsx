import '@testing-library/dom';
import { act, render, screen, userEvent } from '../../../testUtils';
import OrdersPage from '../../../../app/dashboard/orders/page';
import { countOrders, findOrders } from '../../../../server/orders';

let params: Record<string, string> = {};
const push = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard/orders',
  useRouter: () => ({ push, replace }),
  useSearchParams: () => new URLSearchParams(params),
}));

const renderPage = async (searchParams: Record<string, string> = {}) => {
  params = searchParams;
  const page = await OrdersPage({
    params: Promise.resolve({}),
    searchParams: Promise.resolve(searchParams),
  });
  // A link prefetches when the pointer reaches it.
  render(page, { router: { prefetch: async () => {} } });
  await act(async () => {});
  return userEvent.setup();
};

const heading = (level: number) => screen.getAllByRole('heading', { level })[0];
const chosenRow = () => document.querySelector('a[id^="order-"][aria-current="true"]');

beforeEach(() => {
  vi.clearAllMocks();
  Element.prototype.scrollIntoView = vi.fn();
});

describe('the list of orders', () => {
  it('counts the ones that wait, and begins with those of today', async () => {
    await renderPage();

    const waiting = await countOrders({ status: 'to-ship' });
    expect(heading(1)).toHaveTextContent(`${waiting} orders are waiting to ship.`);
    expect(heading(2)).toHaveTextContent('Today');
    expect(screen.getByRole('region', { name: 'Today' })).toBeInTheDocument();
  });

  it('keeps its status on the way to more orders, and starts over with another one', async () => {
    await renderPage({ status: 'shipped', order: '2384', show: '100' });

    expect(heading(1)).toHaveTextContent(/^[\d,]+ orders have been shipped\.$/);
    expect(screen.getByRole('link', { name: 'Show 50 more' })).toHaveAttribute(
      'href',
      '/dashboard/orders?status=shipped&show=150&order=2384',
    );
    expect(screen.getByRole('link', { name: 'Refunded' })).toHaveAttribute(
      'href',
      '/dashboard/orders?status=refunded',
    );
  });

  it('starts over with every search', async () => {
    const user = await renderPage({ status: 'to-ship', order: '2384', show: '100' });

    await user.type(screen.getByRole('searchbox', { name: 'Search orders' }), 'h');

    expect(replace).toHaveBeenLastCalledWith('/dashboard/orders?status=to-ship&q=h', {
      scroll: false,
    });
  });

  it('leads back to all orders when a search finds none', async () => {
    await renderPage({ q: 'nothing like this' });

    expect(heading(1)).toHaveTextContent('No order matches “nothing like this”.');
    expect(screen.getByRole('link', { name: 'Show all orders' })).toHaveAttribute(
      'href',
      '/dashboard/orders',
    );
  });
});

describe('an order', () => {
  it('is the first of the list until one is chosen', async () => {
    const [first, second] = await findOrders({ limit: 2 });
    const user = await renderPage();
    expect(screen.getByRole('article', { name: `Receipt of order ${first!.id}` })).toBeVisible();
    expect(chosenRow()).toBeNull();

    await user.click(document.getElementById(`order-${second!.id}`)!);

    expect(push).toHaveBeenCalledWith(`/dashboard/orders?order=${second!.id}`, { scroll: false });
  });

  it('is the one in the address, with a way back to the list', async () => {
    await renderPage({ status: 'to-ship', order: '2384' });

    expect(chosenRow()).toHaveAttribute('id', 'order-2384');
    expect(screen.getByRole('article', { name: 'Receipt of order 2384' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Orders' })).toHaveAttribute(
      'href',
      '/dashboard/orders?status=to-ship',
    );
  });

  it('is said to be missing when there is none with that number', async () => {
    await renderPage({ order: '9' });

    expect(screen.getByText('There is no order 9.')).toBeInTheDocument();
  });
});
