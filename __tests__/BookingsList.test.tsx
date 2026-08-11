import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookingsList from '@/components/BookingsList';
import type { Booking } from '@/lib/types';

// Mock the supabase client module to avoid browser client creation
jest.mock('@/lib/supabase/client', () => ({ createClient: () => ({}) }));

describe('BookingsList', () => {
  const booking: Booking = {
    id: 'b1',
    guest_name: 'Test',
    guest_email: 'test@example.com',
    guest_phone: null,
    notes: null,
    service_id: 's1',
    booking_date: '2099-01-01',
    start_time: '10:00:00',
    end_time: '10:30:00',
    status: 'confirmed',
    services: { id: 's1', name: 'Test Service', duration_minutes: 30 },
  } as unknown as Booking;

  beforeEach(() => {
    // mock fetch for cancellation endpoint
    global.fetch = jest.fn(() => Promise.resolve({ ok: true } as unknown)) as jest.Mock;
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  test('calls PATCH endpoint when cancelling a booking', async () => {
    render(<BookingsList initialBookings={[booking]} />);

    const cancelButton = screen.getByRole('button', { name: /Cancelar/i });
    await userEvent.click(cancelButton);

    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toMatch(/\/api\/my-bookings\/b1/);
  });
});
