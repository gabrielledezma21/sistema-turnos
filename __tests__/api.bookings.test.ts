jest.mock('@/lib/email', () => ({ sendBookingNotice: jest.fn().mockResolvedValue(undefined) }));
import { POST } from '@/app/api/bookings/route';

jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: jest.fn(() => mockDb),
}));

jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(() => ({ auth: { getUser: jest.fn().mockResolvedValue({ data: { user: null } }) } })),
}));

// Minimal fake DB chain builder
const mockDb = {
  from: (table: string) => {
    const chain: any = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      gte: jest.fn().mockReturnThis(),
      lte: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
      single: jest.fn().mockResolvedValue({ data: null, error: null }),
      insert: jest.fn().mockReturnThis(),
      then: undefined,
    };

    // Provide specific responses depending on table
    if (table === 'services') {
      chain.single = jest.fn().mockResolvedValue({ data: { id: 's1', name: 'Mock', duration_minutes: 30, active: true }, error: null });
    }
    if (table === 'business_settings') {
      chain.single = jest.fn().mockResolvedValue({ data: { timezone: 'UTC', min_notice_hours: 0, max_advance_days: 365 }, error: null });
    }
    if (table === 'availability_rules') {
      chain.single = jest.fn().mockResolvedValue({ data: { is_active: true, slot_minutes: 30, start_time: '09:00', end_time: '18:00' }, error: null });
    }
    if (table === 'availability_exceptions') {
      chain.maybeSingle = jest.fn().mockResolvedValue({ data: null, error: null });
    }
    if (table === 'bookings') {
      chain.select = jest.fn().mockReturnThis();
      chain.insert = jest.fn().mockReturnValue({ select: () => ({ single: () => Promise.resolve({ data: { id: 'new-id', manage_token: 'm-token' }, error: null }) }) });
      chain.single = jest.fn().mockResolvedValue({ data: { id: 'new-id', manage_token: 'm-token' }, error: null });
    }

    return chain;
  },
};

describe('POST /api/bookings', () => {
  test('creates booking and returns 201', async () => {
    const date = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0,10);
    const body = JSON.stringify({ name: 'Test', email: 't@example.com', phone: '', notes: '', date, time: '10:00', serviceId: 's1' });
    const req = new Request('http://localhost', { method: 'POST', body, headers: { 'Content-Type': 'application/json' } });
    const res: any = await POST(req as any);
    // NextResponse.json returns an object with status accessible via res.status
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.id).toBeDefined();
    expect(json.token).toBeDefined();
  });
});
