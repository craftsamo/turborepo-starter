import { useEffect, useState } from 'react';
import { render, screen } from './testUtils';

/** Shows `loaded` once a promise settles after the first render, as a fetch would. */
function Late() {
  const [text, setText] = useState('loading');
  useEffect(() => {
    void new Promise((resolve) => setTimeout(resolve, 20)).then(() => setText('loaded'));
  }, []);
  return <p>{text}</p>;
}

describe('test environment', () => {
  // React's scheduler starts work outside `act` through the global `setImmediate`.
  it('renders a state update that arrives after the render', async () => {
    render(<Late />);
    expect(await screen.findByText('loaded')).toBeInTheDocument();
  });
});
