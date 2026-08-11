import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PublicBookingFlow from '@/components/public/PublicBookingFlow';
import type { Service, AvailabilityRule, AvailabilityException } from '@/lib/types';

// Mock Calendar and TimeSlots so tests can advance to step 3 by selecting a date and time
jest.mock('@/components/Calendar', () => ({ onSelect }: any) => (
  <button onClick={() => onSelect('2099-01-01')}>PickDate</button>
));
jest.mock('@/components/TimeSlots', () => ({ onSelect }: any) => (
  <button onClick={() => onSelect('10:00')}>PickTime</button>
));

const services: Service[] = [{ id: 's1', name: 'Mock', duration_minutes: 30 } as unknown as Service];
const rules: AvailabilityRule[] = [];
const exceptions: AvailabilityException[] = [];

describe('PublicBookingFlow', () => {
  test('prefills name and email and makes email readonly when authenticated', async () => {
    render(
      <PublicBookingFlow
        services={services}
        rules={rules}
        exceptions={exceptions}
        initialName="Juan Perez"
        initialEmail="juan@example.com"
        isAuthenticated={true}
      />
    );

    // Advance to step 2 and select date/time so we can reach step 3
    await userEvent.click(screen.getByText('Siguiente →'));
    await userEvent.click(screen.getByText('PickDate'));
    await userEvent.click(screen.getByText('PickTime'));
    await userEvent.click(screen.getByText('Siguiente →'));

    const nameInput = screen.getByDisplayValue('Juan Perez') as HTMLInputElement;
    const emailInput = screen.getByDisplayValue('juan@example.com') as HTMLInputElement;

    expect(nameInput.value).toBe('Juan Perez');
    expect(emailInput.value).toBe('juan@example.com');
    expect(emailInput.readOnly).toBe(true);
  });

  test('allows editing email when not authenticated', async () => {
    render(
      <PublicBookingFlow
        services={services}
        rules={rules}
        exceptions={exceptions}
        initialName=""
        initialEmail=""
        isAuthenticated={false}
      />
    );

    await userEvent.click(screen.getByText('Siguiente →'));
    await userEvent.click(screen.getByText('PickDate'));
    await userEvent.click(screen.getByText('PickTime'));
    await userEvent.click(screen.getByText('Siguiente →'));

    const emailInput = screen.getByPlaceholderText('juan@email.com') as HTMLInputElement;
    await userEvent.type(emailInput, 'nuevo@example.com');
    expect(emailInput.value).toBe('nuevo@example.com');
  });
});
