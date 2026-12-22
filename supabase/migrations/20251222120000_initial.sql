-- Studio 23 Salon OS — idempotent schema for Supabase Postgres
-- Run via Supabase SQL editor or: supabase db push

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Salons (multi-tenant ready)
CREATE TABLE IF NOT EXISTS salons (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  instagram_url TEXT NOT NULL DEFAULT '',
  website_url TEXT NOT NULL DEFAULT '',
  booking_page_slug TEXT NOT NULL,
  brand_colors JSONB NOT NULL DEFAULT '{}'::jsonb,
  schedule_settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  booking_mode TEXT NOT NULL DEFAULT 'request' CHECK (booking_mode IN ('request', 'direct')),
  google_calendar_id TEXT,
  google_account_connected BOOLEAN NOT NULL DEFAULT FALSE,
  gmail_connected BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS salon_stylists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id TEXT NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  auth_user_id UUID UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'admin', 'assistant')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (salon_id, email)
);

CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  salon_id TEXT NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  email_normalized TEXT NOT NULL,
  phone TEXT NOT NULL,
  phone_normalized TEXT NOT NULL,
  new_or_returning TEXT NOT NULL DEFAULT 'New',
  notes TEXT NOT NULL DEFAULT '',
  consent_to_messages BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_services JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_appointment_at TIMESTAMPTZ,
  rebooking_status TEXT NOT NULL DEFAULT 'New lead',
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS clients_salon_email_unique
  ON clients (salon_id, email_normalized)
  WHERE archived_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS clients_salon_phone_unique
  ON clients (salon_id, phone_normalized)
  WHERE archived_at IS NULL AND phone_normalized <> '';

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  salon_id TEXT NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  description TEXT NOT NULL DEFAULT '',
  price_cents INTEGER NOT NULL DEFAULT 0,
  deposit_amount_cents INTEGER NOT NULL DEFAULT 0,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  buffer_minutes INTEGER NOT NULL DEFAULT 0,
  prep_instructions TEXT NOT NULL DEFAULT '',
  consultation_required BOOLEAN NOT NULL DEFAULT FALSE,
  online_booking_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  salon_id TEXT NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES clients(id),
  service_id TEXT NOT NULL REFERENCES services(id),
  stylist_id TEXT,
  requested_date_time TIMESTAMPTZ NOT NULL,
  confirmed_start_time TIMESTAMPTZ,
  confirmed_end_time TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'no-show')),
  google_calendar_event_id TEXT,
  notes TEXT NOT NULL DEFAULT '',
  internal_notes TEXT NOT NULL DEFAULT '',
  reminder_status TEXT NOT NULL DEFAULT 'queued',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS appointments_salon_start_idx ON appointments (salon_id, confirmed_start_time);
CREATE INDEX IF NOT EXISTS appointments_salon_requested_idx ON appointments (salon_id, requested_date_time);

CREATE TABLE IF NOT EXISTS booking_requests (
  id TEXT PRIMARY KEY,
  salon_id TEXT NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES clients(id),
  service_id TEXT NOT NULL REFERENCES services(id),
  preferred_date DATE NOT NULL,
  preferred_time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'approved', 'declined', 'needs-info')),
  notes TEXT NOT NULL DEFAULT '',
  service_notes TEXT NOT NULL DEFAULT '',
  allergies TEXT NOT NULL DEFAULT '',
  consent_to_reminders BOOLEAN NOT NULL DEFAULT FALSE,
  policy_acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS policies (
  id TEXT PRIMARY KEY,
  salon_id TEXT NOT NULL UNIQUE REFERENCES salons(id) ON DELETE CASCADE,
  cancellation_policy TEXT NOT NULL DEFAULT '',
  reschedule_policy TEXT NOT NULL DEFAULT '',
  no_show_policy TEXT NOT NULL DEFAULT '',
  late_arrival_policy TEXT NOT NULL DEFAULT '',
  deposit_policy TEXT NOT NULL DEFAULT '',
  guest_policy TEXT NOT NULL DEFAULT '',
  prep_policy TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS message_templates (
  id TEXT PRIMARY KEY,
  salon_id TEXT NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'general',
  subject TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blocked_times (
  id TEXT PRIMARY KEY,
  salon_id TEXT NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  day_of_week TEXT,
  block_date DATE,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS salon_payment_settings (
  salon_id TEXT PRIMARY KEY REFERENCES salons(id) ON DELETE CASCADE,
  manual_payment_url TEXT NOT NULL DEFAULT '',
  manual_payment_label TEXT NOT NULL DEFAULT 'Venmo / Zelle / Cash App',
  manual_payment_instructions TEXT NOT NULL DEFAULT '',
  stripe_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  square_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  paypal_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  salon_id TEXT NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  booking_id TEXT,
  appointment_id TEXT REFERENCES appointments(id) ON DELETE SET NULL,
  client_id TEXT NOT NULL REFERENCES clients(id),
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  payment_type TEXT NOT NULL CHECK (payment_type IN ('deposit', 'balance', 'cancellation_fee', 'refund')),
  provider TEXT NOT NULL CHECK (provider IN ('stripe', 'square', 'paypal', 'manual_link')),
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'pending', 'paid', 'failed', 'refunded')),
  checkout_url TEXT,
  external_id TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rate_limit_buckets (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS
ALTER TABLE salons ENABLE ROW LEVEL SECURITY;
ALTER TABLE salon_stylists ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocked_times ENABLE ROW LEVEL SECURITY;
ALTER TABLE salon_payment_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Public read: active salon by slug (via service role on API; anon policies for direct client if needed)
DROP POLICY IF EXISTS salons_public_read ON salons;
CREATE POLICY salons_public_read ON salons FOR SELECT USING (true);

DROP POLICY IF EXISTS services_public_read ON services;
CREATE POLICY services_public_read ON services FOR SELECT USING (active = true);

DROP POLICY IF EXISTS policies_public_read ON policies;
CREATE POLICY policies_public_read ON policies FOR SELECT USING (true);

-- Stylists manage their salon data when authenticated
DROP POLICY IF EXISTS stylists_self_read ON salon_stylists;
CREATE POLICY stylists_self_read ON salon_stylists
  FOR SELECT USING (auth.uid() = auth_user_id);

DROP POLICY IF EXISTS clients_stylist_all ON clients;
CREATE POLICY clients_stylist_all ON clients FOR ALL USING (
  EXISTS (
    SELECT 1 FROM salon_stylists ss
    WHERE ss.salon_id = clients.salon_id AND ss.auth_user_id = auth.uid() AND ss.active
  )
);

DROP POLICY IF EXISTS services_stylist_all ON services;
CREATE POLICY services_stylist_all ON services FOR ALL USING (
  EXISTS (
    SELECT 1 FROM salon_stylists ss
    WHERE ss.salon_id = services.salon_id AND ss.auth_user_id = auth.uid() AND ss.active
  )
);

DROP POLICY IF EXISTS appointments_stylist_all ON appointments;
CREATE POLICY appointments_stylist_all ON appointments FOR ALL USING (
  EXISTS (
    SELECT 1 FROM salon_stylists ss
    WHERE ss.salon_id = appointments.salon_id AND ss.auth_user_id = auth.uid() AND ss.active
  )
);

DROP POLICY IF EXISTS booking_requests_stylist_all ON booking_requests;
CREATE POLICY booking_requests_stylist_all ON booking_requests FOR ALL USING (
  EXISTS (
    SELECT 1 FROM salon_stylists ss
    WHERE ss.salon_id = booking_requests.salon_id AND ss.auth_user_id = auth.uid() AND ss.active
  )
);

DROP POLICY IF EXISTS policies_stylist_all ON policies;
CREATE POLICY policies_stylist_all ON policies FOR ALL USING (
  EXISTS (
    SELECT 1 FROM salon_stylists ss
    WHERE ss.salon_id = policies.salon_id AND ss.auth_user_id = auth.uid() AND ss.active
  )
);

DROP POLICY IF EXISTS message_templates_stylist_all ON message_templates;
CREATE POLICY message_templates_stylist_all ON message_templates FOR ALL USING (
  EXISTS (
    SELECT 1 FROM salon_stylists ss
    WHERE ss.salon_id = message_templates.salon_id AND ss.auth_user_id = auth.uid() AND ss.active
  )
);

DROP POLICY IF EXISTS blocked_times_stylist_all ON blocked_times;
CREATE POLICY blocked_times_stylist_all ON blocked_times FOR ALL USING (
  EXISTS (
    SELECT 1 FROM salon_stylists ss
    WHERE ss.salon_id = blocked_times.salon_id AND ss.auth_user_id = auth.uid() AND ss.active
  )
);

DROP POLICY IF EXISTS payment_settings_stylist_all ON salon_payment_settings;
CREATE POLICY payment_settings_stylist_all ON salon_payment_settings FOR ALL USING (
  EXISTS (
    SELECT 1 FROM salon_stylists ss
    WHERE ss.salon_id = salon_payment_settings.salon_id AND ss.auth_user_id = auth.uid() AND ss.active
  )
);

DROP POLICY IF EXISTS payments_stylist_all ON payments;
CREATE POLICY payments_stylist_all ON payments FOR ALL USING (
  EXISTS (
    SELECT 1 FROM salon_stylists ss
    WHERE ss.salon_id = payments.salon_id AND ss.auth_user_id = auth.uid() AND ss.active
  )
);

-- Seed default Studio 23 salon (idempotent)
INSERT INTO salons (
  id, slug, name, email, phone, address, logo_url, instagram_url, website_url,
  booking_page_slug, brand_colors, schedule_settings, booking_mode
) VALUES (
  'salon_studio23',
  'studio-23',
  'Studio 23',
  'hello@studio23salon.com',
  '',
  '3 Old Trenton Rd, Cranbury, NJ 08512',
  '/images/pegasus.png',
  'https://instagram.com/',
  '',
  'studio-23',
  '{"background":"#f4efe8","surface":"#fffaf3","foreground":"#2e241d","muted":"#665647","accent":"#7f6a45","accentSoft":"#d8c7a5","border":"rgba(46,36,29,0.12)"}'::jsonb,
  '{"bookingMode":"request","schedulingLogic":"business-hours-minus-busy","businessHours":[{"day":"Monday","start":"09:00","end":"17:00"},{"day":"Tuesday","start":"09:00","end":"17:00"},{"day":"Wednesday","start":"10:00","end":"18:00"},{"day":"Thursday","start":"10:00","end":"19:00"},{"day":"Friday","start":"09:00","end":"17:00"},{"day":"Saturday","start":"09:00","end":"15:00"},{"day":"Sunday","start":"09:00","end":"15:00","closed":true}],"closedDays":["Sunday"],"breakBlocks":[{"day":"Wednesday","start":"13:00","end":"14:00"}],"sameDayBookingAllowed":false,"minimumNoticeHours":24,"maximumBookingWindowDays":45,"slotDurationMinutes":30,"bufferMinutes":15,"timezone":"America/New_York","directBookingEnabled":false,"manualAvailabilityCalendarId":null}'::jsonb,
  'request'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO policies (id, salon_id, cancellation_policy, reschedule_policy, no_show_policy, late_arrival_policy, deposit_policy, guest_policy, prep_policy)
VALUES (
  'policy_studio23',
  'salon_studio23',
  'Cancellations with less than 24 hours notice may incur a fee.',
  'Please reschedule at least 24 hours in advance when possible.',
  'No-shows may be charged a cancellation fee per studio policy.',
  'Arriving more than 15 minutes late may require rescheduling.',
  'A deposit may be required to secure your appointment.',
  'Please arrive alone unless your service requires a guest.',
  'Come with clean, dry hair unless your service notes otherwise.'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO salon_payment_settings (salon_id) VALUES ('salon_studio23') ON CONFLICT (salon_id) DO NOTHING;