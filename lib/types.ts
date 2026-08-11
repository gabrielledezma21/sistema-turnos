export type Service = {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price: number | null;
  active: boolean;
};

export type BookingStatus = "pending" | "confirmed" | "cancelled";

export type Booking = {
  id: string;
  user_id: string | null;
  guest_name: string | null;
  guest_email: string | null;
  guest_phone: string | null;
  service_id: string;
  booking_date: string; // YYYY-MM-DD
  start_time: string;   // HH:MM:SS
  end_time: string;
  status: BookingStatus;
  notes: string | null;
  created_at: string;
  services?: Service;
  profiles?: Profile | null;
};

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: "user" | "admin";
};

export type AvailabilityRule = {
  id: string;
  day_of_week: number;
  is_active: boolean;
  start_time: string;
  end_time: string;
  slot_minutes: number;
};

export type AvailabilityException = {
  id: string;
  exception_date: string;
  is_closed: boolean;
  start_time: string | null;
  end_time: string | null;
  note: string | null;
};
