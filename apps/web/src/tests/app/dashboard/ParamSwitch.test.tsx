import '@testing-library/dom';
import { act, render, screen, userEvent, within } from '../../testUtils';
import { ParamSwitch } from '../../../app/dashboard/_components';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard/orders',
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams({ q: 'hana', status: 'shipped', order: '2384' }),
}));

describe('ParamSwitch', () => {
  it('changes its own parameter, takes some others out and leaves the rest', async () => {
    render(
      <ParamSwitch
        label='Status'
        name='status'
        options={[
          { value: 'all', label: 'All' },
          { value: 'shipped', label: 'Shipped' },
          { value: 'refunded', label: 'Refunded' },
        ]}
        value='shipped'
        fallback='all'
        resets={['order']}
      />,
      // A link prefetches when the pointer reaches it.
      { router: { prefetch: async () => {} } },
    );
    await act(async () => {});

    const links = within(screen.getByRole('group', { name: 'Status' })).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/dashboard/orders?q=hana',
      '/dashboard/orders?q=hana&status=shipped',
      '/dashboard/orders?q=hana&status=refunded',
    ]);
    expect(screen.getByRole('link', { current: true })).toHaveTextContent('Shipped');

    await userEvent.setup().click(links[2]!);

    expect(push).toHaveBeenCalledWith('/dashboard/orders?q=hana&status=refunded', {
      scroll: false,
    });
  });
});
