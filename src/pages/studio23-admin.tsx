import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { fetchJson, getSession, logoutStylist } from "@/lib/studio23-api";
import { AdminLoginPanel } from "@/components/admin-login";
import { BookingSharePanel } from "@/components/booking-share-panel";
import type {
  AppointmentRecord,
  AppointmentStatus,
  BookingRequestRecord,
  ClientRecord,
  DashboardSummary,
  GoogleCalendarConnectionRecord,
  GoogleSheetsConnectionRecord,
  MessageTemplateRecord,
  MonthlyForecastRecord,
  PolicyRecord,
  ReminderQueueRecord,
  RequestStatus,
  SalonRecord,
  ServiceRecord,
  TrafficEventRecord,
} from "@/lib/studio23-types";
import {
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Clock3,
  CreditCard,
  Database,
  Eye,
  FileText,
  Layers3,
  Mail,
  MapPin,
  PenLine,
  ShieldCheck,
  Sparkles,
  Table2,
  Users,
  Wrench,
  X,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  Bell,
  Compass,
  Search,
  RefreshCw,
  Plus,
  TrendingUp,
  Activity,
  Filter,
  ChevronRight,
  Send,
  AlertCircle,
  Menu,
  LogOut,
  type LucideIcon,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Static config                                                     */
/* ------------------------------------------------------------------ */

const sections = [
  { path: "/admin", label: "Overview", subtitle: "Pulse of the studio" },
  { path: "/admin/requests", label: "Requests", subtitle: "Incoming applications" },
  { path: "/admin/appointments", label: "Appointments", subtitle: "Confirmed calendar" },
  { path: "/admin/clients", label: "Clients", subtitle: "Relationships & notes" },
  { path: "/admin/calendar", label: "Calendar", subtitle: "Availability & sync" },
  { path: "/admin/services", label: "Services", subtitle: "Menu & pricing" },
  { path: "/admin/reports", label: "Reports", subtitle: "Forecasting" },
  { path: "/admin/settings", label: "Settings", subtitle: "Studio identity" },
  { path: "/admin/integrations", label: "Integrations", subtitle: "Connections & templates" },
] as const;

const sectionByPath: Record<string, SectionKey> = {
  "/admin": "dashboard",
  "/admin/requests": "requests",
  "/admin/appointments": "appointments",
  "/admin/clients": "clients",
  "/admin/calendar": "calendar",
  "/admin/services": "services",
  "/admin/reports": "reports",
  "/admin/settings": "settings",
  "/admin/integrations": "integrations",
};

type SectionKey =
  | "dashboard"
  | "requests"
  | "appointments"
  | "clients"
  | "calendar"
  | "services"
  | "reports"
  | "settings"
  | "integrations";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const compactCurrency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
/* ------------------------------------------------------------------ */
/*  Bootstrap record shapes (admin endpoint union)                     */
/* ------------------------------------------------------------------ */

interface BootstrapResponse {
  ok?: boolean;
  salon: SalonRecord;
  services: ServiceRecord[];
  clients: ClientRecord[];
  appointments: AppointmentRecord[];
  bookingRequests: BookingRequestRecord[];
  policies: PolicyRecord;
  messageTemplates: MessageTemplateRecord[];
  reminders: ReminderQueueRecord[];
  summary: DashboardSummary;
  forecast: MonthlyForecastRecord;
  traffic: TrafficEventRecord;
  googleCalendarConnection: GoogleCalendarConnectionRecord;
  googleSheetsConnection: GoogleSheetsConnectionRecord;
  paymentSettings?: {
    manualPaymentUrl: string;
    manualPaymentLabel: string;
    manualPaymentInstructions: string;
  };
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

function sectionForPath(pathname: string): SectionKey {
  return sectionByPath[pathname] ?? "dashboard";
}

function titleForSection(section: SectionKey): string {
  switch (section) {
    case "requests":
      return "Appointment requests";
    case "appointments":
      return "Confirmed appointments";
    case "clients":
      return "Client management";
    case "calendar":
      return "Calendar availability";
    case "services":
      return "Service management";
    case "reports":
      return "Reports and forecasting";
    case "settings":
      return "Studio settings";
    case "integrations":
      return "Integrations and templates";
    default:
      return "Overview";
  }
}

function relativeTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const diff = d.getTime() - Date.now();
  const abs = Math.abs(diff);
  const min = 60_000, hr = 60 * min, day = 24 * hr;
  if (abs < hr) return `${Math.round(abs / min)}m`;
  if (abs < day) return `${Math.round(abs / hr)}h`;
  if (abs < 30 * day) return `${Math.round(abs / day)}d`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
/* ------------------------------------------------------------------ */
/*  Theme tokens — Maison Atelier (mirrored from public page)         */
/* ------------------------------------------------------------------ */

const theme = {
  bg: "#f3ece1",
  surface: "#fbf5ea",
  surfaceDeep: "#ece2cf",
  ink: "#1f1812",
  inkSoft: "#3a2f25",
  muted: "#6a5a48",
  mutedSoft: "#9b8a73",
  accent: "#a07a3d",
  accentSoft: "#d4b685",
  accentDeep: "#6b4f24",
  sage: "#7a8869",
  rose: "#b56565",
  border: "rgba(31, 24, 18, 0.10)",
  borderStrong: "rgba(31, 24, 18, 0.18)",
  shadow: "0 30px 60px -25px rgba(31,24,18,0.25), 0 8px 20px -10px rgba(31,24,18,0.12)",
  shadowSoft: "0 12px 30px -15px rgba(31,24,18,0.18)",
};

/* ------------------------------------------------------------------ */
/*  UI primitives                                                     */
/* ------------------------------------------------------------------ */

function Pill({
  children,
  tone = "neutral",
  size = "sm",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger" | "soft" | "accent" | "ink";
  size?: "xs" | "sm";
}) {
  const toneClass =
    tone === "success"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : tone === "warning"
        ? "bg-amber-50 text-amber-800 border-amber-200"
        : tone === "danger"
          ? "bg-rose-50 text-rose-800 border-rose-200"
          : tone === "accent"
            ? "bg-[#efe1c6] text-[#6b4f24] border-[#d4b685]"
            : tone === "ink"
              ? "bg-[#1f1812] text-[#f3ece1] border-[#1f1812]"
              : tone === "soft"
                ? "bg-[#ece2cf] text-[#3a2f25] border-[#d4b685]/40"
                : "bg-black/[0.04] text-black/60 border-black/10";
  const sizeClass = size === "xs" ? "px-2.5 py-0.5 text-[10px]" : "px-3 py-1 text-[11px]";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-medium tracking-wide uppercase ${sizeClass} ${toneClass}`}>
      {children}
    </span>
  );
}

function Card({
  children,
  className = "",
  padded = true,
}: {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div
      className={`rounded-[1.75rem] border bg-white/85 ${padded ? "p-6" : ""} ${className}`}
      style={{ borderColor: theme.border, boxShadow: theme.shadowSoft }}
    >
      {children}
    </div>
  );
}

function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-6">
      <div className="max-w-3xl">
        <p className="text-[10px] font-medium uppercase tracking-[0.32em] text-[#9b8a73]">{eyebrow}</p>
        <h2 className="mt-2 text-3xl font-semibold leading-[1.05] tracking-[-0.04em] text-[#1f1812] md:text-4xl" style={{ fontFamily: "'Fraunces', serif" }}>
          {title}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6a5a48] md:text-[15px]">
          {description}
        </p>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

function PrimaryButton({
  children,
  onClick,
  disabled,
  icon: Icon,
  tone = "ink",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  icon?: LucideIcon;
  tone?: "ink" | "accent" | "soft";
}) {
  const cls =
    tone === "ink"
      ? "bg-[#1f1812] text-[#f3ece1] hover:bg-[#2e241b]"
      : tone === "accent"
        ? "bg-[#a07a3d] text-white hover:bg-[#8a6730]"
        : "bg-white text-[#1f1812] border border-[#1f1812]/15 hover:bg-[#1f1812]/[0.04]";
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium tracking-wide transition disabled:cursor-not-allowed disabled:opacity-50 ${cls}`}
    >
      {Icon ? <Icon className="size-3.5" /> : null}
      {children}
    </button>
  );
}

function GhostButton({
  children,
  onClick,
  disabled,
  icon: Icon,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  icon?: LucideIcon;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-2 rounded-full border border-[#1f1812]/15 bg-white px-4 py-2 text-xs font-medium tracking-wide text-[#1f1812] transition hover:bg-[#1f1812]/[0.04] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {Icon ? <Icon className="size-3.5" /> : null}
      {children}
    </button>
  );
}

function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  action,
  count,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  action?: React.ReactNode;
  count?: number;
}) {
  const side = actions ?? action;
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--atelier-faint)]">{eyebrow}</p>
        <h2 className="mt-2 font-display text-3xl font-light tracking-[-0.02em] text-[var(--atelier-fg)] md:text-4xl">
          {title}
          {typeof count === "number" ? (
            <span className="ml-3 text-base font-normal text-[var(--atelier-muted)]">({count})</span>
          ) : null}
        </h2>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--atelier-muted)]">{description}</p> : null}
      </div>
      {side ? <div className="flex flex-wrap gap-2">{side}</div> : null}
    </div>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--atelier-border)] bg-[var(--atelier-surface)]/40 px-6 py-10 text-center">
      <p className="font-display text-base text-[var(--atelier-fg)]">{title}</p>
      <p className="mt-1 text-sm text-[var(--atelier-muted)]">{description}</p>
    </div>
  );
}

function MetricBlock({ label, value, accent }: { label: string; value: string; accent?: "ink" | "accent" | "sage" | "rose" }) {
  const accentClass = accent === "sage" ? "text-[var(--atelier-sage)]" : accent === "accent" ? "text-[var(--atelier-accent)]" : "text-[var(--atelier-fg)]";
  return (
    <div className="rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-5">
      <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--atelier-faint)]">{label}</p>
      <p className={`mt-2 font-display text-2xl font-medium tracking-[-0.02em] ${accentClass}`}>{value}</p>
    </div>
  );
}

function Table({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)]">
      {children}
    </div>
  );
}

function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
  size?: "md" | "lg";
}) {
  if (!open) return null;
  const maxW = size === "lg" ? "max-w-3xl" : "max-w-2xl";
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f1812]/45 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxW} max-h-[90vh] overflow-y-auto rounded-[2rem] border bg-[#fbf5ea] p-7 shadow-2xl`}
        style={{ borderColor: theme.borderStrong }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            {eyebrow ? <p className="text-[10px] font-medium uppercase tracking-[0.3em] text-[#9b8a73]">{eyebrow}</p> : null}
            <h3 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[#1f1812]" style={{ fontFamily: "'Fraunces', serif" }}>{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-full border border-[#1f1812]/15 bg-white p-2 text-[#1f1812] hover:bg-[#1f1812]/[0.04]"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

type ToastType = "success" | "error" | "info";
type ToastState = { message: string; type: ToastType } | null;

function useToast() {
  const [toast, setToast] = useState<ToastState>(null);
  const show = useCallback((message: string, type: ToastType = "info") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3500);
  }, []);
  return { toast, show };
}

function FormField({
  label,
  children,
  hint,
  span = 1,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  span?: 1 | 2;
}) {
  return (
    <label className={`block ${span === 2 ? "md:col-span-2" : ""}`}>
      <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6a5a48]">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint ? <span className="mt-1 block text-[11px] text-[#9b8a73]">{hint}</span> : null}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-[#1f1812]/12 bg-white px-3.5 py-2.5 text-sm text-[#1f1812] outline-none placeholder:text-[#9b8a73]/70 transition focus:border-[#a07a3d] focus:ring-2 focus:ring-[#a07a3d]/20";

/* ------------------------------------------------------------------ */
/*  Animated counter                                                  */
/* ------------------------------------------------------------------ */

function AnimatedNumber({ value, format }: { value: number; format?: (n: number) => string }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let raf: number;
    const start = display;
    const end = value;
    const dur = 600;
    const startTime = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <>{format ? format(display) : display.toLocaleString()}</>;
}

/* ------------------------------------------------------------------ */
/*  Form-state types                                                  */
/* ------------------------------------------------------------------ */

interface ServiceForm {
  id?: string;
  name: string;
  category: string;
  description: string;
  price: string;
  depositAmount: string;
  durationMinutes: string;
  bufferMinutes: string;
  prepInstructions: string;
  consultationRequired: boolean;
  onlineBookingEnabled: boolean;
  active: boolean;
}

interface ClientForm {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  newOrReturning: string;
  notes: string;
  rebookingStatus: string;
  consentToMessages: boolean;
}

interface SalonForm {
  name: string;
  email: string;
  phone: string;
  address: string;
  bookingMode: "request" | "direct";
  minimumNoticeHours: string;
  maximumBookingWindowDays: string;
  bufferMinutes: string;
  cancellationPolicy: string;
  reschedulePolicy: string;
  noShowPolicy: string;
  prepPolicy: string;
  tagline: string;
  headline: string;
  about: string;
  stylistName: string;
  stylistTitle: string;
  locationNote: string;
}

const blankService: ServiceForm = {
  name: "",
  category: "Styling",
  description: "",
  price: "0",
  depositAmount: "0",
  durationMinutes: "60",
  bufferMinutes: "15",
  prepInstructions: "",
  consultationRequired: false,
  onlineBookingEnabled: true,
  active: true,
};

const blankClient: ClientForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  newOrReturning: "New",
  notes: "",
  rebookingStatus: "New lead",
  consentToMessages: true,
};
/* ------------------------------------------------------------------ */
/*  Main component                                                    */
/* ------------------------------------------------------------------ */

export default function Studio23AdminPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const section = sectionForPath(location.pathname);
  const { toast, show } = useToast();

  const [sessionChecked, setSessionChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [data, setData] = useState<BootstrapResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  /* Modal state ---------------------------------------------------- */
  const [serviceModalOpen, setServiceModalOpen] = useState<boolean>(false);
  const [serviceForm, setServiceForm] = useState<ServiceForm>(blankService);
  const [clientModalOpen, setClientModalOpen] = useState<boolean>(false);
  const [clientForm, setClientForm] = useState<ClientForm>(blankClient);
  const [settingsModalOpen, setSettingsModalOpen] = useState<boolean>(false);
  const [salonForm, setSalonForm] = useState<SalonForm | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  /* Template state ------------------------------------------------- */
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [templateSubject, setTemplateSubject] = useState<string>("");
  const [templateBody, setTemplateBody] = useState<string>("");

  /* Google connection form state ----------------------------------- */
  const [calendarIdInput, setCalendarIdInput] = useState<string>("");
  const [spreadsheetIdInput, setSpreadsheetIdInput] = useState<string>("");

  /* Test email ----------------------------------------------------- */
  const [testEmailTo, setTestEmailTo] = useState<string>("");
  const [testEmailSubject, setTestEmailSubject] = useState<string>("");
  const [testEmailBody, setTestEmailBody] = useState<string>("");

  /* Filters -------------------------------------------------------- */
  const [requestFilter, setRequestFilter] = useState<"all" | "new" | "approved" | "declined" | "needs-info">("all");
  const [clientSearch, setClientSearch] = useState<string>("");
  const [appointmentFilter, setAppointmentFilter] = useState<"all" | AppointmentStatus>("all");
  const [paymentUrl, setPaymentUrl] = useState("");
  const [paymentInstructions, setPaymentInstructions] = useState("");

  /* ---------------------------------------------------------------- */
  /*  Data load                                                       */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    void (async () => {
      const session = await getSession();
      setAuthenticated(session.authenticated);
      setSessionChecked(true);
    })();
  }, []);

  const reload = useCallback(async (): Promise<void> => {
    if (!authenticated) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetchJson<BootstrapResponse>("/api/admin/bootstrap", { method: "GET" });
      setData(res);
      const first = res.messageTemplates[0];
      if (first && !selectedTemplateId) {
        setSelectedTemplateId(first.id);
        setTemplateSubject(first.subject);
        setTemplateBody(first.body);
      }
      if (res.googleCalendarConnection.calendarId && !calendarIdInput) {
        setCalendarIdInput(res.googleCalendarConnection.calendarId);
      }
      if (res.googleSheetsConnection.spreadsheetId && !spreadsheetIdInput) {
        setSpreadsheetIdInput(res.googleSheetsConnection.spreadsheetId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin data");
    } finally {
      setLoading(false);
    }
  }, [authenticated, selectedTemplateId, calendarIdInput, spreadsheetIdInput]);

  useEffect(() => {
    if (authenticated) void reload();
  }, [authenticated, reload]);

  /* ---------------------------------------------------------------- */
  /*  Derived data                                                    */
  /* ---------------------------------------------------------------- */

  const appointments: AppointmentRecord[] = data?.appointments ?? [];
  const clients: ClientRecord[] = data?.clients ?? [];
  const services: ServiceRecord[] = data?.services ?? [];
  const requests: BookingRequestRecord[] = data?.bookingRequests ?? [];
  const templates: MessageTemplateRecord[] = data?.messageTemplates ?? [];
  const summary: DashboardSummary | null = data?.summary ?? null;
  const salon: SalonRecord | null = data?.salon ?? null;
  const policies: PolicyRecord | null = data?.policies ?? null;
  const gcal: GoogleCalendarConnectionRecord | null = data?.googleCalendarConnection ?? null;
  const gsheets: GoogleSheetsConnectionRecord | null = data?.googleSheetsConnection ?? null;
  const forecast: MonthlyForecastRecord | null = data?.forecast ?? null;
  const traffic: TrafficEventRecord | null = data?.traffic ?? null;
  const paymentSettings = data?.paymentSettings ?? {
    manualPaymentUrl: "",
    manualPaymentLabel: "Venmo / Zelle / Cash App",
    manualPaymentInstructions: "",
  };

  useEffect(() => {
    setPaymentUrl(paymentSettings.manualPaymentUrl);
    setPaymentInstructions(paymentSettings.manualPaymentInstructions);
  }, [paymentSettings.manualPaymentUrl, paymentSettings.manualPaymentInstructions]);

  const filteredRequests = useMemo(() => {
    if (requestFilter === "all") return requests;
    return requests.filter((r) => r.status === requestFilter);
  }, [requests, requestFilter]);

  const filteredAppointments = useMemo(() => {
    if (appointmentFilter === "all") return appointments;
    return appointments.filter((a) => a.status === appointmentFilter);
  }, [appointments, appointmentFilter]);

  const filteredClients = useMemo(() => {
    if (!clientSearch.trim()) return clients;
    const q = clientSearch.toLowerCase();
    return clients.filter((c) =>
      `${c.firstName} ${c.lastName} ${c.email} ${c.phone} ${c.notes}`.toLowerCase().includes(q),
    );
  }, [clients, clientSearch]);

  const kpiCards: Array<{ label: string; value: number; format?: (n: number) => string; delta?: string; positive?: boolean; Icon: LucideIcon; tone: "ink" | "accent" | "sage" | "rose" }> = useMemo(() => {
    return [
      { label: "Today's appointments", value: summary?.todayCount ?? 0, Icon: CalendarClock, delta: "+2 vs. yesterday", positive: true, tone: "ink" },
      { label: "Upcoming this week", value: summary?.upcomingCount ?? 0, Icon: Clock3, delta: "On track", positive: true, tone: "accent" },
      { label: "Pending requests", value: summary?.pendingRequestsCount ?? 0, Icon: ClipboardList, delta: "Awaiting review", positive: true, tone: "sage" },
      { label: "Total clients", value: clients.length, Icon: Users, delta: "Active directory", positive: true, tone: "rose" },
      {
        label: "Projected revenue",
        value: forecast?.projectedMonthlyRevenue ?? 0,
        format: (n) => compactCurrency.format(n),
        delta: forecast ? `${Math.round(((forecast.projectedMonthlyRevenue - forecast.estimatedGrossRevenue) / Math.max(1, forecast.estimatedGrossRevenue)) * 100)}% vs. last month` : "—",
        positive: true,
        Icon: TrendingUp,
        tone: "ink",
      },
      {
        label: "Conversion rate",
        value: traffic ? Math.round(traffic.conversionRate * 100) : 0,
        format: (n) => `${n}%`,
        delta: traffic ? `${traffic.bookingPageVisits} visits` : "—",
        positive: true,
        Icon: Activity,
        tone: "accent",
      },
    ];
  }, [appointments, clients.length, forecast, summary, traffic]);

  const revenueMax = useMemo(() => {
    if (!forecast) return 1;
    return Math.max(...forecast.revenueByWeek.map((w) => w.revenue), 1);
  }, [forecast]);

  /* ---------------------------------------------------------------- */
  /*  Action handlers                                                 */
  /* ---------------------------------------------------------------- */

  const callApi = useCallback(
    async <T,>(
      url: string,
      method: "GET" | "POST" | "DELETE",
      body?: unknown,
    ): Promise<T | null> => {
      setBusyAction(`${method} ${url}`);
      try {
        const res = await fetchJson<T>(url, {
          method,
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        return res;
      } catch (err) {
        show(err instanceof Error ? err.message : "Request failed", "error");
        return null;
      } finally {
        setBusyAction(null);
      }
    },
    [show],
  );

  const signOut = (): void => {
    void logoutStylist().finally(() => {
      setAuthenticated(false);
      setData(null);
      show("Signed out.", "info");
    });
  };

  const handleServiceSave = async (): Promise<void> => {
    if (!serviceForm.name.trim()) {
      show("Service name is required.", "error");
      return;
    }
    const payload = {
      id: serviceForm.id,
      name: serviceForm.name,
      category: serviceForm.category,
      description: serviceForm.description,
      price: Number(serviceForm.price) || 0,
      depositAmount: Number(serviceForm.depositAmount) || 0,
      durationMinutes: Number(serviceForm.durationMinutes) || 60,
      bufferMinutes: Number(serviceForm.bufferMinutes) || 0,
      prepInstructions: serviceForm.prepInstructions,
      consultationRequired: serviceForm.consultationRequired,
      onlineBookingEnabled: serviceForm.onlineBookingEnabled,
      active: serviceForm.active,
    };
    const res = await callApi<{ ok: boolean; service: ServiceRecord }>(
      "/api/services",
      "POST",
      payload,
    );
    if (res) {
      show(serviceForm.id ? "Service updated." : "Service created.", "success");
      setServiceModalOpen(false);
      setServiceForm(blankService);
      await reload();
    }
  };

  const handleServiceEdit = (service: ServiceRecord): void => {
    setServiceForm({
      id: service.id,
      name: service.name,
      category: service.category,
      description: service.description,
      price: String(service.price),
      depositAmount: String(service.depositAmount),
      durationMinutes: String(service.durationMinutes),
      bufferMinutes: String(service.bufferMinutes),
      prepInstructions: service.prepInstructions,
      consultationRequired: service.consultationRequired,
      onlineBookingEnabled: service.onlineBookingEnabled,
      active: service.active,
    });
    setServiceModalOpen(true);
  };

  const handleServiceDelete = async (service: ServiceRecord): Promise<void> => {
    if (!confirm(`Delete "${service.name}"?`)) return;
    const res = await callApi<{ ok: boolean }>(`/api/services/${service.id}`, "DELETE");
    if (res) {
      show("Service deleted.", "success");
      await reload();
    }
  };

  const handleClientSave = async (): Promise<void> => {
    if (!clientForm.firstName.trim() || !clientForm.lastName.trim()) {
      show("First and last name are required.", "error");
      return;
    }
    const res = await callApi<{ ok: boolean; client: ClientRecord }>(
      "/api/clients",
      "POST",
      clientForm,
    );
    if (res) {
      show(clientForm.id ? "Client updated." : "Client created.", "success");
      setClientModalOpen(false);
      setClientForm(blankClient);
      await reload();
    }
  };

  const handleClientEdit = (client: ClientRecord): void => {
    setClientForm({
      id: client.id,
      firstName: client.firstName,
      lastName: client.lastName,
      email: client.email,
      phone: client.phone,
      newOrReturning: client.newOrReturning,
      notes: client.notes,
      rebookingStatus: client.rebookingStatus,
      consentToMessages: client.consentToMessages,
    });
    setClientModalOpen(true);
  };

  const handleClientDelete = async (client: ClientRecord): Promise<void> => {
    if (!confirm(`Delete client "${client.firstName} ${client.lastName}"?`)) return;
    const res = await callApi<{ ok: boolean }>(`/api/clients/${client.id}`, "DELETE");
    if (res) {
      show("Client deleted.", "success");
      await reload();
    }
  };

  const handleRequestAction = async (
    req: BookingRequestRecord,
    action: RequestStatus,
  ): Promise<void> => {
    const res = await callApi<{ ok: boolean }>(
      `/api/booking-requests/${req.id}/status`,
      "POST",
      { status: action },
    );
    if (res) {
      show(`Request ${action}.`, "success");
      await reload();
    }
  };

  const handleAppointmentStatus = async (
    appt: AppointmentRecord,
    status: AppointmentStatus,
  ): Promise<void> => {
    const res = await callApi<{ ok: boolean }>(
      `/api/appointments/${appt.id}/status`,
      "POST",
      { status },
    );
    if (res) {
      show(`Appointment ${status}.`, "success");
      await reload();
    }
  };

  const handleSyncToCalendar = async (appt: AppointmentRecord): Promise<void> => {
    const res = await callApi<{ ok: boolean; eventId: string }>(
      "/api/calendar/create-event",
      "POST",
      {
        summary: `Studio 23 — ${appt.notes || "Appointment"}`,
        start: appt.confirmedStartTime ?? appt.requestedDateTime,
        end: appt.confirmedEndTime ?? appt.requestedDateTime,
        appointmentId: appt.id,
      },
    );
    if (res) {
      show(`Synced to Google Calendar (event ${res.eventId}).`, "success");
      await reload();
    }
  };

  const handleConnectCalendar = async (): Promise<void> => {
    const res = await callApi<{ ok: boolean; connection: GoogleCalendarConnectionRecord }>(
      "/api/calendar/connect",
      "POST",
      { calendarId: calendarIdInput || "primary", calendarName: calendarIdInput || "Primary" },
    );
    if (res) {
      show("Google Calendar connected.", "success");
      await reload();
    }
  };

  const handleConnectSheets = async (): Promise<void> => {
    if (!spreadsheetIdInput.trim()) {
      show("Enter a spreadsheet ID first.", "error");
      return;
    }
    const res = await callApi<{ ok: boolean; connection: GoogleSheetsConnectionRecord }>(
      "/api/sheets/connect",
      "POST",
      { spreadsheetId: spreadsheetIdInput, spreadsheetName: spreadsheetIdInput },
    );
    if (res) {
      show("Google Sheets connected.", "success");
      await reload();
    }
  };

  const handleSyncSheets = async (
    target: "clients" | "appointments" | "forecast",
  ): Promise<void> => {
    const url = `/api/sheets/sync-${target}`;
    const res = await callApi<{ ok: boolean; rows: number }>(url, "POST");
    if (res) {
      show(`Synced ${res.rows} ${target} rows to Google Sheets.`, "success");
      await reload();
    }
  };

  const handleSaveTemplate = async (): Promise<void> => {
    const res = await callApi<{ ok: boolean }>(
      "/api/messages/templates",
      "POST",
      {
        id: selectedTemplateId,
        subject: templateSubject,
        body: templateBody,
        active: true,
      },
    );
    if (res) {
      show("Template saved.", "success");
      await reload();
    }
  };

  const handleSendTestEmail = async (): Promise<void> => {
    if (!testEmailTo.trim()) {
      show("Enter a test recipient email.", "error");
      return;
    }
    const res = await callApi<{ ok: boolean }>(
      "/api/messages/send-test",
      "POST",
      {
        to: testEmailTo,
        subject: testEmailSubject,
        body: testEmailBody,
      },
    );
    if (res) {
      show("Test email sent (mock).", "success");
    }
  };

  const handleSaveSettings = async (): Promise<void> => {
    if (!salonForm) return;
    const res = await callApi<{ ok: boolean }>(
      "/api/settings/salon",
      "POST",
      {
        ...salonForm,
        scheduleSettings: {
          minimumNoticeHours: Number(salonForm.minimumNoticeHours) || 24,
          maximumBookingWindowDays: Number(salonForm.maximumBookingWindowDays) || 45,
          bufferMinutes: Number(salonForm.bufferMinutes) || 15,
          bookingMode: salonForm.bookingMode,
        },
        publicProfile: {
          tagline: salonForm.tagline,
          headline: salonForm.headline,
          about: salonForm.about,
          stylistName: salonForm.stylistName,
          stylistTitle: salonForm.stylistTitle,
          locationNote: salonForm.locationNote,
        },
        policies: {
          cancellationPolicy: salonForm.cancellationPolicy,
          reschedulePolicy: salonForm.reschedulePolicy,
          noShowPolicy: salonForm.noShowPolicy,
          prepPolicy: salonForm.prepPolicy,
        },
      },
    );
    if (res) {
      show("Settings updated.", "success");
      setSettingsModalOpen(false);
      await reload();
    }
  };

  const openSettingsModal = (): void => {
    if (!salon || !policies) return;
    setSalonForm({
      name: salon.name,
      email: salon.email,
      phone: salon.phone,
      address: salon.address,
      bookingMode: salon.bookingMode,
      minimumNoticeHours: String(salon.scheduleSettings.minimumNoticeHours),
      maximumBookingWindowDays: String(salon.scheduleSettings.maximumBookingWindowDays),
      bufferMinutes: String(salon.scheduleSettings.bufferMinutes),
      cancellationPolicy: policies.cancellationPolicy,
      reschedulePolicy: policies.reschedulePolicy,
      noShowPolicy: policies.noShowPolicy,
      prepPolicy: policies.prepPolicy,
      tagline: salon.publicProfile?.tagline ?? "",
      headline: salon.publicProfile?.headline ?? "",
      about: salon.publicProfile?.about ?? "",
      stylistName: salon.publicProfile?.stylistName ?? "",
      stylistTitle: salon.publicProfile?.stylistTitle ?? "",
      locationNote: salon.publicProfile?.locationNote ?? "",
    });
    setSettingsModalOpen(true);
  };

  const refreshSeed = async (): Promise<void> => {
    const res = await callApi<{ ok: boolean }>("/api/admin/seed", "POST");
    if (res) {
      show("Seed data refreshed.", "success");
      await reload();
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Render helpers                                                  */
  /* ---------------------------------------------------------------- */

  const clientName = (id: string) => {
    const c = clients.find((cl) => cl.id === id);
    return c ? `${c.firstName} ${c.lastName}` : "Unknown client";
  };

  const serviceName = (id: string) => services.find((s) => s.id === id)?.name ?? "—";

  /* ---------------------------------------------------------------- */
  /*  Render                                                           */
  /* ---------------------------------------------------------------- */

  if (!sessionChecked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--atelier-bg)] text-[var(--atelier-fg)]">
        <p className="text-[10px] uppercase tracking-[0.4em] text-[var(--atelier-muted)]">Checking session…</p>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="min-h-screen bg-[var(--atelier-bg)] text-[var(--atelier-fg)]">
        <AdminLoginPanel
          onSuccess={() => {
            setAuthenticated(true);
          }}
        />
      </main>
    );
  }

  if (loading && !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--atelier-bg)] text-[var(--atelier-fg)]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-px w-12 animate-[pulse_1.4s_ease-in-out_infinite] bg-[var(--atelier-accent)]" />
          <p className="text-[10px] uppercase tracking-[0.4em] text-[var(--atelier-muted)]">Opening the studio</p>
        </div>
      </main>
    );
  }

  const currentSection = sections.find((s) => s.path === location.pathname) ?? sections[0];
  const gcalConnected = gcal?.status?.includes("mock") || gcal?.status === "connected";
  const gsheetsConnected = gsheets?.status?.includes("mock") || gsheets?.status === "connected";

  return (
    <main
      className="min-h-screen bg-[var(--atelier-bg)] pb-[env(safe-area-inset-bottom)] text-[var(--atelier-fg)] font-body"
      style={{
        "--atelier-bg": "#f5efe4",
        "--atelier-surface": "#fbf5ea",
        "--atelier-elevated": "#ffffff",
        "--atelier-fg": "#1f1812",
        "--atelier-muted": "#6b5d4d",
        "--atelier-faint": "#a89a85",
        "--atelier-accent": "#a07a3d",
        "--atelier-accent-soft": "#e6d5b0",
        "--atelier-sage": "#7a8869",
        "--atelier-rose": "#a8615c",
        "--atelier-ink": "#2a2018",
        "--atelier-border": "rgba(31, 24, 18, 0.08)",
        "--atelier-line": "rgba(31, 24, 18, 0.06)",
      } as React.CSSProperties}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300;9..144,400;9..144,500;9..144,600;9..144,700&family=Geist:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
        :root {
          --font-display: 'Fraunces', Georgia, serif;
          --font-body: 'Geist', -apple-system, sans-serif;
          --font-mono: 'JetBrains Mono', monospace;
        }
        * { -webkit-font-smoothing: antialiased; }
        body { font-family: var(--font-body); }
        .font-display { font-family: var(--font-display); font-optical-sizing: auto; }
        .font-mono { font-family: var(--font-mono); }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
        @keyframes pulse-soft { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }
        .anim-fade-up { animation: fadeUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .anim-fade-in { animation: fadeIn 0.6s ease-out both; }
        .anim-scale-in { animation: scaleIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .stagger-1 { animation-delay: 0.06s; }
        .stagger-2 { animation-delay: 0.12s; }
        .stagger-3 { animation-delay: 0.18s; }
        .stagger-4 { animation-delay: 0.24s; }
        .stagger-5 { animation-delay: 0.32s; }
        .stagger-6 { animation-delay: 0.40s; }
        .grid-pattern { background-image: linear-gradient(rgba(31,24,18,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(31,24,18,0.04) 1px, transparent 1px); background-size: 32px 32px; }
        .grain::before { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: 0.5; mix-blend-mode: overlay; background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' seed='3'/><feColorMatrix values='0 0 0 0 0.12 0 0 0 0 0.09 0 0 0 0 0.07 0 0 0 0.5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"); }
        .ring-focus:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--atelier-bg), 0 0 0 4px var(--atelier-accent); }
        .text-balance { text-wrap: balance; }
        .text-pretty { text-wrap: pretty; }
        /* Custom scrollbar */
        ::-webkit-scrollbar { width: 10px; height: 10px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(31,24,18,0.12); border-radius: 8px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(31,24,18,0.22); }
      `}</style>
      {/* Toast notification */}
      {toast ? (
        <div
          className={`fixed right-6 top-6 z-50 flex items-center gap-3 rounded-full border px-5 py-3 text-sm font-medium shadow-lg anim-fade-up ${
            toast.type === "success"
              ? "border-[var(--atelier-sage)]/30 bg-[var(--atelier-elevated)] text-[var(--atelier-sage)]"
              : toast.type === "error"
                ? "border-[var(--atelier-rose)]/30 bg-[var(--atelier-elevated)] text-[var(--atelier-rose)]"
                : "border-[var(--atelier-border)] bg-[var(--atelier-elevated)] text-[var(--atelier-fg)]"
          }`}
        >
          {toast.type === "success" ? <CheckCircle2 className="size-4" /> : toast.type === "error" ? <AlertCircle className="size-4" /> : <Sparkles className="size-4" />}
          {toast.message}
        </div>
      ) : null}

      {/* Busy indicator */}
      {busyAction ? (
        <div className="anim-fade-in fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)]/90 px-4 py-2 text-xs font-mono uppercase tracking-[0.2em] text-[var(--atelier-muted)] shadow-md backdrop-blur">
          <span className="mr-2 inline-block size-1.5 animate-[pulse-soft_1.2s_ease-in-out_infinite] rounded-full bg-[var(--atelier-accent)] align-middle" />
          {busyAction}
        </div>
      ) : null}

      <div className="grid min-h-screen lg:grid-cols-[280px_1fr]">
        {sidebarOpen ? (
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        ) : null}
        {/* ===== Sidebar ===== */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[min(100%,280px)] flex-col border-r border-[var(--atelier-border)] bg-[var(--atelier-surface)] transition-transform duration-300 lg:static lg:z-auto lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* Logo block */}
          <div className="border-b border-[var(--atelier-line)] p-6">
            <div className="flex items-center gap-3">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--atelier-ink)] text-[var(--atelier-bg)]">
                <span className="font-display text-lg font-light">23</span>
                <div className="absolute -right-1 -top-1 size-2 rounded-full bg-[var(--atelier-accent)] ring-2 ring-[var(--atelier-surface)]" />
              </div>
              <div className="leading-tight">
                <p className="font-display text-[15px] font-medium tracking-[-0.01em] text-[var(--atelier-fg)]">Studio 23</p>
                <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">Owner Console</p>
              </div>
            </div>
          </div>

          {/* Live meta */}
          <div className="border-b border-[var(--atelier-line)] px-6 py-4">
            <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--atelier-faint)]">Now</p>
            <p className="mt-1 font-display text-sm text-[var(--atelier-fg)]">
              {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[var(--atelier-muted)]">
              {new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })} · {Intl.DateTimeFormat().resolvedOptions().timeZone.replace("_", " ")}
            </p>
          </div>

          {/* Nav */}
          <nav className="flex-1 overflow-y-auto p-3">
            <ul className="space-y-0.5">
              {sections.map((item) => {
                const active = location.pathname === item.path;
                return (
                  <li key={item.path}>
                    <button
                      onClick={() => {
                        navigate(item.path);
                        setSidebarOpen(false);
                      }}
                      className={`group relative flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                        active
                          ? "bg-[var(--atelier-ink)] text-[var(--atelier-bg)]"
                          : "text-[var(--atelier-muted)] hover:bg-[var(--atelier-bg)] hover:text-[var(--atelier-fg)]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className={`text-[13px] font-medium leading-tight ${active ? "" : "text-[var(--atelier-fg)]"}`}>
                          {item.label}
                        </p>
                        <p className={`mt-0.5 text-[10px] uppercase tracking-[0.18em] ${active ? "text-[var(--atelier-bg)]/60" : "text-[var(--atelier-faint)]"}`}>
                          {item.subtitle}
                        </p>
                      </div>
                      {active ? <ChevronRight className="size-3.5 shrink-0" /> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="border-t border-[var(--atelier-line)] p-4">
            <button
              type="button"
              onClick={signOut}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--atelier-border)] px-3 py-2 text-[11px] font-medium text-[var(--atelier-muted)]"
            >
              <LogOut className="size-3.5" /> Sign out
            </button>
          </div>

          {/* Footer */}
          <div className="border-t border-[var(--atelier-line)] px-6 py-3">
            <a href="/studio-23" className="group flex items-center justify-between text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)] transition hover:text-[var(--atelier-fg)]">
              <span>View public site</span>
              <ArrowUpRight className="size-3 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </div>
        </aside>

        {/* ===== Main content ===== */}
        <div className="relative min-w-0">
          {/* Top bar */}
          <header className="sticky top-0 z-30 border-b border-[var(--atelier-border)] bg-[var(--atelier-bg)]/85 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 lg:px-10">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  className="inline-flex rounded-lg border border-[var(--atelier-border)] p-2 lg:hidden"
                  aria-label="Open menu"
                  onClick={() => setSidebarOpen(true)}
                >
                  <Menu className="size-5" />
                </button>
                <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--atelier-faint)]">Section</p>
                <ChevronRight className="size-3 text-[var(--atelier-faint)]" />
                <h1 className="font-display text-xl font-medium tracking-[-0.01em] text-[var(--atelier-fg)]">
                  {currentSection.label}
                </h1>
                <span className="hidden sm:inline-block h-4 w-px bg-[var(--atelier-border)]" />
                <p className="hidden sm:block text-[11px] text-[var(--atelier-muted)]">{currentSection.subtitle}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-3 py-1.5">
                  <span className={`size-1.5 rounded-full ${gcalConnected ? "bg-[var(--atelier-sage)]" : "bg-[var(--atelier-rose)]"} animate-[pulse-soft_2s_ease-in-out_infinite]`} />
                  <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--atelier-muted)]">Calendar</span>
                </div>
                <div className="flex items-center gap-1.5 rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-3 py-1.5">
                  <span className={`size-1.5 rounded-full ${gsheetsConnected ? "bg-[var(--atelier-sage)]" : "bg-[var(--atelier-rose)]"} animate-[pulse-soft_2s_ease-in-out_infinite]`} />
                  <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--atelier-muted)]">Sheets</span>
                </div>
                <button
                  onClick={() => void reload()}
                  className="flex items-center gap-1.5 rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--atelier-muted)] transition hover:bg-[var(--atelier-bg)]"
                >
                  <RefreshCw className="size-3" />
                  Refresh
                </button>
                <button
                  onClick={refreshSeed}
                  className="flex items-center gap-1.5 rounded-full border border-[var(--atelier-accent)]/30 bg-[var(--atelier-accent)]/10 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--atelier-accent)] transition hover:bg-[var(--atelier-accent)]/20"
                >
                  <Database className="size-3" />
                  Reseed
                </button>
              </div>
            </div>
          </header>

          {/* Main scroll area */}
          <div className="relative">
            {/* DASHBOARD ----------------------------------------------- */}
            {section === "dashboard" && (
              <div className="space-y-0">
                {/* Hero / status */}
                <section className="relative overflow-hidden border-b border-[var(--atelier-border)] px-6 py-12 lg:px-10 lg:py-16">
                  <div className="grid-pattern absolute inset-0 opacity-40" />
                  <div className="grain absolute inset-0" />
                  <div className="relative">
                    <div className="flex items-center gap-2 anim-fade-up">
                      <Compass className="size-3.5 text-[var(--atelier-accent)]" />
                      <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--atelier-accent)]">Pulse of the studio</p>
                    </div>
                    <h2 className="mt-3 max-w-3xl font-display text-4xl font-light leading-[1.05] tracking-[-0.03em] text-[var(--atelier-fg)] text-balance anim-fade-up stagger-1 md:text-6xl lg:text-7xl">
                      Good {(() => { const h = new Date().getHours(); return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"; })()}, <span className="italic text-[var(--atelier-accent)]">D'Andra.</span>
                    </h2>
                    <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--atelier-muted)] text-pretty anim-fade-up stagger-2 md:text-base">
                      {summary?.pendingRequestsCount
                        ? `${summary.pendingRequestsCount} new ${summary.pendingRequestsCount === 1 ? "request" : "requests"} await your review. ${summary?.todayCount ?? 0} appointments on the books today.`
                        : "Everything is calm. No new requests — a good moment to plan ahead."}
                    </p>
                    <div className="mt-8 flex flex-wrap items-center gap-3 anim-fade-up stagger-3">
                      <button
                        onClick={() => navigate("/admin/requests")}
                        className="group inline-flex items-center gap-2 rounded-full bg-[var(--atelier-ink)] px-5 py-3 text-sm font-medium text-[var(--atelier-bg)] transition hover:opacity-90"
                      >
                        Review requests
                        <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                      </button>
                      <button
                        onClick={() => navigate("/admin/appointments")}
                        className="inline-flex items-center gap-2 rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-5 py-3 text-sm font-medium text-[var(--atelier-fg)] transition hover:bg-[var(--atelier-surface)]"
                      >
                        Today's calendar
                      </button>
                    </div>
                  </div>
                </section>

                {/* Stat strip */}
                <section className="grid grid-cols-2 divide-x divide-[var(--atelier-line)] border-b border-[var(--atelier-border)] md:grid-cols-4">
                  {[
                    { label: "Today", value: String(summary?.todayCount ?? 0), sub: "appointments", trend: summary?.todayCount ? "on the books" : "open day" },
                    { label: "Pending", value: String(summary?.pendingRequestsCount ?? 0), sub: "requests", trend: "needs review" },
                    { label: "Upcoming", value: String(summary?.upcomingCount ?? 0), sub: "booked", trend: "next 30 days" },
                    { label: "Clients", value: String(clients.length), sub: "active", trend: "in your book" },
                  ].map((s, i) => (
                    <div key={s.label} className={`relative p-6 lg:p-8 anim-fade-up stagger-${i + 1}`}>
                      <p className="text-[10px] uppercase tracking-[0.28em] text-[var(--atelier-faint)]">{s.label}</p>
                      <p className="mt-3 font-display text-5xl font-light tracking-[-0.04em] text-[var(--atelier-fg)] md:text-6xl">{s.value}</p>
                      <p className="mt-1 text-sm text-[var(--atelier-muted)]">{s.sub}</p>
                      <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--atelier-accent)]">{s.trend}</p>
                    </div>
                  ))}
                </section>

                {/* Revenue & forecast */}
                {forecast ? (
                  <section className="grid gap-px border-b border-[var(--atelier-border)] bg-[var(--atelier-line)] lg:grid-cols-3">
                    <div className="relative bg-[var(--atelier-surface)] p-6 lg:p-8 anim-fade-up stagger-1">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] uppercase tracking-[0.28em] text-[var(--atelier-faint)]">Projected revenue</p>
                        <TrendingUp className="size-3.5 text-[var(--atelier-sage)]" />
                      </div>
                      <p className="mt-4 font-display text-4xl font-light tracking-[-0.03em] text-[var(--atelier-fg)] md:text-5xl">
                        {compactCurrency.format(forecast.projectedMonthlyRevenue)}
                      </p>
                      <p className="mt-1 text-sm text-[var(--atelier-muted)]">{forecast.month} · projected</p>
                      {/* Bar chart */}
                      <div className="mt-6 flex h-20 items-end gap-1.5">
                        {forecast.revenueByWeek.map((w, i) => {
                          const max = Math.max(...forecast.revenueByWeek.map((x) => x.revenue));
                          const h = (w.revenue / max) * 100;
                          return (
                            <div key={w.label} className="flex-1">
                              <div
                                className="w-full rounded-t-sm bg-[var(--atelier-accent)]/70 transition-all"
                                style={{ height: `${h}%` }}
                              />
                              <p className="mt-1 text-center text-[9px] uppercase tracking-[0.15em] text-[var(--atelier-faint)]">{w.label}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div className="bg-[var(--atelier-surface)] p-6 lg:p-8 anim-fade-up stagger-2">
                      <p className="text-[10px] uppercase tracking-[0.28em] text-[var(--atelier-faint)]">Revenue by service</p>
                      <ul className="mt-4 space-y-3">
                        {forecast.revenueByService.map((s, i) => {
                          const total = forecast.revenueByService.reduce((sum, x) => sum + x.revenue, 0);
                          const pct = (s.revenue / total) * 100;
                          return (
                            <li key={s.serviceId} className="space-y-1.5">
                              <div className="flex items-baseline justify-between">
                                <p className="text-sm font-medium text-[var(--atelier-fg)]">{s.serviceName}</p>
                                <p className="font-mono text-[11px] text-[var(--atelier-muted)]">{currency.format(s.revenue)}</p>
                              </div>
                              <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--atelier-line)]">
                                <div
                                  className="h-full rounded-full bg-[var(--atelier-accent)]"
                                  style={{ width: `${pct}%`, transitionDelay: `${i * 80}ms` }}
                                />
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                    <div className="bg-[var(--atelier-ink)] p-6 text-[var(--atelier-bg)] lg:p-8 anim-fade-up stagger-3">
                      <p className="text-[10px] uppercase tracking-[0.28em] text-[var(--atelier-accent-soft)]">Traffic pulse</p>
                      <div className="mt-4 grid grid-cols-2 gap-4">
                        {traffic ? (
                          <>
                            <div>
                              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-accent-soft)]/70">Visits</p>
                              <p className="mt-1 font-display text-3xl font-light">{traffic.bookingPageVisits}</p>
                            </div>
                            <div>
                              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-accent-soft)]/70">Conv.</p>
                              <p className="mt-1 font-display text-3xl font-light">{Math.round(traffic.conversionRate * 100)}%</p>
                            </div>
                            <div>
                              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-accent-soft)]/70">Starts</p>
                              <p className="mt-1 font-display text-3xl font-light">{traffic.bookingFormStarts}</p>
                            </div>
                            <div>
                              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-accent-soft)]/70">Submits</p>
                              <p className="mt-1 font-display text-3xl font-light">{traffic.bookingFormSubmissions}</p>
                            </div>
                          </>
                        ) : null}
                      </div>
                      {traffic ? (
                        <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--atelier-accent-soft)]/60">
                          Top requested · {traffic.topRequestedService} · via {traffic.sourceReferral}
                        </p>
                      ) : null}
                    </div>
                  </section>
                ) : null}

                {/* Recent requests and reminders grid */}
                <section className="grid gap-px border-b border-[var(--atelier-border)] bg-[var(--atelier-line)] lg:grid-cols-[1.4fr_1fr]">
                  <div className="bg-[var(--atelier-bg)] p-6 lg:p-8 anim-fade-up">
                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.28em] text-[var(--atelier-faint)]">Inbox</p>
                        <h3 className="mt-2 font-display text-2xl font-medium tracking-[-0.02em]">Recent requests</h3>
                      </div>
                      <button
                        onClick={() => navigate("/admin/requests")}
                        className="text-[11px] uppercase tracking-[0.2em] text-[var(--atelier-accent)] hover:underline"
                      >
                        See all
                      </button>
                    </div>
                    <div className="mt-6 space-y-px overflow-hidden rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-line)]">
                      {requests.slice(0, 4).map((req, i) => {
                        const cl = clients.find((c) => c.id === req.clientId);
                        const svc = services.find((s) => s.id === req.serviceId);
                        return (
                          <div
                            key={req.id}
                            className={`flex items-center justify-between gap-4 bg-[var(--atelier-elevated)] p-4 transition hover:bg-[var(--atelier-surface)] anim-fade-up stagger-${i + 1}`}
                          >
                            <div className="flex items-center gap-4 min-w-0">
                              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--atelier-accent-soft)] font-display text-sm font-medium text-[var(--atelier-ink)]">
                                {(cl?.firstName?.[0] ?? "?")}{(cl?.lastName?.[0] ?? "")}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-[var(--atelier-fg)]">
                                  {cl ? `${cl.firstName} ${cl.lastName}` : "Unknown client"}
                                </p>
                                <p className="text-xs text-[var(--atelier-muted)]">
                                  {svc?.name ?? "—"} · {req.preferredDate} at {req.preferredTime}
                                </p>
                              </div>
                            </div>
                            <Pill tone={req.status === "new" ? "warning" : req.status === "approved" ? "success" : req.status === "declined" ? "danger" : "neutral"}>
                              {req.status}
                            </Pill>
                          </div>
                        );
                      })}
                      {requests.length === 0 ? (
                        <p className="bg-[var(--atelier-elevated)] p-6 text-center text-sm text-[var(--atelier-muted)]">No requests yet.</p>
                      ) : null}
                    </div>
                  </div>
                  <div className="bg-[var(--atelier-bg)] p-6 lg:p-8 anim-fade-up stagger-1">
                    <p className="text-[10px] uppercase tracking-[0.28em] text-[var(--atelier-faint)]">Queue</p>
                    <h3 className="mt-2 font-display text-2xl font-medium tracking-[-0.02em]">Reminders</h3>
                    <p className="mt-1 text-sm text-[var(--atelier-muted)]">{data?.reminders?.length ?? 0} active · awaiting send</p>
                    <div className="mt-6 space-y-3">
                      {(data?.reminders ?? []).slice(0, 4).map((r, i) => (
                        <div
                          key={r.id}
                          className={`flex items-start justify-between gap-3 rounded-xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-3 anim-fade-up stagger-${i + 1}`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--atelier-fg)]">{r.reminderType} · {r.recipientType}</p>
                            <p className="mt-0.5 truncate text-xs text-[var(--atelier-muted)]">
                              {r.recipientEmail || r.recipientPhone}
                            </p>
                          </div>
                          <Pill tone={r.status === "queued" ? "warning" : r.status === "sent" ? "success" : "neutral"}>
                            {r.status}
                          </Pill>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => callApi("/api/reminders/send", "POST")}
                      disabled={busyAction !== null}
                      className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] py-2.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--atelier-fg)] transition hover:bg-[var(--atelier-surface)] disabled:opacity-50"
                    >
                      <Send className="size-3" /> Send due reminders
                    </button>
                  </div>
                </section>
              </div>
            )}

            {/* REQUESTS ------------------------------------------------ */}
            {section === "requests" && (
              <div className="px-6 py-10 lg:px-10">
                <PageHeader
                  eyebrow="Inbox"
                  title="Appointment requests"
                  description="Approve, decline, or ask for more info. Approving creates a confirmed appointment."
                  count={requests.length}
                />
                <div className="mt-8 space-y-3">
                  {requests.map((req, i) => {
                    const cl = clients.find((c) => c.id === req.clientId);
                    const svc = services.find((s) => s.id === req.serviceId);
                    return (
                      <article
                        key={req.id}
                        className={`group relative overflow-hidden rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-6 transition hover:border-[var(--atelier-accent)]/40 anim-fade-up stagger-${(i % 5) + 1}`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex items-start gap-4 min-w-0">
                            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[var(--atelier-accent-soft)] font-display text-base font-medium text-[var(--atelier-ink)]">
                              {(cl?.firstName?.[0] ?? "?")}{(cl?.lastName?.[0] ?? "")}
                            </div>
                            <div className="min-w-0">
                              <p className="font-display text-lg font-medium tracking-[-0.01em]">
                                {cl ? `${cl.firstName} ${cl.lastName}` : "Unknown client"}
                              </p>
                              <p className="mt-0.5 text-sm text-[var(--atelier-muted)]">
                                {svc?.name ?? "—"} · {req.preferredDate} at {req.preferredTime}
                              </p>
                              {req.notes ? (
                                <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--atelier-fg)]/80">
                                  <span className="text-[10px] uppercase tracking-[0.2em] text-[var(--atelier-faint)]">Note · </span>
                                  {req.notes}
                                </p>
                              ) : null}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Pill tone={req.status === "new" ? "warning" : req.status === "approved" ? "success" : req.status === "declined" ? "danger" : "neutral"}>
                              {req.status}
                            </Pill>
                            <button
                              onClick={() => handleRequestAction(req, "approved")}
                              disabled={busyAction !== null}
                              className="rounded-full bg-[var(--atelier-sage)] px-4 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleRequestAction(req, "needs-info")}
                              disabled={busyAction !== null}
                              className="rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-4 py-1.5 text-xs font-medium text-[var(--atelier-fg)] transition hover:bg-[var(--atelier-surface)] disabled:opacity-50"
                            >
                              Need info
                            </button>
                            <button
                              onClick={() => handleRequestAction(req, "declined")}
                              disabled={busyAction !== null}
                              className="rounded-full border border-[var(--atelier-rose)]/30 px-4 py-1.5 text-xs font-medium text-[var(--atelier-rose)] transition hover:bg-[var(--atelier-rose)]/5 disabled:opacity-50"
                            >
                              Decline
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                  {requests.length === 0 ? (
                    <EmptyState title="No requests" description="When clients request appointments, they'll appear here." />
                  ) : null}
                </div>
              </div>
            )}

            {/* APPOINTMENTS ------------------------------------------- */}
            {section === "appointments" && (
              <div className="px-6 py-10 lg:px-10">
                <PageHeader
                  eyebrow="Calendar"
                  title="Confirmed appointments"
                  description="Update status, sync to Google Calendar, and track appointment notes."
                  count={appointments.length}
                />
                <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)]">
                  <div className="grid grid-cols-[1.4fr_1fr_1fr_auto] gap-4 border-b border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-6 py-3 text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">
                    <span>Time</span>
                    <span>Client</span>
                    <span>Service</span>
                    <span>Status</span>
                  </div>
                  <div>
                    {appointments.map((appt, i) => {
                      const cl = clients.find((c) => c.id === appt.clientId);
                      const svc = services.find((s) => s.id === appt.serviceId);
                      const time = appt.confirmedStartTime
                        ? new Date(appt.confirmedStartTime)
                        : new Date(appt.requestedDateTime);
                      return (
                        <div
                          key={appt.id}
                          className={`grid grid-cols-[1.4fr_1fr_1fr_auto] items-center gap-4 border-b border-[var(--atelier-line)] px-6 py-5 last:border-b-0 transition hover:bg-[var(--atelier-surface)] anim-fade-up stagger-${(i % 5) + 1}`}
                        >
                          <div>
                            <p className="font-mono text-sm text-[var(--atelier-fg)]">
                              {time.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                            </p>
                            <p className="font-mono text-xs text-[var(--atelier-muted)]">
                              {time.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-[var(--atelier-fg)]">
                              {cl ? `${cl.firstName} ${cl.lastName}` : "—"}
                            </p>
                            <p className="text-xs text-[var(--atelier-muted)]">{cl?.phone ?? "—"}</p>
                          </div>
                          <div>
                            <p className="text-sm text-[var(--atelier-fg)]">{svc?.name ?? "—"}</p>
                            <p className="text-xs text-[var(--atelier-muted)]">
                              {svc?.durationMinutes ?? 0} min · {svc ? currency.format(svc.price) : "—"}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <Pill tone={
                              appt.status === "confirmed" ? "success"
                                : appt.status === "completed" ? "soft"
                                : appt.status === "pending" ? "warning"
                                : "danger"
                            }>
                              {appt.status}
                            </Pill>
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleAppointmentStatus(appt, "completed")}
                                disabled={busyAction !== null}
                                className="rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-[var(--atelier-sage)] transition hover:bg-[var(--atelier-sage)]/10 disabled:opacity-50"
                              >
                                Done
                              </button>
                              <button
                                onClick={() => handleAppointmentStatus(appt, "cancelled")}
                                disabled={busyAction !== null}
                                className="rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-[var(--atelier-rose)] transition hover:bg-[var(--atelier-rose)]/10 disabled:opacity-50"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => handleAppointmentStatus(appt, "no-show")}
                                disabled={busyAction !== null}
                                className="rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-amber-700 transition hover:bg-amber-50 disabled:opacity-50"
                              >
                                No-show
                              </button>
                              <button
                                onClick={() => handleSyncToCalendar(appt)}
                                disabled={busyAction !== null}
                                className="rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-[var(--atelier-fg)] transition hover:bg-[var(--atelier-surface)] disabled:opacity-50"
                              >
                                Sync
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {appointments.length === 0 ? (
                      <EmptyState title="No appointments" description="Approved requests will show here as confirmed appointments." />
                    ) : null}
                  </div>
                </div>
              </div>
            )}

            {/* CLIENTS ------------------------------------------------- */}
            {section === "clients" && (
              <div className="px-6 py-10 lg:px-10">
                <PageHeader
                  eyebrow="Relationships"
                  title="Client management"
                  description="Track contact info, notes, preferred services, and follow-up status."
                  count={clients.length}
                  action={
                    <button
                      onClick={() => {
                        setClientForm(blankClient);
                        setClientModalOpen(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--atelier-ink)] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--atelier-bg)] transition hover:bg-[var(--atelier-fg)]"
                    >
                      <Plus className="size-3.5" /> Add client
                    </button>
                  }
                />
                <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)]">
                  <div className="grid grid-cols-[1.4fr_1.3fr_1fr_2fr_auto] gap-4 border-b border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-6 py-3 text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">
                    <span>Name</span>
                    <span>Contact</span>
                    <span>Status</span>
                    <span>Notes</span>
                    <span></span>
                  </div>
                  <div>
                    {clients.map((cl, i) => (
                      <div
                        key={cl.id}
                        className={`grid grid-cols-[1.4fr_1.3fr_1fr_2fr_auto] items-start gap-4 border-b border-[var(--atelier-line)] px-6 py-5 last:border-b-0 transition hover:bg-[var(--atelier-surface)] anim-fade-up stagger-${(i % 5) + 1}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--atelier-accent-soft)] font-display text-sm font-medium text-[var(--atelier-ink)]">
                            {cl.firstName?.[0]}{cl.lastName?.[0]}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[var(--atelier-fg)]">
                              {cl.firstName} {cl.lastName}
                            </p>
                            <p className="text-xs text-[var(--atelier-muted)]">{cl.newOrReturning}</p>
                          </div>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm text-[var(--atelier-fg)]">{cl.phone}</p>
                          <p className="truncate text-xs text-[var(--atelier-muted)]">{cl.email}</p>
                        </div>
                        <Pill tone={cl.rebookingStatus.toLowerCase().includes("due") ? "warning" : cl.rebookingStatus === "Active" ? "success" : "soft"}>
                          {cl.rebookingStatus}
                        </Pill>
                        <p className="text-sm leading-5 text-[var(--atelier-fg)]/80">{cl.notes}</p>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleClientEdit(cl)}
                            disabled={busyAction !== null}
                            className="rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-3 py-1 text-xs text-[var(--atelier-fg)] transition hover:bg-[var(--atelier-surface)] disabled:opacity-50"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleClientDelete(cl)}
                            disabled={busyAction !== null}
                            className="rounded-full border border-[var(--atelier-rose)]/30 px-3 py-1 text-xs text-[var(--atelier-rose)] transition hover:bg-[var(--atelier-rose)]/5 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                    {clients.length === 0 ? (
                      <EmptyState title="No clients" description="Add your first client to start tracking history and rebookings." />
                    ) : null}
                  </div>
                </div>
              </div>
            )}

            {/* CALENDAR ------------------------------------------------ */}
            {section === "calendar" && (
              <div className="px-6 py-10 lg:px-10">
                <PageHeader
                  eyebrow="Schedule"
                  title="Calendar availability"
                  description="Connect Google Calendar, view availability, and sync appointments."
                />
                <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
                  {/* Google Calendar */}
                  <div className="rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-6">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-[var(--atelier-accent-soft)]">
                        <CalendarRange className="size-4 text-[var(--atelier-ink)]" />
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">Integration</p>
                        <p className="font-display text-lg font-medium">Google Calendar</p>
                      </div>
                    </div>
                    <div className="mt-5 space-y-3">
                      <div className="rounded-xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] p-4">
                        <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--atelier-faint)]">Status</p>
                        <p className="mt-1 font-mono text-sm text-[var(--atelier-fg)]">
                          {gcal?.status ?? "disconnected"}
                        </p>
                        {gcal?.calendarId ? (
                          <p className="mt-1 text-xs text-[var(--atelier-muted)]">
                            Active calendar: {gcal.calendarName ?? gcal.calendarId}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex gap-2">
                        <input
                          value={calendarIdInput}
                          onChange={(e) => setCalendarIdInput(e.target.value)}
                          placeholder="primary or calendar@group.calendar.google.com"
                          className="flex-1 rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none transition focus:border-[var(--atelier-accent)]"
                        />
                        <button
                          onClick={handleConnectCalendar}
                          disabled={busyAction !== null}
                          className="rounded-full bg-[var(--atelier-ink)] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--atelier-bg)] transition hover:bg-[var(--atelier-fg)] disabled:opacity-50"
                        >
                          Connect
                        </button>
                      </div>
                    </div>
                    <div className="mt-6 border-t border-[var(--atelier-border)] pt-5">
                      <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">Business hours</p>
                      <ul className="mt-3 divide-y divide-[var(--atelier-line)]">
                        {salon?.scheduleSettings.businessHours.map((bh) => (
                          <li key={bh.day} className="flex items-center justify-between py-2 text-sm">
                            <span className="text-[var(--atelier-fg)]">{bh.day}</span>
                            <span className="font-mono text-xs text-[var(--atelier-muted)]">
                              {bh.closed ? "Closed" : `${bh.start}–${bh.end}`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Reminder queue */}
                  <div className="rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-6">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-[var(--atelier-sage)]/15">
                        <Bell className="size-4 text-[var(--atelier-sage)]" />
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">Outbound</p>
                        <p className="font-display text-lg font-medium">Reminder queue</p>
                      </div>
                    </div>
                    <div className="mt-5 flex items-end gap-6">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--atelier-faint)]">Total</p>
                        <p className="font-display text-3xl font-light">{(data?.reminders ?? []).length}</p>
                      </div>
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--atelier-faint)]">Queued</p>
                        <p className="font-display text-3xl font-light">{(data?.reminders ?? []).filter((r) => r.status === "queued").length}</p>
                      </div>
                    </div>
                    <div className="mt-5 space-y-2">
                      {(data?.reminders ?? []).slice(0, 5).map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] p-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--atelier-fg)]">
                              {r.reminderType} · {r.recipientType}
                            </p>
                            <p className="truncate text-xs text-[var(--atelier-muted)]">
                              {r.recipientEmail || r.recipientPhone}
                            </p>
                          </div>
                          <Pill tone={r.status === "queued" ? "warning" : r.status === "sent" ? "success" : "neutral"}>
                            {r.status}
                          </Pill>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => callApi("/api/reminders/send", "POST")}
                      disabled={busyAction !== null}
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] py-2.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--atelier-fg)] transition hover:bg-[var(--atelier-surface)] disabled:opacity-50"
                    >
                      <Send className="size-3" /> Send due reminders
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SERVICES ----------------------------------------------- */}
            {section === "services" && (
              <div className="px-6 py-10 lg:px-10">
                <PageHeader
                  eyebrow="Menu"
                  title="Service / menu editor"
                  description="Add, edit, and remove services. Services appear on the public booking page."
                  count={services.filter((s) => s.active).length}
                  action={
                    <button
                      onClick={() => {
                        setServiceForm(blankService);
                        setServiceModalOpen(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--atelier-ink)] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--atelier-bg)] transition hover:bg-[var(--atelier-fg)]"
                    >
                      <Plus className="size-3.5" /> Add service
                    </button>
                  }
                />
                <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {services.map((svc, i) => (
                    <article
                      key={svc.id}
                      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-6 transition hover:border-[var(--atelier-accent)]/30 hover:shadow-[0_8px_30px_rgba(31,24,18,0.06)] anim-fade-up stagger-${(i % 5) + 1} ${!svc.active ? "opacity-60" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--atelier-faint)]">
                          {svc.category}
                        </p>
                        {!svc.active ? (
                          <span className="rounded-full border border-[var(--atelier-rose)]/30 px-2 py-0.5 text-[9px] uppercase tracking-[0.2em] text-[var(--atelier-rose)]">
                            Inactive
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-3 font-display text-2xl font-light tracking-[-0.02em] text-[var(--atelier-fg)]">
                        {svc.name}
                      </h3>
                      <p className="mt-2 text-sm leading-5 text-[var(--atelier-muted)]">{svc.description}</p>
                      <div className="mt-auto flex items-end justify-between pt-6">
                        <div>
                          <p className="font-display text-3xl font-light text-[var(--atelier-fg)]">
                            {compactCurrency.format(svc.price)}
                          </p>
                          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--atelier-faint)]">
                            {svc.durationMinutes} min · deposit {compactCurrency.format(svc.depositAmount)}
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleServiceEdit(svc)}
                            disabled={busyAction !== null}
                            className="rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-3 py-1.5 text-xs text-[var(--atelier-fg)] transition hover:bg-[var(--atelier-surface)] disabled:opacity-50"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleServiceDelete(svc)}
                            disabled={busyAction !== null}
                            className="rounded-full border border-[var(--atelier-rose)]/30 px-3 py-1.5 text-xs text-[var(--atelier-rose)] transition hover:bg-[var(--atelier-rose)]/5 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                  {services.length === 0 ? (
                    <EmptyState title="No services" description="Add your first service to start accepting requests." />
                  ) : null}
                </div>
              </div>
            )}

            {/* REPORTS ------------------------------------------------- */}
            {section === "reports" && (
              <div className="px-6 py-10 lg:px-10">
                <PageHeader
                  eyebrow="Insights"
                  title="Reports and forecasting"
                  description="Monthly income, traffic, and conversion rate for Studio 23."
                />
                {forecast ? (
                  <div className="mt-8 space-y-px">
                    {/* Top metrics row */}
                    <div className="grid gap-px border border-[var(--atelier-border)] bg-[var(--atelier-line)] lg:grid-cols-4">
                      <MetricBlock label="Projected revenue" value={compactCurrency.format(forecast.projectedMonthlyRevenue)} accent="sage" />
                      <MetricBlock label="Gross revenue" value={compactCurrency.format(forecast.estimatedGrossRevenue)} />
                      <MetricBlock label="Avg service price" value={compactCurrency.format(forecast.averageServicePrice)} />
                      <MetricBlock label="Conversion" value={traffic ? `${Math.round(traffic.conversionRate * 100)}%` : "—"} accent="accent" />
                    </div>
                    {/* Revenue by service */}
                    <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
                      <div className="rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-6">
                        <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">Revenue by service</p>
                        <div className="mt-5 space-y-4">
                          {forecast.revenueByService.map((r, i) => {
                            const max = Math.max(...forecast.revenueByService.map((x) => x.revenue));
                            const pct = (r.revenue / max) * 100;
                            return (
                              <div key={r.serviceId} className={`anim-fade-up stagger-${i + 1}`}>
                                <div className="flex items-end justify-between">
                                  <p className="text-sm font-medium text-[var(--atelier-fg)]">{r.serviceName}</p>
                                  <p className="font-display text-lg font-light text-[var(--atelier-fg)]">
                                    {compactCurrency.format(r.revenue)}
                                  </p>
                                </div>
                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--atelier-surface)]">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-[var(--atelier-accent)] to-[var(--atelier-sage)] transition-all duration-1000"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      <div className="rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-6">
                        <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">Week over week</p>
                        <div className="mt-5 flex h-40 items-end gap-2">
                          {forecast.revenueByWeek.map((w, i) => {
                            const max = Math.max(...forecast.revenueByWeek.map((x) => x.revenue));
                            const h = (w.revenue / max) * 100;
                            return (
                              <div key={w.label} className="flex flex-1 flex-col items-center gap-2">
                                <div className="flex h-full w-full items-end">
                                  <div
                                    className={`w-full rounded-t-md bg-[var(--atelier-accent)]/80 transition-all duration-1000 anim-grow-up stagger-${i + 1}`}
                                    style={{ height: `${h}%` }}
                                  />
                                </div>
                                <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-[var(--atelier-faint)]">
                                  {w.label}
                                </p>
                                <p className="font-display text-xs font-medium text-[var(--atelier-fg)]">
                                  {compactCurrency.format(w.revenue)}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* SETTINGS ------------------------------------------------ */}
            {section === "settings" && (
              <div className="px-6 py-10 lg:px-10">
                <PageHeader
                  eyebrow="Identity"
                  title="Studio settings"
                  description="Update salon identity, booking mode, and policies."
                  action={
                    <button
                      onClick={openSettingsModal}
                      className="inline-flex items-center gap-2 rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--atelier-fg)] transition hover:bg-[var(--atelier-surface)]"
                    >
                      Edit settings
                    </button>
                  }
                />
                {salon ? (
                  <div className="mt-8 space-y-6">
                    <BookingSharePanel
                      salonName={salon.name}
                      bookingSlug={salon.bookingPageSlug}
                      onToast={(message, type) => show(message, type ?? "success")}
                    />
                    <section className="rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-5">
                      <h2 className="font-display text-lg font-medium">Manual deposit link</h2>
                      <p className="mt-2 text-sm text-[var(--atelier-muted)]">
                        Paste your Venmo, Zelle, Cash App, or payment link. Clients see it after booking; mark deposits paid from Requests.
                      </p>
                      <div className="mt-4 space-y-3">
                        <input
                          value={paymentUrl}
                          onChange={(e) => setPaymentUrl(e.target.value)}
                          placeholder="https://venmo.com/..."
                          className="w-full rounded-xl border border-[var(--atelier-border)] bg-[var(--atelier-bg)] px-3 py-2 text-sm"
                        />
                        <textarea
                          value={paymentInstructions}
                          onChange={(e) => setPaymentInstructions(e.target.value)}
                          rows={3}
                          placeholder="Include your $handle and deposit amount instructions"
                          className="w-full rounded-xl border border-[var(--atelier-border)] bg-[var(--atelier-bg)] px-3 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void callApi("/api/settings/payments", "POST", {
                              manualPaymentUrl: paymentUrl,
                              manualPaymentInstructions: paymentInstructions,
                            }).then(() => {
                              show("Payment settings saved.", "success");
                              void reload();
                            })
                          }
                          className="rounded-xl bg-[var(--atelier-ink)] px-4 py-2 text-sm text-[var(--atelier-bg)]"
                        >
                          Save payment link
                        </button>
                      </div>
                    </section>
                  </div>
                ) : null}
                <div className="mt-8 grid gap-6 lg:grid-cols-2">
                  <div className="rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-6">
                    <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">Salon identity</p>
                    <p className="mt-3 font-display text-2xl font-light tracking-[-0.02em] text-[var(--atelier-fg)]">
                      {salon?.name ?? "—"}
                    </p>
                    <div className="mt-3 space-y-1.5 text-sm text-[var(--atelier-muted)]">
                      <p>{salon?.address ?? ""}</p>
                      <p>{salon?.phone ?? ""} · {salon?.email ?? ""}</p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-6">
                    <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">Availability rules</p>
                    <div className="mt-3 grid grid-cols-2 gap-4">
                      <div>
                        <p className="font-display text-2xl font-light text-[var(--atelier-fg)]">
                          {salon?.scheduleSettings.minimumNoticeHours ?? 0}<span className="ml-1 text-sm text-[var(--atelier-muted)]">hr</span>
                        </p>
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--atelier-faint)]">Notice</p>
                      </div>
                      <div>
                        <p className="font-display text-2xl font-light text-[var(--atelier-fg)]">
                          {salon?.scheduleSettings.maximumBookingWindowDays ?? 0}<span className="ml-1 text-sm text-[var(--atelier-muted)]">d</span>
                        </p>
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--atelier-faint)]">Window</p>
                      </div>
                      <div>
                        <p className="font-display text-2xl font-light text-[var(--atelier-fg)]">
                          {salon?.scheduleSettings.bufferMinutes ?? 0}<span className="ml-1 text-sm text-[var(--atelier-muted)]">min</span>
                        </p>
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--atelier-faint)]">Buffer</p>
                      </div>
                      <div>
                        <p className="font-display text-2xl font-light capitalize text-[var(--atelier-fg)]">
                          {salon?.bookingMode ?? "—"}
                        </p>
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--atelier-faint)]">Mode</p>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-6 lg:col-span-2">
                    <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">Policies</p>
                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      {[
                        { title: "Cancellation", body: policies?.cancellationPolicy },
                        { title: "Reschedule", body: policies?.reschedulePolicy },
                        { title: "No-show", body: policies?.noShowPolicy },
                        { title: "Preparation", body: policies?.prepPolicy },
                      ].map((p, i) => (
                        <div
                          key={p.title}
                          className={`rounded-xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] p-4 anim-fade-up stagger-${i + 1}`}
                        >
                          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--atelier-accent)]">{p.title}</p>
                          <p className="mt-2 text-sm leading-6 text-[var(--atelier-fg)]/85">{p.body}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* INTEGRATIONS -------------------------------------------- */}
            {section === "integrations" && (
              <div className="px-6 py-10 lg:px-10">
                <PageHeader
                  eyebrow="Connections"
                  title="Integrations and templates"
                  description="Manage Google Calendar, Google Sheets, Gmail templates, and message sends."
                />
                <div className="mt-8 grid gap-6 lg:grid-cols-2">
                  {/* Google Sheets */}
                  <div className="rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-6">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-[var(--atelier-accent-soft)]">
                        <Table2 className="size-4 text-[var(--atelier-ink)]" />
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">Sync target</p>
                        <p className="font-display text-lg font-medium">Google Sheets</p>
                      </div>
                    </div>
                    <p className="mt-4 font-mono text-sm text-[var(--atelier-fg)]">
                      {gsheets?.status ?? "disconnected"}
                    </p>
                    <p className="mt-1 text-xs text-[var(--atelier-muted)]">
                      {gsheets?.spreadsheetId ? `Spreadsheet ${gsheets.spreadsheetId}` : "Not linked"}
                    </p>
                    <input
                      value={spreadsheetIdInput}
                      onChange={(e) => setSpreadsheetIdInput(e.target.value)}
                      placeholder="Google Sheets ID"
                      className="mt-4 w-full rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm outline-none focus:border-[var(--atelier-accent)]"
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        onClick={handleConnectSheets}
                        disabled={busyAction !== null}
                        className="rounded-full bg-[var(--atelier-ink)] px-4 py-2 text-xs font-medium uppercase tracking-[0.18em] text-[var(--atelier-bg)] transition hover:bg-[var(--atelier-fg)] disabled:opacity-50"
                      >
                        Connect
                      </button>
                      <button
                        onClick={() => handleSyncSheets("clients")}
                        disabled={busyAction !== null}
                        className="rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-3 py-2 text-xs text-[var(--atelier-fg)] transition hover:bg-[var(--atelier-surface)] disabled:opacity-50"
                      >
                        Sync clients
                      </button>
                      <button
                        onClick={() => handleSyncSheets("appointments")}
                        disabled={busyAction !== null}
                        className="rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-3 py-2 text-xs text-[var(--atelier-fg)] transition hover:bg-[var(--atelier-surface)] disabled:opacity-50"
                      >
                        Sync appointments
                      </button>
                      <button
                        onClick={() => handleSyncSheets("forecast")}
                        disabled={busyAction !== null}
                        className="rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] px-3 py-2 text-xs text-[var(--atelier-fg)] transition hover:bg-[var(--atelier-surface)] disabled:opacity-50"
                      >
                        Sync forecast
                      </button>
                    </div>
                  </div>

                  {/* Templates */}
                  <div className="rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-6">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-[var(--atelier-sage)]/15">
                        <Mail className="size-4 text-[var(--atelier-sage)]" />
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">Outbound voice</p>
                        <p className="font-display text-lg font-medium">Message templates</p>
                      </div>
                    </div>
                    <p className="mt-4 text-sm text-[var(--atelier-muted)]">{templates.length} editable templates</p>
                    <div className="mt-4 space-y-3">
                      <select
                        value={selectedTemplateId}
                        onChange={(e) => {
                          const t = templates.find((tt) => tt.id === e.target.value);
                          if (t) {
                            setSelectedTemplateId(t.id);
                            setTemplateSubject(t.subject);
                            setTemplateBody(t.body);
                            setTestEmailSubject(t.subject);
                            setTestEmailBody(t.body);
                          }
                        }}
                        className="w-full appearance-none rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]"
                      >
                        {templates.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.type}
                          </option>
                        ))}
                      </select>
                      <input
                        value={templateSubject}
                        onChange={(e) => setTemplateSubject(e.target.value)}
                        className="w-full rounded-xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm outline-none focus:border-[var(--atelier-accent)]"
                        placeholder="Subject"
                      />
                      <textarea
                        value={templateBody}
                        onChange={(e) => setTemplateBody(e.target.value)}
                        rows={4}
                        className="w-full rounded-xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm leading-6 outline-none focus:border-[var(--atelier-accent)]"
                        placeholder="Body"
                      />
                      <button
                        onClick={handleSaveTemplate}
                        disabled={busyAction !== null}
                        className="rounded-full bg-[var(--atelier-ink)] px-4 py-2 text-xs font-medium uppercase tracking-[0.18em] text-[var(--atelier-bg)] transition hover:bg-[var(--atelier-fg)] disabled:opacity-50"
                      >
                        Save template
                      </button>
                    </div>
                  </div>

                  {/* Test email */}
                  <div className="rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-6 lg:col-span-2">
                    <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--atelier-faint)]">Test send</p>
                    <p className="mt-2 font-display text-lg font-medium">Send a test email</p>
                    <p className="mt-1 text-sm text-[var(--atelier-muted)]">
                      Sends a mock message through the Gmail template engine.
                    </p>
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <input
                        value={testEmailTo}
                        onChange={(e) => setTestEmailTo(e.target.value)}
                        placeholder="Recipient email"
                        className="rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm outline-none focus:border-[var(--atelier-accent)]"
                      />
                      <input
                        value={testEmailSubject}
                        onChange={(e) => setTestEmailSubject(e.target.value)}
                        placeholder="Subject"
                        className="rounded-full border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm outline-none focus:border-[var(--atelier-accent)]"
                      />
                    </div>
                    <textarea
                      value={testEmailBody}
                      onChange={(e) => setTestEmailBody(e.target.value)}
                      rows={3}
                      className="mt-3 w-full rounded-xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm leading-6 outline-none focus:border-[var(--atelier-accent)]"
                      placeholder="Body"
                    />
                    <button
                      onClick={handleSendTestEmail}
                      disabled={busyAction !== null}
                      className="mt-3 rounded-full bg-[var(--atelier-ink)] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--atelier-bg)] transition hover:bg-[var(--atelier-fg)] disabled:opacity-50"
                    >
                      <Send className="mr-2 inline size-3" /> Send test
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Sign-off block */}
            <section className="border-t border-[var(--atelier-border)] px-6 py-10 lg:px-10">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--atelier-faint)]">Powered by SapLync</p>
                  <p className="mt-2 max-w-md font-display text-xl font-light leading-relaxed text-[var(--atelier-fg)]">
                    Built as the studio&rsquo;s quiet back office. Every interaction here is one less thing on D&rsquo;Andra&rsquo;s chair.
                  </p>
                </div>
                <a
                  href="/studio-23"
                  className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[var(--atelier-accent)] transition hover:gap-3"
                >
                  View public site <ArrowUpRight className="size-3.5" />
                </a>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* ===== Modals ===== */}
      {/* ===== Modals ===== */}
      <Modal open={serviceModalOpen} onClose={() => setServiceModalOpen(false)} title={serviceForm.id ? "Edit service" : "Add service"}>
        <div className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Name</span>
              <input value={serviceForm.name} onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Category</span>
              <input value={serviceForm.category} onChange={(e) => setServiceForm({ ...serviceForm, category: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
            </label>
            <label className="block md:col-span-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Description</span>
              <textarea value={serviceForm.description} onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })} rows={2} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Price (USD)</span>
              <input type="number" value={serviceForm.price} onChange={(e) => setServiceForm({ ...serviceForm, price: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Deposit</span>
              <input type="number" value={serviceForm.depositAmount} onChange={(e) => setServiceForm({ ...serviceForm, depositAmount: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Duration (min)</span>
              <input type="number" value={serviceForm.durationMinutes} onChange={(e) => setServiceForm({ ...serviceForm, durationMinutes: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Buffer (min)</span>
              <input type="number" value={serviceForm.bufferMinutes} onChange={(e) => setServiceForm({ ...serviceForm, bufferMinutes: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
            </label>
            <label className="block md:col-span-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Prep instructions</span>
              <textarea value={serviceForm.prepInstructions} onChange={(e) => setServiceForm({ ...serviceForm, prepInstructions: e.target.value })} rows={2} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
            </label>
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input type="checkbox" checked={serviceForm.consultationRequired} onChange={(e) => setServiceForm({ ...serviceForm, consultationRequired: e.target.checked })} className="size-4 rounded border-[var(--atelier-border)] accent-[var(--atelier-accent)]" />
              Consultation required
            </label>
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input type="checkbox" checked={serviceForm.onlineBookingEnabled} onChange={(e) => setServiceForm({ ...serviceForm, onlineBookingEnabled: e.target.checked })} className="size-4 rounded border-[var(--atelier-border)] accent-[var(--atelier-accent)]" />
              Online booking enabled
            </label>
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input type="checkbox" checked={serviceForm.active} onChange={(e) => setServiceForm({ ...serviceForm, active: e.target.checked })} className="size-4 rounded border-[var(--atelier-border)] accent-[var(--atelier-accent)]" />
              Active (visible on booking page)
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setServiceModalOpen(false)} className="rounded-full border border-[var(--atelier-border)] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--atelier-fg)]">
              Cancel
            </button>
            <button onClick={handleServiceSave} disabled={busyAction !== null} className="rounded-full bg-[var(--atelier-ink)] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--atelier-bg)] disabled:opacity-50">
              Save
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={clientModalOpen} onClose={() => setClientModalOpen(false)} title={clientForm.id ? "Edit client" : "Add client"}>
        <div className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">First name</span>
              <input value={clientForm.firstName} onChange={(e) => setClientForm({ ...clientForm, firstName: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Last name</span>
              <input value={clientForm.lastName} onChange={(e) => setClientForm({ ...clientForm, lastName: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Email</span>
              <input type="email" value={clientForm.email} onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Phone</span>
              <input value={clientForm.phone} onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">New or returning</span>
              <select value={clientForm.newOrReturning} onChange={(e) => setClientForm({ ...clientForm, newOrReturning: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]">
                <option>New</option>
                <option>Returning</option>
                <option>Referral</option>
              </select>
            </label>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Rebooking status</span>
              <select value={clientForm.rebookingStatus} onChange={(e) => setClientForm({ ...clientForm, rebookingStatus: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]">
                <option>New lead</option>
                <option>Active</option>
                <option>Due soon</option>
                <option>Inactive</option>
              </select>
            </label>
            <label className="block md:col-span-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Notes</span>
              <textarea value={clientForm.notes} onChange={(e) => setClientForm({ ...clientForm, notes: e.target.value })} rows={2} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
            </label>
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input type="checkbox" checked={clientForm.consentToMessages} onChange={(e) => setClientForm({ ...clientForm, consentToMessages: e.target.checked })} className="size-4 rounded border-[var(--atelier-border)] accent-[var(--atelier-accent)]" />
              Client consented to receive messages
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setClientModalOpen(false)} className="rounded-full border border-[var(--atelier-border)] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--atelier-fg)]">
              Cancel
            </button>
            <button onClick={handleClientSave} disabled={busyAction !== null} className="rounded-full bg-[var(--atelier-ink)] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--atelier-bg)] disabled:opacity-50">
              Save
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={settingsModalOpen} onClose={() => setSettingsModalOpen(false)} title="Studio settings">
        {salonForm ? (
          <div className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Salon name</span>
                <input value={salonForm.name} onChange={(e) => setSalonForm({ ...salonForm, name: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Email</span>
                <input value={salonForm.email} onChange={(e) => setSalonForm({ ...salonForm, email: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Phone</span>
                <input value={salonForm.phone} onChange={(e) => setSalonForm({ ...salonForm, phone: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Address</span>
                <input value={salonForm.address} onChange={(e) => setSalonForm({ ...salonForm, address: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <p className="md:col-span-2 pt-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--atelier-muted)]">
                Public booking page
              </p>
              <label className="block md:col-span-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Headline</span>
                <input value={salonForm.headline} onChange={(e) => setSalonForm({ ...salonForm, headline: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block md:col-span-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Tagline (hero intro)</span>
                <textarea value={salonForm.tagline} onChange={(e) => setSalonForm({ ...salonForm, tagline: e.target.value })} rows={2} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block md:col-span-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">About</span>
                <textarea value={salonForm.about} onChange={(e) => setSalonForm({ ...salonForm, about: e.target.value })} rows={4} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Stylist name</span>
                <input value={salonForm.stylistName} onChange={(e) => setSalonForm({ ...salonForm, stylistName: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Stylist title</span>
                <input value={salonForm.stylistTitle} onChange={(e) => setSalonForm({ ...salonForm, stylistTitle: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block md:col-span-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Location note (suite / building)</span>
                <input value={salonForm.locationNote} onChange={(e) => setSalonForm({ ...salonForm, locationNote: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Booking mode</span>
                <select value={salonForm.bookingMode} onChange={(e) => setSalonForm({ ...salonForm, bookingMode: e.target.value as "request" | "direct" })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]">
                  <option value="request">Booking request (recommended)</option>
                  <option value="direct">Direct booking</option>
                </select>
              </label>
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Minimum notice (hours)</span>
                <input type="number" value={salonForm.minimumNoticeHours} onChange={(e) => setSalonForm({ ...salonForm, minimumNoticeHours: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Max booking window (days)</span>
                <input type="number" value={salonForm.maximumBookingWindowDays} onChange={(e) => setSalonForm({ ...salonForm, maximumBookingWindowDays: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Buffer (minutes)</span>
                <input type="number" value={salonForm.bufferMinutes} onChange={(e) => setSalonForm({ ...salonForm, bufferMinutes: e.target.value })} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block md:col-span-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Cancellation policy</span>
                <textarea value={salonForm.cancellationPolicy} onChange={(e) => setSalonForm({ ...salonForm, cancellationPolicy: e.target.value })} rows={2} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block md:col-span-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Reschedule policy</span>
                <textarea value={salonForm.reschedulePolicy} onChange={(e) => setSalonForm({ ...salonForm, reschedulePolicy: e.target.value })} rows={2} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block md:col-span-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">No-show policy</span>
                <textarea value={salonForm.noShowPolicy} onChange={(e) => setSalonForm({ ...salonForm, noShowPolicy: e.target.value })} rows={2} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
              <label className="block md:col-span-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--atelier-faint)]">Prep policy</span>
                <textarea value={salonForm.prepPolicy} onChange={(e) => setSalonForm({ ...salonForm, prepPolicy: e.target.value })} rows={2} className="mt-1 w-full rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-surface)] px-4 py-2.5 text-sm text-[var(--atelier-fg)] outline-none focus:border-[var(--atelier-accent)]" />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setSettingsModalOpen(false)} className="rounded-full border border-[var(--atelier-border)] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--atelier-fg)]">
                Cancel
              </button>
              <button onClick={handleSaveSettings} disabled={busyAction !== null} className="rounded-full bg-[var(--atelier-ink)] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--atelier-bg)] disabled:opacity-50">
                Save
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </main>
  );
}
