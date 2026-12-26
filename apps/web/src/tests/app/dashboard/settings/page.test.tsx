import '@testing-library/dom';
import { cookies } from 'next/headers';
import { toast } from '@workspace/ui/components/sonner';
import { act, render, screen, userEvent } from '../../../testUtils';
import { saveSettings } from '../../../../app/dashboard/settings/actions';
import SettingsPage from '../../../../app/dashboard/settings/page';
import { CHANGES_COOKIE } from '../../../../server/changes';
import { getStore } from '../../../../server/store';
import { STORE_LIMITS } from '../../../../types/store';

// The real one, which a test can make fail.
vi.mock('../../../../app/dashboard/settings/actions', async (importActual) => {
  const actual = await importActual<typeof import('../../../../app/dashboard/settings/actions')>();
  return { saveSettings: vi.fn(actual.saveSettings) };
});

const renderPage = async () => {
  await act(async () => {
    render(await SettingsPage());
  });
  return {
    user: userEvent.setup(),
    name: screen.getByRole('textbox', { name: 'Store name' }),
    message: screen.getByRole('textbox', { name: 'Message' }),
    save: screen.getByRole('button', { name: 'Save' }),
    receipt: screen.getByRole('article'),
  };
};

beforeEach(async () => {
  (await cookies()).delete(CHANGES_COOKIE);
});

describe('SettingsPage', () => {
  it('shows on a receipt what is typed', async () => {
    const { user, name, receipt } = await renderPage();
    expect(receipt).toHaveTextContent('Marginalia');

    await user.type(name, ' Books');

    expect(receipt).toHaveTextContent('Marginalia Books');
  });

  it('saves, and says so until the form says something else', async () => {
    const { user, message, save } = await renderPage();
    await user.type(message, '{Enter}See you soon. ');

    await user.click(save);

    expect(await screen.findByText(/^Saved\./)).toBeInTheDocument();
    expect((await getStore()).message).toBe('Thank you for writing by hand.\nSee you soon.');

    await user.type(message, '!');

    expect(screen.queryByText(/^Saved\./)).not.toBeInTheDocument();
  });

  it('says what is wrong at its field, and saves nothing', async () => {
    const { user, name, message, save } = await renderPage();
    await user.clear(name);
    await user.type(message, ' Again.');

    await user.click(save);

    expect(await screen.findByText('A receipt needs the name of the store.')).toBeInTheDocument();
    expect(name).toBeInvalid();
    expect(name).toHaveFocus();
    expect(name).toHaveAccessibleDescription('A receipt needs the name of the store.');
    expect(message).toHaveValue('Thank you for writing by hand. Again.');
    expect((await getStore()).name).toBe('Marginalia');
  });

  it('keeps what was typed when saving fails', async () => {
    const toastSpy = vi.spyOn(toast, 'error').mockReturnValue('not-saved');
    vi.mocked(saveSettings).mockRejectedValueOnce(new Error('offline'));
    const { user, name, save } = await renderPage();
    await user.type(name, ' Books');

    await user.click(save);

    expect(toastSpy).toHaveBeenCalledWith('The settings could not be saved. Try again.');
    expect(name).toHaveValue('Marginalia Books');
    expect(screen.queryByText(/^Saved\./)).not.toBeInTheDocument();
  });

  it('checks the lengths on the server too, where a line break is one character', async () => {
    const send = (message: string) => {
      const form = new FormData();
      form.set('name', 'Paper Boat');
      form.set('message', message);
      return saveSettings({ errors: {} }, form);
    };

    const full = `a\r\n${'b'.repeat(STORE_LIMITS.message - 2)}`;
    expect((await send(full)).errors).toEqual({});
    expect((await send(`${full}b`)).errors).toEqual({
      message: `At most ${STORE_LIMITS.message} characters fit here.`,
    });
  });
});
