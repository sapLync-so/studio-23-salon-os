import type {
  AppointmentRecord,
  CalendarSlot,
  SalonRecord,
  ScheduleSettings,
  ServiceRecord,
} from "@/lib/studio23-types";

export interface BlockedTimeRow {
  dayOfWeek: string | null;
  blockDate: string | null;
  startTime: string;
  endTime: string;
  reason: string;
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function parseTimeOnDate(dateIso: string, time: string): Date {
  const [h, m] = time.split(":").map((v) => Number(v));
  const d = new Date(`${dateIso}T00:00:00`);
  d.setHours(h, m ?? 0, 0, 0);
  return d;
}

function overlaps(startA: Date, endA: Date, startB: Date, endB: Date): boolean {
  return startA < endB && endA > startB;
}

function dayNameForDate(dateIso: string): string {
  return DAY_NAMES[new Date(`${dateIso}T12:00:00`).getDay()];
}

function isDayClosed(settings: ScheduleSettings, dateIso: string): boolean {
  const day = dayNameForDate(dateIso);
  if (settings.closedDays.includes(day)) return true;
  const entry = settings.businessHours.find((b) => b.day === day);
  return Boolean(entry?.closed);
}

function businessWindow(settings: ScheduleSettings, dateIso: string): { start: Date; end: Date } | null {
  const day = dayNameForDate(dateIso);
  const entry = settings.businessHours.find((b) => b.day === day);
  if (!entry || entry.closed) return null;
  return {
    start: parseTimeOnDate(dateIso, entry.start),
    end: parseTimeOnDate(dateIso, entry.end),
  };
}

function blockedForSlot(
  settings: ScheduleSettings,
  blocked: BlockedTimeRow[],
  dateIso: string,
  slotStart: Date,
  slotEnd: Date,
): string | null {
  const day = dayNameForDate(dateIso);
  for (const brk of settings.breakBlocks) {
    if (brk.day === day) {
      const bStart = parseTimeOnDate(dateIso, brk.start);
      const bEnd = parseTimeOnDate(dateIso, brk.end);
      if (overlaps(slotStart, slotEnd, bStart, bEnd)) return "Break block";
    }
  }
  for (const block of blocked) {
    if (block.blockDate && block.blockDate !== dateIso) continue;
    if (!block.blockDate && block.dayOfWeek && block.dayOfWeek !== day) continue;
    const bStart = parseTimeOnDate(dateIso, block.startTime);
    const bEnd = parseTimeOnDate(dateIso, block.endTime);
    if (overlaps(slotStart, slotEnd, bStart, bEnd)) return block.reason || "Blocked";
  }
  return null;
}

function appointmentBlocks(
  appointments: AppointmentRecord[],
  slotStart: Date,
  slotEnd: Date,
): boolean {
  return appointments.some((appt) => {
    if (appt.status === "cancelled") return false;
    const startIso = appt.confirmedStartTime ?? appt.requestedDateTime;
    const endIso = appt.confirmedEndTime ?? startIso;
    const start = new Date(startIso);
    const end = new Date(endIso);
    if (Number.isNaN(start.getTime())) return false;
    const endTime = Number.isNaN(end.getTime()) ? new Date(start.getTime() + 60 * 60_000) : end;
    return overlaps(slotStart, slotEnd, start, endTime);
  });
}

export function computeAvailability(params: {
  salon: SalonRecord;
  services: ServiceRecord[];
  appointments: AppointmentRecord[];
  blockedTimes: BlockedTimeRow[];
  fromDate?: Date;
  days?: number;
}): CalendarSlot[] {
  const settings = params.salon.scheduleSettings;
  const slots: CalendarSlot[] = [];
  const from = params.fromDate ?? new Date();
  const days = params.days ?? Math.min(settings.maximumBookingWindowDays, 14);
  const slotMinutes = settings.slotDurationMinutes;
  const minNoticeMs = settings.minimumNoticeHours * 60 * 60_000;
  const defaultDuration =
    params.services.filter((s) => s.active && s.onlineBookingEnabled)[0]?.durationMinutes ?? 60;

  for (let d = 0; d < days; d++) {
    const day = new Date(from);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() + d);
    const dateIso = day.toISOString().slice(0, 10);
    if (isDayClosed(settings, dateIso)) continue;
    const window = businessWindow(settings, dateIso);
    if (!window) continue;

    let cursor = new Date(window.start);
    while (cursor.getTime() + defaultDuration * 60_000 <= window.end.getTime()) {
      const slotStart = new Date(cursor);
      const slotEnd = new Date(cursor.getTime() + defaultDuration * 60_000);
      const tooSoon = slotStart.getTime() < Date.now() + minNoticeMs;
      const sameDayBlocked = !settings.sameDayBookingAllowed && dateIso === new Date().toISOString().slice(0, 10);
      let available = !tooSoon && !sameDayBlocked;
      let reason: string | undefined;

      if (tooSoon) {
        available = false;
        reason = "Too soon";
      } else if (sameDayBlocked) {
        available = false;
        reason = "Same-day booking disabled";
      } else {
        const blockReason = blockedForSlot(settings, params.blockedTimes, dateIso, slotStart, slotEnd);
        if (blockReason) {
          available = false;
          reason = blockReason;
        } else if (appointmentBlocks(params.appointments, slotStart, slotEnd)) {
          available = false;
          reason = "Booked";
        }
      }

      slots.push({
        start: slotStart.toISOString(),
        end: slotEnd.toISOString(),
        available,
        reason,
      });

      cursor = new Date(cursor.getTime() + slotMinutes * 60_000);
    }
  }

  return slots;
}

export function slotFitsAvailability(
  salon: SalonRecord,
  service: ServiceRecord,
  appointments: AppointmentRecord[],
  blocked: BlockedTimeRow[],
  preferredDate: string,
  preferredTime: string,
): { ok: boolean; error?: string } {
  const start = parseTimeOnDate(preferredDate, preferredTime);
  const end = new Date(start.getTime() + (service.durationMinutes + service.bufferMinutes) * 60_000);
  if (isDayClosed(salon.scheduleSettings, preferredDate)) {
    return { ok: false, error: "Selected day is closed" };
  }
  const window = businessWindow(salon.scheduleSettings, preferredDate);
  if (!window || start < window.start || end > window.end) {
    return { ok: false, error: "Selected time is outside business hours" };
  }
  const blockReason = blockedForSlot(salon.scheduleSettings, blocked, preferredDate, start, end);
  if (blockReason) return { ok: false, error: blockReason };
  if (appointmentBlocks(appointments, start, end)) {
    return { ok: false, error: "That time is no longer available" };
  }
  return { ok: true };
}