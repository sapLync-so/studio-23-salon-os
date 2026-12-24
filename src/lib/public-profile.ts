import type { SalonPublicProfile, SalonRecord, ScheduleSettings } from "@/lib/studio23-types";

export const DEFAULT_PUBLIC_PROFILE: SalonPublicProfile = {
  tagline:
    "A private suite experience. Share your service, date, and hair goals — each visit is built around you.",
  headline: "Hair care, styled with care.",
  about:
    "A calm, by-appointment studio where every visit is intentional — built around your hair history, your goals, and the time it takes to get there properly.",
  stylistName: "Your stylist",
  stylistTitle: "Stylist",
  locationNote: "",
  marqueeTerms: ["Blowout", "Color", "Trim", "Consultation", "Silk press", "Protective style"],
};

export function mergePublicProfile(salon: SalonRecord): Required<
  Pick<
    SalonPublicProfile,
    "tagline" | "headline" | "about" | "stylistName" | "stylistTitle" | "locationNote"
  >
> &
  SalonPublicProfile {
  const profile = salon.publicProfile ?? {};
  return {
    ...DEFAULT_PUBLIC_PROFILE,
    ...profile,
    tagline: profile.tagline?.trim() || DEFAULT_PUBLIC_PROFILE.tagline!,
    headline: profile.headline?.trim() || DEFAULT_PUBLIC_PROFILE.headline!,
    about: profile.about?.trim() || DEFAULT_PUBLIC_PROFILE.about!,
    stylistName: profile.stylistName?.trim() || salon.name,
    stylistTitle: profile.stylistTitle?.trim() || DEFAULT_PUBLIC_PROFILE.stylistTitle!,
    locationNote: profile.locationNote?.trim() ?? "",
    marqueeTerms:
      profile.marqueeTerms && profile.marqueeTerms.length > 0
        ? profile.marqueeTerms
        : DEFAULT_PUBLIC_PROFILE.marqueeTerms,
  };
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function dayNameForDate(dateIso: string): string {
  return DAY_NAMES[new Date(`${dateIso}T12:00:00`).getDay()];
}

function isDayClosed(settings: ScheduleSettings, dateIso: string): boolean {
  const day = dayNameForDate(dateIso);
  if (settings.closedDays.includes(day)) return true;
  const entry = settings.businessHours.find((b) => b.day === day);
  return Boolean(entry?.closed);
}

function formatHourLabel(time: string): string {
  const [h, m] = time.split(":").map((v) => Number(v));
  const d = new Date();
  d.setHours(h, m ?? 0, 0, 0);
  return d.toLocaleTimeString([], { hour: "numeric", minute: m ? "2-digit" : undefined });
}

export function openTodayLabel(settings: ScheduleSettings, now = new Date()): string {
  const dateIso = now.toISOString().slice(0, 10);
  if (isDayClosed(settings, dateIso)) return "Closed today";
  const day = dayNameForDate(dateIso);
  const entry = settings.businessHours.find((b) => b.day === day);
  if (!entry) return "By appointment";
  return `Open today · ${formatHourLabel(entry.start)} – ${formatHourLabel(entry.end)}`;
}

export function mapsDirectionsUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}