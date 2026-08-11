import { PATCH } from '@/app/api/my-bookings/[id]/route';

const mockBooking = {
  id: 'b1',
  guest_email: 'me@example.com',
  user_id: null,
  status: 'confirmed',
};

jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(() => ({ auth: { getUser: jest.fn().mockResolvedValue({ data: { user: { id: 'u1', email: 'me@example.com' } } }) } })),
}));

const updateMock = jest.fn().mockResolvedValue({ data: { id: 'b1', status: 'cancelled' }, error: null });
const selectMock = jest.fn().mockResolvedValue({ data: mockBooking, error: null });

jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: jest.fn(() => ({
    from: (table: string) => ({
      select: () => ({ eq: () => ({ single: () => selectMock() }) }),
      update: () => ({ eq: () => ({ select: () => ({ single: () => updateMock() }) }) }),
    }),
  })),
}));

describe('PATCH /api/my-bookings/[id]', () => {
  test('allows owner to cancel booking by guest email', async () => {
    const res: any = await PATCH(new Request('http://localhost'), { params: Promise.resolve({ id: 'b1' }) } as any);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.status).toBe('cancelled');
  });
});
