import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { frontDeskApi } from '@/api/services/frontdesk.service';
import { roomsApi } from '@/api/services/catalog.service';
import { renderWithProviders } from '@/test/render';
import FrontDeskPage from './FrontDeskPage';

describe('FrontDeskPage check-in', () => {
  it('assigns the chosen room and closes the dialog', async () => {
    const user = userEvent.setup();
    const checkIn = vi.spyOn(frontDeskApi, 'checkIn');
    renderWithProviders(<FrontDeskPage />, { permissions: ['frontdesk:checkin'] });

    const [firstArrival] = await screen.findAllByRole('button', { name: 'Check in' });
    await user.click(firstArrival);

    const dialog = await screen.findByRole('dialog');
    const complete = within(dialog).getByRole('button', { name: 'Complete check-in' });
    expect(complete).toBeDisabled();

    const [room] = await within(dialog).findAllByRole('button', { name: /^\d{3}/ });
    const roomNumber = room.textContent!.match(/^\d{3}/)![0];
    await user.click(room);
    expect(complete).toBeEnabled();

    await user.click(complete);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(checkIn).toHaveBeenCalledOnce();
    const [, { roomId }] = checkIn.mock.calls[0];
    expect((await roomsApi.detail(roomId)).number).toBe(roomNumber);
  });
});
