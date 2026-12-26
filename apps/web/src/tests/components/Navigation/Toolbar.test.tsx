import '@testing-library/dom';
import { act, render, screen, within } from '../../testUtils';
import { Toolbar } from '../../../components/Navigation';

vi.mock('next/navigation', () => ({ usePathname: () => '/showcase/streaming' }));

describe('Toolbar', () => {
  it('marks the item of the page itself and not its parent', async () => {
    await act(async () => {
      render(
        <Toolbar
          items={[
            { label: 'Showcase', href: '/showcase', icon: null },
            { label: 'Streaming', href: '/showcase/streaming', icon: null },
          ]}
        />,
      );
    });

    const nav = screen.getByRole('navigation', { name: 'Primary' });
    const current = within(nav).getAllByRole('link', { current: 'page' });
    expect(current.map((link) => link.textContent)).toEqual(['Streaming']);
  });
});
