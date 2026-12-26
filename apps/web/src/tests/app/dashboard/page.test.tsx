import '@testing-library/dom';
import { cookies } from 'next/headers';
import { act, render, screen, userEvent, waitFor, within } from '../../testUtils';
import OverviewPage from '../../../app/dashboard/page';
import { CHANGES_COOKIE, writeChanges } from '../../../server/changes';
import { findOrders } from '../../../server/orders';

let params: Record<string, string> = {};
vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(params),
}));

const renderPage = async (searchParams: Record<string, string> = {}) => {
  params = searchParams;
  const page = await OverviewPage({
    params: Promise.resolve({}),
    searchParams: Promise.resolve(searchParams),
  });
  // A link prefetches when the pointer reaches it.
  render(page, { router: { prefetch: async () => {} } });
  await act(async () => {});
};

const heading = () => screen.getByRole('heading', { level: 1 });

beforeEach(async () => {
  (await cookies()).delete(CHANGES_COOKIE);
  // Nothing has a size here, so the chart must not measure itself, or it draws nothing.
  vi.stubGlobal('ResizeObserver', undefined);
});

describe('OverviewPage', () => {
  it('says how the last 30 days went, in a scroll region of its own', async () => {
    await renderPage();

    expect(heading()).toHaveTextContent(/^Revenue is up \d+% on the 30 days before\.$/);
    expect(screen.getByRole('main')).toHaveAttribute('data-mode', 'flow');
  });

  it('takes the period from its address, and leads to the others', async () => {
    await renderPage({ days: '7' });

    expect(heading()).toHaveTextContent(/on the 7 days before\.$/);
    const links = within(screen.getByRole('group', { name: 'Period' })).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/dashboard?days=7',
      '/dashboard',
      '/dashboard?days=90',
    ]);
    expect(links.map((link) => link.getAttribute('aria-current'))).toEqual(['true', null, null]);
  });

  it('speaks of the metric that is chosen, in the heading and in the chart', async () => {
    await renderPage({ days: 'nonsense' });

    await userEvent.setup().click(screen.getByRole('tab', { name: /^Average order/ }));

    expect(heading()).toHaveTextContent(/^The average order is down \d+% on the 30 days before\.$/);
    const panel = within(screen.getByRole('tabpanel', { name: /^Average order/ }));
    expect(
      await panel.findByRole('application', { name: 'Average order so far, day by day' }),
    ).toBeInTheDocument();
  });

  it('reads out the figures of the day the arrow keys come to', async () => {
    await renderPage();
    const user = userEvent.setup();
    const chart = await screen.findByRole('application', { name: 'Revenue so far, day by day' });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    act(() => chart.focus());
    await user.keyboard('{ArrowRight}{ArrowRight}');

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        /^Jun 3Before\$[\d,]+This time\$[\d,]+$/,
      ),
    );
  });

  it('leads to the orders that have waited the longest', async () => {
    await renderPage();

    const section = screen.getByRole('region', { name: 'Ship these first' });
    const orders = await findOrders({ status: 'to-ship', oldestFirst: true, limit: 5 });
    expect(
      within(within(section).getByRole('list'))
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(orders.map(({ id }) => `/dashboard/orders?order=${id}`));
  });

  it('says so when no order waits', async () => {
    const waiting = await findOrders({ status: 'to-ship', limit: 100 });
    await writeChanges({ statuses: waiting.map(({ id }) => [id, 'shipped']) });

    await renderPage();

    const section = within(screen.getByRole('region', { name: 'Ship these first' }));
    expect(section.getByText('Nothing is waiting')).toBeInTheDocument();
    expect(section.queryByRole('list')).not.toBeInTheDocument();
  });
});
