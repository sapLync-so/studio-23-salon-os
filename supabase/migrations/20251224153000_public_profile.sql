-- Public booking page copy and branding (white-label ready)
ALTER TABLE salons
  ADD COLUMN IF NOT EXISTS public_profile JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Align Studio 23 Luxe seed with live business hours (Wed–Fri 9:00 AM–2:00 PM)
UPDATE salons
SET
  name = 'Studio 23 Luxe',
  address = '3 Old Trenton Road, Suite 4, Cranbury, NJ 08512',
  schedule_settings = '{"bookingMode":"request","schedulingLogic":"business-hours-minus-busy","businessHours":[{"day":"Monday","start":"09:00","end":"14:00","closed":true},{"day":"Tuesday","start":"09:00","end":"14:00","closed":true},{"day":"Wednesday","start":"09:00","end":"14:00"},{"day":"Thursday","start":"09:00","end":"14:00"},{"day":"Friday","start":"09:00","end":"14:00"},{"day":"Saturday","start":"09:00","end":"14:00","closed":true},{"day":"Sunday","start":"09:00","end":"14:00","closed":true}],"closedDays":["Monday","Tuesday","Saturday","Sunday"],"breakBlocks":[],"sameDayBookingAllowed":false,"minimumNoticeHours":24,"maximumBookingWindowDays":45,"slotDurationMinutes":30,"bufferMinutes":15,"timezone":"America/New_York","directBookingEnabled":false,"manualAvailabilityCalendarId":null}'::jsonb,
  public_profile = '{"tagline":"A private suite experience in Cranbury. Share your service, preferred date, and hair goals — each visit is built around you.","headline":"Hair care, styled with care.","about":"At Studio 23 Luxe, nestled in Hamilton Market Place next to Kohl''s within the My Salon Suite building, you''ll find a calm, private studio focused on healthy hair and polished results. From silk presses and color to loc care and men''s cuts, appointments are intentional, unrushed, and tailored to your lifestyle.","stylistName":"D''Andra","stylistTitle":"Master stylist","locationNote":"Suite 4 · My Salon Suite · Hamilton Market Place","marqueeTerms":["Blowout","Color","Locs","Men''s cut","Silk press","Trim","Consultation"]}'::jsonb,
  updated_at = NOW()
WHERE id = 'salon_studio23';