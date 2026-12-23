import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { demoAvailability, publicBookingData } from "@/lib/studio23-data";
import {
  FRESHA_REVIEWS_SUMMARY,
  PUBLIC_SERVICE_CATEGORIES,
  formatPublicServicePrice,
  verifiedFreshaReviews,
} from "@/lib/studio23-public-catalog";
import type { BookingRequestInput } from "@/lib/studio23-types";
import { fetchJson } from "@/lib/studio23-api";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Flower2,
  Instagram,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  PhoneCall,
  Mail,
  Scissors,
  Wind,
  Hand,
  Leaf,
  Star,
  ArrowUpRight,
  Menu,
  X,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Atelier theme — Maison Studio 23                                  */
/* ------------------------------------------------------------------ */

const THEME = {
  bg: "#f3ece1",
  bgDeep: "#e8dfd0",
  surface: "#fbf6ec",
  surfaceAlt: "#efe6d4",
  ink: "#1d1611",
  inkSoft: "#3b2f25",
  muted: "#6b5a47",
  mutedSoft: "#8a7763",
  brass: "#a87a3d",
  brassBright: "#c89758",
  brassSoft: "#e0c79a",
  sage: "#6f7a5e",
  rose: "#b6735a",
  border: "rgba(29,22,17,0.12)",
  borderStrong: "rgba(29,22,17,0.22)",
  shadow: "0 24px 60px -28px rgba(29,22,17,0.30)",
  shadowSoft: "0 12px 32px -16px rgba(29,22,17,0.18)",
};

/* ------------------------------------------------------------------ */
/*  Reveal animations — words, lines, blocks                          */
/* ------------------------------------------------------------------ */

function useInView<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

function AnimatedWords({
  text,
  delay = 0,
  className = "",
  wordClassName = "",
  stagger = 0.05,
}: {
  text: string;
  delay?: number;
  className?: string;
  wordClassName?: string;
  stagger?: number;
}) {
  const words = useMemo(() => text.split(" "), [text]);
  return (
    <span className={className}>
      {words.map((word, i) => (
        <span
          key={i}
          className="inline-block overflow-hidden align-baseline"
          style={{ marginRight: "0.28em" }}
        >
          <span
            className={`inline-block opacity-0 will-change-transform ${wordClassName}`}
            style={{
              transform: "translateY(110%)",
              animation: `wordRise 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) ${delay + i * stagger}s forwards`,
            }}
          >
            {word}
          </span>
        </span>
      ))}
    </span>
  );
}

function AnimatedLines({
  text,
  className = "",
  lineClassName = "",
  delay = 0,
}: {
  text: string;
  className?: string;
  lineClassName?: string;
  delay?: number;
}) {
  const lines = useMemo(() => text.split("\n"), [text]);
  return (
    <span className={className}>
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden">
          <span
            className={`block opacity-0 will-change-transform ${lineClassName}`}
            style={{
              transform: "translateY(100%)",
              animation: `lineRise 1s cubic-bezier(0.2, 0.7, 0.2, 1) ${delay + i * 0.12}s forwards`,
            }}
          >
            {line}
          </span>
        </span>
      ))}
    </span>
  );
}

function RevealBlock({
  children,
  delay = 0,
  className = "",
  y = 32,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? "translateY(0)" : `translateY(${y}px)`,
        transition: `opacity 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) ${delay}s, transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) ${delay}s`,
      }}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Floating ornament — gold dust                                     */
/* ------------------------------------------------------------------ */

function GoldFlakes() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: 22 }).map((_, i) => (
        <span
          key={i}
          className="absolute block rounded-full"
          style={{
            left: `${(i * 37) % 100}%`,
            top: `${(i * 53) % 100}%`,
            width: `${(i % 3) + 2}px`,
            height: `${(i % 3) + 2}px`,
            background: i % 2 === 0 ? THEME.brassBright : THEME.brassSoft,
            opacity: 0.0,
            filter: "blur(0.3px)",
            animation: `flakeRise ${9 + (i % 5)}s linear ${(i % 7) * 1.3}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Temple card — architectural service card                           */
/* ------------------------------------------------------------------ */

function TempleCard({
  service,
  index,
  selected,
  onSelect,
}: {
  service: (typeof publicBookingData.services)[number];
  index: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const ICONS = [Scissors, Wind, Hand, Leaf, Flower2, Sparkles];
  const Icon = ICONS[index % ICONS.length];

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group relative isolate flex w-full flex-col items-stretch text-left transition-transform duration-700 will-change-transform hover:-translate-y-1.5"
      style={{
        animation: `templeFloat 6s ease-in-out ${index * 0.4}s infinite`,
      }}
    >
      {/* Pediment / roof line */}
      <div className="relative mx-auto h-7 w-[78%]">
        <svg
          viewBox="0 0 200 28"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
        >
          <path
            d="M0,28 L100,2 L200,28 Z"
            fill={selected ? THEME.brass : THEME.ink}
            opacity={selected ? 1 : 0.92}
          />
          <path
            d="M0,28 L100,2 L200,28 Z"
            fill="none"
            stroke={THEME.brassBright}
            strokeWidth="0.6"
            opacity="0.6"
          />
        </svg>
        <div
          className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full"
          style={{ background: THEME.brassBright, boxShadow: "0 0 12px rgba(200,151,88,0.7)" }}
        />
      </div>

      {/* Capital — top frieze band */}
      <div
        className="relative mx-auto flex h-3 w-[86%] items-center justify-between px-3"
        style={{
          background: selected ? THEME.ink : THEME.inkSoft,
        }}
      >
        <span className="h-1 w-1 rounded-full" style={{ background: THEME.brassBright }} />
        <span className="h-1 w-1 rounded-full" style={{ background: THEME.brassBright }} />
        <span className="h-1 w-1 rounded-full" style={{ background: THEME.brassBright }} />
        <span className="h-1 w-1 rounded-full" style={{ background: THEME.brassBright }} />
        <span className="h-1 w-1 rounded-full" style={{ background: THEME.brassBright }} />
      </div>

      {/* Columns */}
      <div className="relative mx-auto flex w-[86%] items-stretch">
        <div
          className="w-2 shrink-0"
          style={{
            background: `repeating-linear-gradient(180deg, ${THEME.surface} 0 8px, ${THEME.ink} 8px 9px)`,
          }}
        />
        <div
          className="w-2 shrink-0"
          style={{
            background: `repeating-linear-gradient(180deg, ${THEME.surface} 0 8px, ${THEME.ink} 8px 9px)`,
          }}
        />
        <div className="flex-1 px-5 py-7" style={{ background: THEME.surface }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p
                className="text-[10px] font-medium uppercase tracking-[0.32em]"
                style={{ color: THEME.brass }}
              >
                {service.category}
              </p>
              <h3
                className="mt-3 font-display text-2xl leading-[1.05]"
                style={{ color: THEME.ink, fontFamily: "'Fraunces', Georgia, serif" }}
              >
                {service.name}
              </h3>
            </div>
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform duration-700 group-hover:rotate-12"
              style={{
                background: selected ? THEME.brass : THEME.surfaceAlt,
                color: selected ? THEME.surface : THEME.ink,
                border: `1px solid ${THEME.border}`,
              }}
            >
              <Icon className="h-4 w-4" />
            </div>
          </div>
          <p
            className="mt-4 text-sm leading-[1.65]"
            style={{ color: THEME.muted }}
          >
            {service.description}
          </p>

          <div className="mt-6 flex items-end justify-between border-t pt-5" style={{ borderColor: THEME.border }}>
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: THEME.mutedSoft }}>
                Investment
              </p>
              <p
                className="mt-1 font-display text-3xl leading-none"
                style={{ color: THEME.ink, fontFamily: "'Fraunces', Georgia, serif" }}
              >
                {formatPublicServicePrice(service.price)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: THEME.mutedSoft }}>
                Duration
              </p>
              <p
                className="mt-1 font-mono text-base"
                style={{ color: THEME.ink }}
              >
                {service.durationMinutes} min
              </p>
            </div>
          </div>
        </div>
        <div
          className="w-2 shrink-0"
          style={{
            background: `repeating-linear-gradient(180deg, ${THEME.surface} 0 8px, ${THEME.ink} 8px 9px)`,
          }}
        />
        <div
          className="w-2 shrink-0"
          style={{
            background: `repeating-linear-gradient(180deg, ${THEME.surface} 0 8px, ${THEME.ink} 8px 9px)`,
          }}
        />
      </div>

      {/* Base / stylobate */}
      <div
        className="relative mx-auto h-2 w-[92%]"
        style={{ background: THEME.ink, opacity: 0.92 }}
      />
      <div
        className="relative mx-auto h-1.5 w-[100%] rounded-b-sm"
        style={{ background: THEME.ink }}
      />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Form helpers                                                      */
/* ------------------------------------------------------------------ */

const defaultForm: BookingRequestInput = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  newOrReturning: "New client",
  serviceId: publicBookingData.services[0]?.id ?? "",
  preferredDate: new Date().toISOString().slice(0, 10),
  preferredTime: "10:00",
  serviceNotes: "",
  allergies: "",
  consentToReminders: true,
  policyAcknowledged: false,
};

function Field({
  label,
  children,
  helperText,
}: {
  label: string;
  children: React.ReactNode;
  helperText?: string;
}) {
  return (
    <label className="block">
      <span
        className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.32em]"
        style={{ color: THEME.muted }}
      >
        {label}
      </span>
      {children}
      {helperText ? (
        <span className="mt-1.5 block text-xs" style={{ color: THEME.mutedSoft }}>
          {helperText}
        </span>
      ) : null}
    </label>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "rgba(255,255,255,0.6)",
  border: `1px solid ${THEME.border}`,
  borderRadius: 4,
  padding: "14px 16px",
  color: THEME.ink,
  fontSize: 15,
  outline: "none",
  transition: "border-color 0.3s ease, background 0.3s ease",
};

/* ------------------------------------------------------------------ */
/*  Main page                                                         */
/* ------------------------------------------------------------------ */

export default function Studio23PublicPage() {
  const [form, setForm] = useState(defaultForm);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [requestId, setRequestId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [serviceCategory, setServiceCategory] = useState<string>("All");

  const salon = publicBookingData.salon;
  const salonPhoneDisplay = salon.phone;
  const salonInstagramHandle = "@dandraa4";

  const filteredServices = useMemo(() => {
    if (serviceCategory === "All") return publicBookingData.services;
    return publicBookingData.services.filter((item) => item.category === serviceCategory);
  }, [serviceCategory]);

  const servicesByCategory = useMemo(() => {
    const map = new Map<string, (typeof publicBookingData.services)[number][]>();
    for (const category of PUBLIC_SERVICE_CATEGORIES) {
      map.set(
        category,
        publicBookingData.services.filter((item) => item.category === category)
      );
    }
    return map;
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const service = useMemo(
    () => publicBookingData.services.find((item) => item.id === form.serviceId),
    [form.serviceId]
  );
  const heroImages = publicBookingData.gallery.slice(0, 3);

  const submitRequest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    try {
      const result = await fetchJson<{ ok: boolean; requestId: string; mode: string }>(
        "/api/booking/request",
        {
          method: "POST",
          body: JSON.stringify(form),
        }
      );
      setRequestId(result.requestId);
      setMessage(
        "Your Studio 23 appointment request has been received. D'Andra will review your request and follow up with confirmation."
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to submit request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main
      className="relative min-h-screen overflow-x-hidden"
      style={{
        background: THEME.bg,
        color: THEME.ink,
        fontFamily: "'Geist', 'Inter', system-ui, sans-serif",
      }}
    >
      {/* Global keyframes injected as style tag */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT@9..144,300..900,0..100&family=Geist:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');

        @keyframes wordRise {
          0% { transform: translateY(110%); translate: none; opacity: 0; }
          60% { opacity: 1; }
          100% { transform: translateY(0); translate: none; opacity: 1; }
        }
        @keyframes lineRise {
          0% { transform: translateY(100%); translate: none; opacity: 0; }
          100% { transform: translateY(0); translate: none; opacity: 1; }
        }
        @keyframes templeFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        @keyframes flakeRise {
          0% { transform: translateY(0) translateX(0); opacity: 0; }
          10% { opacity: 0.7; }
          90% { opacity: 0.4; }
          100% { transform: translateY(-120vh) translateX(20px); opacity: 0; }
        }
        @keyframes sheen {
          0% { transform: translateX(-120%) skewX(-12deg); }
          100% { transform: translateX(220%) skewX(-12deg); }
        }
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes drawLine {
          0% { stroke-dashoffset: 1000; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes pulseDot {
          0%, 100% { transform: scale(1); opacity: 0.7; }
          50% { transform: scale(1.4); opacity: 1; }
        }

        *::selection { background: ${THEME.brass}; color: ${THEME.surface}; }
        html { scroll-behavior: smooth; }
        body { cursor: default; }

        /* Custom underline on hover for nav links */
        .nav-link { position: relative; }
        .nav-link::after {
          content: "";
          position: absolute;
          left: 0; right: 0; bottom: -6px;
          height: 1px;
          background: ${THEME.brass};
          transform-origin: left;
          transform: scaleX(0);
          transition: transform 0.5s cubic-bezier(0.2,0.7,0.2,1);
        }
        .nav-link:hover::after { transform: scaleX(1); }

        /* Custom cursor — small dot, large ring */
        .cursor-dot, .cursor-ring {
          position: fixed;
          top: 0; left: 0;
          pointer-events: none;
          z-index: 9999;
          mix-blend-mode: difference;
        }
        .cursor-dot {
          width: 6px; height: 6px;
          background: ${THEME.brassBright};
          border-radius: 50%;
          transform: translate(-50%, -50%);
          transition: width 0.2s ease, height 0.2s ease;
        }
        .cursor-ring {
          width: 36px; height: 36px;
          border: 1px solid rgba(200,151,88,0.5);
          border-radius: 50%;
          transform: translate(-50%, -50%);
          transition: width 0.25s ease, height 0.25s ease, border-color 0.25s ease;
        }
        .cursor-ring.hover { width: 60px; height: 60px; border-color: ${THEME.brassBright}; }

        @media (max-width: 768px) {
          .cursor-dot, .cursor-ring { display: none; }
        }

        /* Decorative grain */
        .grain {
          position: fixed; inset: 0;
          pointer-events: none;
          opacity: 0.06;
          z-index: 60;
          background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.55'/></svg>");
        }
      `}</style>

      {/* Grain + custom cursor */}
      <div className="grain" />
      <Cursor />

      {/* ============================== TOP NAV ============================== */}
      <header
        className="fixed inset-x-0 top-0 z-50 transition-all duration-500"
        style={{
          background: scrolled ? "rgba(243,236,225,0.85)" : "transparent",
          backdropFilter: scrolled ? "blur(14px)" : "none",
          borderBottom: scrolled ? `1px solid ${THEME.border}` : "1px solid transparent",
        }}
      >
        <div className="mx-auto flex max-w-[1320px] items-center gap-6 px-5 py-5 md:px-10">
          <a href="#top" className="flex items-center gap-3 shrink-0">
            <div
              className="flex h-9 w-9 items-center justify-center"
              style={{ background: THEME.ink, color: THEME.brassBright }}
            >
              <span
                className="font-display text-lg leading-none"
                style={{ fontFamily: "'Fraunces', Georgia, serif" }}
              >
                23
              </span>
            </div>
            <div className="flex flex-col leading-none">
              <span
                className="text-[10px] font-medium uppercase tracking-[0.36em]"
                style={{ color: THEME.muted }}
              >
                Maison
              </span>
              <span
                className="font-display text-lg"
                style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.ink }}
              >
                Studio 23
              </span>
            </div>
          </a>

          <nav className="hidden flex-1 items-center justify-end gap-6 md:flex">
            {["Atelier", "Services", "Availability", "Policies", "Contact"].map((label) => (
              <a
                key={label}
                href={`#${label.toLowerCase()}`}
                className="nav-link text-sm font-medium"
                style={{ color: THEME.inkSoft }}
              >
                {label}
              </a>
            ))}
          </nav>

          <a
            href="#book"
            className="hidden shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition md:inline-flex"
            style={{
              background: THEME.ink,
              color: THEME.surface,
              boxShadow: "0 8px 24px -10px rgba(29,22,17,0.5)",
            }}
          >
            Request appointment
            <ArrowUpRight className="h-4 w-4" />
          </a>

          <button
            className="rounded-full p-2 md:hidden"
            style={{ color: THEME.ink }}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen ? (
          <div
            className="border-t md:hidden"
            style={{ background: THEME.bg, borderColor: THEME.border }}
          >
            <div className="space-y-1 px-5 py-4">
              {["Atelier", "Services", "Availability", "Policies", "Contact"].map((label) => (
                <a
                  key={label}
                  href={`#${label.toLowerCase()}`}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded px-3 py-3 text-sm font-medium"
                  style={{ color: THEME.inkSoft }}
                >
                  {label}
                </a>
              ))}
              <a
                href="#book"
                onClick={() => setMenuOpen(false)}
                className="mt-2 flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-medium"
                style={{ background: THEME.ink, color: THEME.surface }}
              >
                Request appointment
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        ) : null}
      </header>

      {/* ============================== HERO ============================== */}
      <section
        id="top"
        className="relative isolate overflow-hidden pt-32 md:pt-40"
        style={{ background: THEME.bg }}
      >
        <GoldFlakes />

        {/* Decorative brass rays */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <svg
            viewBox="0 0 1400 900"
            className="absolute -right-40 -top-40 h-[900px] w-[900px] opacity-[0.08]"
          >
            <defs>
              <radialGradient id="ray" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={THEME.brass} stopOpacity="1" />
                <stop offset="100%" stopColor={THEME.brass} stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="700" cy="450" r="450" fill="url(#ray)" />
          </svg>
        </div>

        <div className="relative mx-auto grid max-w-[1320px] grid-cols-1 gap-12 px-5 pb-24 md:grid-cols-[1.05fr_0.95fr] md:px-10 md:pb-32">
          {/* LEFT — text column */}
          <div className="space-y-10">
            <RevealBlock delay={0.1}>
              <div className="inline-flex items-center gap-3">
                <span className="relative flex h-2 w-2">
                  <span
                    className="absolute inline-flex h-full w-full rounded-full"
                    style={{
                      background: THEME.brass,
                      animation: "pulseDot 2.2s ease-in-out infinite",
                    }}
                  />
                  <span
                    className="relative inline-flex h-2 w-2 rounded-full"
                    style={{ background: THEME.brassBright }}
                  />
                </span>
                <span
                  className="text-[10px] font-semibold uppercase tracking-[0.4em]"
                  style={{ color: THEME.muted }}
                >
                  Studio 23 · Cranbury, NJ · Est. by D'Andra
                </span>
              </div>
            </RevealBlock>

            <h1
              className="font-display text-[clamp(3rem,8vw,6.4rem)] leading-[0.92] tracking-[-0.04em]"
              style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.ink }}
            >
              <AnimatedWords
                text="Luxury hair care,"
                delay={0.2}
                wordClassName="font-display"
                stagger={0.06}
              />
              <br />
              <span style={{ color: THEME.brass, fontStyle: "italic", fontWeight: 300 }}>
                <AnimatedWords text="styled with" delay={0.55} stagger={0.07} />
              </span>
              <br />
              <AnimatedWords text="intention." delay={0.85} stagger={0.07} />
            </h1>

            <RevealBlock delay={1.2}>
              <p
                className="max-w-xl text-lg leading-[1.7]"
                style={{ color: THEME.muted }}
              >
                A private salon experience led by D'Andra. Submit your preferred
                service, date, and time. Every appointment is built around your hair
                goals, lifestyle, and the way you want to feel when you walk out.
              </p>
            </RevealBlock>

            <RevealBlock delay={1.4}>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#services"
                  className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full px-6 py-3.5 text-sm font-medium"
                  style={{ background: THEME.ink, color: THEME.surface }}
                >
                  <span className="relative z-10">Begin the ritual</span>
                  <ArrowRight className="relative z-10 h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
                  <span
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(110deg, transparent 30%, ${THEME.brass} 50%, transparent 70%)`,
                      transform: "translateX(-120%) skewX(-12deg)",
                    }}
                  />
                </a>
                <a
                  href="#atelier"
                  className="inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-sm font-medium"
                  style={{
                    color: THEME.ink,
                    border: `1px solid ${THEME.borderStrong}`,
                    background: "rgba(255,255,255,0.4)",
                  }}
                >
                  The Atelier
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </RevealBlock>

            <RevealBlock delay={1.6}>
              <div
                className="grid gap-px overflow-hidden border sm:grid-cols-3"
                style={{ background: THEME.border, borderColor: THEME.border }}
              >
                {[
                  ["Personalized", "Every visit built around your hair, lifestyle, and care."],
                  ["By appointment", "Submit your time. D'Andra confirms personally."],
                  ["Quiet hours", "A calm, private studio with no double-booking."],
                ].map(([t, d], i) => (
                  <div
                    key={t}
                    className="space-y-2 p-5"
                    style={{
                      background: THEME.surface,
                      animation: `templeFloat 7s ease-in-out ${i * 0.6}s infinite`,
                    }}
                  >
                    <p
                      className="font-mono text-[10px] uppercase tracking-[0.32em]"
                      style={{ color: THEME.brass }}
                    >
                      0{i + 1}
                    </p>
                    <p
                      className="font-display text-lg leading-tight"
                      style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.ink }}
                    >
                      {t}
                    </p>
                    <p className="text-xs leading-[1.6]" style={{ color: THEME.muted }}>
                      {d}
                    </p>
                  </div>
                ))}
              </div>
            </RevealBlock>
          </div>

          {/* RIGHT — gallery column */}
          <div className="relative">
            <RevealBlock delay={0.4} className="relative h-full">
              <div className="relative grid h-full grid-rows-[1.4fr_0.9fr] gap-3">
                {/* Large image */}
                <div
                  className="group relative overflow-hidden border"
                  style={{ borderColor: THEME.border, boxShadow: THEME.shadow }}
                >
                  <div className="absolute inset-0 z-10" style={{
                    background: "linear-gradient(180deg, transparent 50%, rgba(29,22,17,0.35) 100%)",
                  }} />
                  <img
                    src={heroImages[0]?.src}
                    alt={heroImages[0]?.alt ?? "Studio 23 inspiration"}
                    className="h-full w-full object-cover transition-transform duration-[2s] ease-out group-hover:scale-105"
                  />
                  <div className="absolute bottom-4 left-4 z-20 right-4 flex items-end justify-between">
                    <p
                      className="font-display text-2xl leading-tight text-white"
                      style={{ fontFamily: "'Fraunces', Georgia, serif" }}
                    >
                      {heroImages[0]?.title}
                    </p>
                    <span
                      className="rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.3em]"
                      style={{ background: "rgba(243,236,225,0.95)", color: THEME.ink }}
                    >
                      F.01
                    </span>
                  </div>
                </div>

                {/* Small image row */}
                <div className="grid grid-cols-2 gap-3">
                  {heroImages.slice(1, 3).map((image, i) => (
                    <div
                      key={image?.src ?? i}
                      className="group relative overflow-hidden border"
                      style={{ borderColor: THEME.border, boxShadow: THEME.shadowSoft }}
                    >
                      <img
                        src={image?.src}
                        alt={image?.alt ?? "Salon detail"}
                        className="h-full w-full object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-110"
                      />
                      <div
                        className="absolute inset-0 z-10"
                        style={{
                          background: "linear-gradient(180deg, transparent 60%, rgba(29,22,17,0.45) 100%)",
                        }}
                      />
                      <p
                        className="absolute bottom-3 left-3 z-20 font-display text-sm text-white"
                        style={{ fontFamily: "'Fraunces', Georgia, serif" }}
                      >
                        {image?.title}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Floating address card */}
              <div
                className="absolute -bottom-8 -left-8 z-30 hidden w-[280px] border p-5 md:block"
                style={{
                  background: THEME.ink,
                  color: THEME.surface,
                  borderColor: THEME.ink,
                  boxShadow: THEME.shadow,
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-full"
                    style={{ background: THEME.brass, color: THEME.ink }}
                  >
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div className="leading-tight">
                    <p
                      className="font-display text-lg"
                      style={{ fontFamily: "'Fraunces', Georgia, serif" }}
                    >
                      3 Old Trenton Rd
                    </p>
                    <p className="text-xs" style={{ color: THEME.brassSoft }}>
                      Cranbury, NJ 08512
                    </p>
                  </div>
                </div>
                <div
                  className="mt-4 h-px w-full"
                  style={{ background: "rgba(255,255,255,0.12)" }}
                />
                <p className="mt-4 text-[10px] uppercase tracking-[0.32em]" style={{ color: THEME.brassBright }}>
                  By appointment
                </p>
              </div>
            </RevealBlock>
          </div>
        </div>

        {/* Marquee */}
        <div
          className="overflow-hidden border-y py-5"
          style={{ borderColor: THEME.border, background: THEME.surface }}
        >
          <div
            className="flex gap-12 whitespace-nowrap"
            style={{ animation: "marquee 38s linear infinite" }}
          >
            {Array.from({ length: 2 }).flatMap((_, i) =>
              [
                "Silk Press",
                "✦",
                "Protective Style",
                "✦",
                "Color Refresh",
                "✦",
                "Trim & Shape",
                "✦",
                "Consultation",
                "✦",
                "Wig Install",
                "✦",
                "Aftercare Ritual",
                "✦",
              ].map((word, j) => (
                <span
                  key={`${i}-${j}`}
                  className="font-display text-2xl"
                  style={{
                    fontFamily: "'Fraunces', Georgia, serif",
                    color: word === "✦" ? THEME.brass : THEME.ink,
                  }}
                >
                  {word}
                </span>
              ))
            )}
          </div>
        </div>
      </section>

      {/* ============================== ATELIER ============================== */}
      <section
        id="atelier"
        className="relative py-24 md:py-32"
        style={{ background: THEME.bgDeep }}
      >
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <div className="grid gap-12 md:grid-cols-[0.9fr_1.1fr] md:gap-20">
            <div>
              <RevealBlock>
                <p
                  className="text-[10px] font-semibold uppercase tracking-[0.4em]"
                  style={{ color: THEME.brass }}
                >
                  The Atelier · 01
                </p>
                <h2
                  className="mt-6 font-display text-5xl leading-[0.95] md:text-7xl"
                  style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.ink }}
                >
                  A studio shaped around
                  <span style={{ color: THEME.brass, fontStyle: "italic" }}>{" "}ritual.</span>
                </h2>
              </RevealBlock>
            </div>
            <div className="space-y-6">
              <RevealBlock delay={0.1}>
                <p className="text-lg leading-[1.7]" style={{ color: THEME.muted }}>
                  Studio 23 is not a chair in a busy salon. It's a private studio in
                  Cranbury where each visit is intentional — built around your hair
                  history, the style you're moving toward, and the time it takes to
                  get there properly.
                </p>
              </RevealBlock>
              <RevealBlock delay={0.2}>
                <p className="text-base leading-[1.7]" style={{ color: THEME.mutedSoft }}>
                  You'll see one stylist. You'll be in a calm, low-noise space.
                  You'll leave with a clear aftercare plan and a rebook window
                  that's right for your hair.
                </p>
              </RevealBlock>
              <RevealBlock delay={0.3}>
                <div className="grid grid-cols-2 gap-4 pt-6">
                  {[
                    ["1:1", "Stylist-to-client, every visit."],
                    ["Quiet", "No double-booking, no overlap."],
                    ["Prepped", "Every tool and product readied in advance."],
                    ["Followed", "Aftercare messages and rebook reminders."],
                  ].map(([k, v], i) => (
                    <div
                      key={k}
                      className="border-l-2 pl-4"
                      style={{ borderColor: THEME.brass }}
                    >
                      <p
                        className="font-display text-2xl"
                        style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.ink }}
                      >
                        {k}
                      </p>
                      <p className="mt-1 text-sm" style={{ color: THEME.muted }}>
                        {v}
                      </p>
                    </div>
                  ))}
                </div>
              </RevealBlock>
            </div>
          </div>
        </div>
      </section>

      {/* ============================== SERVICES — TEMPLE CARDS ============================== */}
      <section
        id="services"
        className="relative py-24 md:py-32"
        style={{ background: THEME.bg }}
      >
        <GoldFlakes />

        <div className="relative mx-auto max-w-[1320px] px-5 md:px-10">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <RevealBlock>
              <p
                className="text-[10px] font-semibold uppercase tracking-[0.4em]"
                style={{ color: THEME.brass }}
              >
                The Menu · 02
              </p>
              <h2
                className="mt-6 max-w-2xl font-display text-5xl leading-[0.95] md:text-6xl"
                style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.ink }}
              >
                Each service is a
                <span style={{ color: THEME.brass, fontStyle: "italic" }}>{" "}small </span>
                temple of craft.
              </h2>
            </RevealBlock>
            <RevealBlock delay={0.2}>
              <p className="max-w-md text-base leading-[1.7]" style={{ color: THEME.muted }}>
                Pick the service that best matches what you need right now. If
                you're not sure, book a consultation — D'Andra will help you
                choose the right next step.
              </p>
            </RevealBlock>
          </div>

          <RevealBlock delay={0.25} className="mt-10">
            <div className="flex flex-wrap gap-2">
              {["All", ...PUBLIC_SERVICE_CATEGORIES].map((category) => {
                const active = serviceCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setServiceCategory(category)}
                    className="rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] transition-colors duration-300"
                    style={{
                      background: active ? THEME.ink : "rgba(255,255,255,0.45)",
                      color: active ? THEME.surface : THEME.inkSoft,
                      border: `1px solid ${active ? THEME.ink : THEME.border}`,
                    }}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-sm" style={{ color: THEME.muted }}>
              {filteredServices.length} bookable option
              {filteredServices.length === 1 ? "" : "s"}
              {serviceCategory === "All" ? " across 10 categories" : ` in ${serviceCategory}`}.
              Regular list prices shown (starting rates).
            </p>
          </RevealBlock>

          <div className="mt-12 grid gap-10 md:grid-cols-2 xl:grid-cols-3">
            {filteredServices.map((svc, i) => (
              <RevealBlock key={svc.id} delay={Math.min(i * 0.06, 0.6)}>
                <TempleCard
                  service={svc}
                  index={i}
                  selected={form.serviceId === svc.id}
                  onSelect={() => setForm((f) => ({ ...f, serviceId: svc.id }))}
                />
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* ============================== VERIFIED REVIEWS ============================== */}
      <section
        id="reviews"
        className="relative py-24 md:py-32"
        style={{ background: THEME.surface }}
      >
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <RevealBlock>
            <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
              <div>
                <p
                  className="text-[10px] font-semibold uppercase tracking-[0.4em]"
                  style={{ color: THEME.brass }}
                >
                  Client voices · 02b
                </p>
                <h2
                  className="mt-6 max-w-xl font-display text-5xl leading-[0.95] md:text-6xl"
                  style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.ink }}
                >
                  Trusted on
                  <span style={{ color: THEME.brass, fontStyle: "italic" }}> Fresha.</span>
                </h2>
              </div>
              <div
                className="flex flex-col gap-3 border px-6 py-5 sm:flex-row sm:items-center"
                style={{ borderColor: THEME.border, background: THEME.bg }}
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5" style={{ color: THEME.brass }} />
                  <p className="text-sm font-medium" style={{ color: THEME.ink }}>
                    {FRESHA_REVIEWS_SUMMARY.averageRating.toFixed(1)} ★ verified rating
                  </p>
                </div>
                <p className="text-sm" style={{ color: THEME.muted }}>
                  Across {FRESHA_REVIEWS_SUMMARY.totalVerifiedReviews} verified Fresha reviews
                </p>
              </div>
            </div>
          </RevealBlock>

          <div className="mt-14 grid gap-6 md:grid-cols-2">
            {verifiedFreshaReviews.map((review, i) => (
              <RevealBlock key={review.id} delay={i * 0.08}>
                <article
                  className="flex h-full flex-col border p-7"
                  style={{ borderColor: THEME.border, background: THEME.bg }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p
                        className="font-display text-2xl"
                        style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.ink }}
                      >
                        {review.author}
                      </p>
                      <p className="mt-1 text-xs uppercase tracking-[0.28em]" style={{ color: THEME.mutedSoft }}>
                        {review.dateLabel} · {review.serviceName}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: review.rating }).map((_, star) => (
                        <Star
                          key={star}
                          className="h-4 w-4 fill-current"
                          style={{ color: THEME.brass }}
                        />
                      ))}
                    </div>
                  </div>
                  <p
                    className="mt-5 flex-1 text-base leading-[1.75] italic"
                    style={{ color: THEME.inkSoft, fontFamily: "'Fraunces', Georgia, serif" }}
                  >
                    “{review.quote}”
                  </p>
                  <p className="mt-6 text-[10px] uppercase tracking-[0.32em]" style={{ color: THEME.brass }}>
                    Verified Fresha client review
                  </p>
                </article>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* ============================== AVAILABILITY ============================== */}
      <section
        id="availability"
        className="relative py-24 md:py-32"
        style={{ background: THEME.surface }}
      >
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <div className="grid gap-10 md:grid-cols-[0.85fr_1.15fr]">
            <div>
              <RevealBlock>
                <p
                  className="text-[10px] font-semibold uppercase tracking-[0.4em]"
                  style={{ color: THEME.brass }}
                >
                  The Calendar · 03
                </p>
                <h2
                  className="mt-6 font-display text-5xl leading-[0.95] md:text-6xl"
                  style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.ink }}
                >
                  Quiet hours,
                  <br />
                  <span style={{ color: THEME.brass, fontStyle: "italic" }}>open time.</span>
                </h2>
                <p className="mt-6 max-w-md text-base leading-[1.7]" style={{ color: THEME.muted }}>
                  Studio hours are Wednesday through Friday, 9:00 AM–2:00 PM Eastern.
                  Submit your preferred date and time below — D'Andra reviews and confirms
                  each request personally.
                </p>
              </RevealBlock>
            </div>
            <div>
              <RevealBlock delay={0.1}>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {demoAvailability.map((slot) => {
                    const isAvailable = slot.available;
                    const isBreak = !isAvailable && (slot.reason?.toLowerCase().includes("break") ?? false);
                    const time = new Date(slot.start).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    });
                    return (
                      <div
                        key={`${slot.start}-${slot.end}`}
                        className="group relative overflow-hidden border p-5 transition-all duration-500 hover:-translate-y-1"
                        style={{
                          background: isAvailable ? THEME.surface : "rgba(243,236,225,0.4)",
                          borderColor: isAvailable ? THEME.brass : THEME.border,
                        }}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p
                              className="text-[10px] uppercase tracking-[0.3em]"
                              style={{ color: THEME.muted }}
                            >
                              {isAvailable ? "Open" : isBreak ? "Break" : "Booked"}
                            </p>
                            <p
                              className="mt-3 font-display text-3xl leading-none"
                              style={{
                                fontFamily: "'Fraunces', Georgia, serif",
                                color: THEME.ink,
                              }}
                            >
                              {time}
                            </p>
                          </div>
                          {isAvailable ? (
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{
                                background: THEME.sage,
                                animation: "pulseDot 2.4s ease-in-out infinite",
                              }}
                            />
                          ) : (
                            <Clock3
                              className="h-4 w-4"
                              style={{ color: THEME.mutedSoft }}
                            />
                          )}
                        </div>
                        <div
                          className="mt-4 h-px w-full"
                          style={{
                            background: isAvailable
                              ? `linear-gradient(90deg, ${THEME.brass}, transparent)`
                              : THEME.border,
                          }}
                        />
                        <p
                          className="mt-3 text-[10px] uppercase tracking-[0.28em]"
                          style={{ color: isAvailable ? THEME.brass : THEME.mutedSoft }}
                        >
                          {isAvailable ? "Ready to book" : isBreak ? "Off the clock" : "Held"}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </RevealBlock>
            </div>
          </div>
        </div>
      </section>

      {/* ============================== POLICIES ============================== */}
      <section
        id="policies"
        className="relative py-24 md:py-32"
        style={{ background: THEME.bg }}
      >
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <RevealBlock>
            <div className="flex flex-col items-start gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <p
                  className="text-[10px] font-semibold uppercase tracking-[0.4em]"
                  style={{ color: THEME.brass }}
                >
                  The Covenant · 04
                </p>
                <h2
                  className="mt-6 font-display text-5xl leading-[0.95] md:text-6xl"
                  style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.ink }}
                >
                  Studio policies.
                </h2>
              </div>
              <p className="max-w-md text-base leading-[1.7]" style={{ color: THEME.muted }}>
                Read these once before requesting an appointment. They keep the
                studio calm and your visit on schedule.
              </p>
            </div>
          </RevealBlock>

          <div className="mt-14 grid gap-px border md:grid-cols-2" style={{ background: THEME.border, borderColor: THEME.border }}>
            {[
              {
                n: "i.",
                title: "Cancellations",
                body: publicBookingData.policy.cancellationPolicy,
              },
              {
                n: "ii.",
                title: "Reschedules",
                body: publicBookingData.policy.reschedulePolicy,
              },
              {
                n: "iii.",
                title: "Late arrivals",
                body: publicBookingData.policy.lateArrivalPolicy,
              },
              {
                n: "iv.",
                title: "Prep notes",
                body: publicBookingData.policy.prepPolicy,
              },
            ].map((p, i) => (
              <RevealBlock key={p.title} delay={i * 0.1} className="bg-[var(--pol-bg)]" >
                <div
                  className="p-8"
                  style={{ background: THEME.surface }}
                >
                  <div className="flex items-start gap-6">
                    <span
                      className="font-display text-4xl leading-none"
                      style={{
                        fontFamily: "'Fraunces', Georgia, serif",
                        color: THEME.brass,
                        fontStyle: "italic",
                      }}
                    >
                      {p.n}
                    </span>
                    <div>
                      <h3
                        className="font-display text-2xl leading-tight"
                        style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.ink }}
                      >
                        {p.title}
                      </h3>
                      <p className="mt-3 text-base leading-[1.7]" style={{ color: THEME.muted }}>
                        {p.body}
                      </p>
                    </div>
                  </div>
                </div>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* ============================== BOOKING FORM ============================== */}
      <section
        id="book"
        className="relative overflow-hidden py-24 md:py-32"
        style={{ background: THEME.ink, color: THEME.surface }}
      >
        {/* Decorative gold lines */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.08]"
          viewBox="0 0 1200 800"
          preserveAspectRatio="none"
        >
          <line
            x1="0" y1="0" x2="1200" y2="800"
            stroke={THEME.brassBright}
            strokeWidth="0.5"
            strokeDasharray="1000"
            style={{ animation: "drawLine 6s ease-out forwards" }}
          />
          <line
            x1="1200" y1="0" x2="0" y2="800"
            stroke={THEME.brassBright}
            strokeWidth="0.5"
            strokeDasharray="1000"
            style={{ animation: "drawLine 7s ease-out 0.5s forwards" }}
          />
        </svg>

        <div className="relative mx-auto grid max-w-[1320px] grid-cols-1 gap-12 px-5 md:grid-cols-[1fr_1.1fr] md:px-10">
          <div className="space-y-8">
            <RevealBlock>
              <p
                className="text-[10px] font-semibold uppercase tracking-[0.4em]"
                style={{ color: THEME.brassBright }}
              >
                Request · 05
              </p>
              <h2
                className="mt-6 font-display text-5xl leading-[0.95] md:text-7xl"
                style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.surface }}
              >
                Begin your
                <br />
                <span style={{ color: THEME.brassBright, fontStyle: "italic" }}>request</span>.
              </h2>
              <p className="mt-6 max-w-md text-base leading-[1.7]" style={{ color: "rgba(243,236,225,0.7)" }}>
                Tell us what you need and when. D'Andra personally reviews and
                confirms every request — usually within a day.
              </p>
            </RevealBlock>

            <RevealBlock delay={0.2}>
              <div className="space-y-5 border-t pt-8" style={{ borderColor: "rgba(243,236,225,0.12)" }}>
                {[
                  { Icon: PhoneCall, label: "Phone", value: salonPhoneDisplay },
                  { Icon: Mail, label: "Email", value: salon.email },
                  { Icon: MapPin, label: "Studio", value: salon.address },
                  { Icon: Instagram, label: "Instagram", value: salonInstagramHandle },
                ].map(({ Icon, label, value }) => (
                  <div key={label} className="flex items-center gap-4">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-full"
                      style={{ background: "rgba(168,122,61,0.15)", color: THEME.brassBright }}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p
                        className="text-[10px] uppercase tracking-[0.32em]"
                        style={{ color: THEME.brassBright }}
                      >
                        {label}
                      </p>
                      <p className="text-sm" style={{ color: THEME.surface }}>
                        {value}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </RevealBlock>
          </div>

          <RevealBlock delay={0.3}>
            <div
              className="relative border p-7 md:p-10"
              style={{
                background: "rgba(243,236,225,0.04)",
                borderColor: "rgba(243,236,225,0.16)",
                backdropFilter: "blur(8px)",
              }}
            >
              {requestId ? (
                <div className="space-y-6 py-10 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full" style={{ background: THEME.brass, color: THEME.ink }}>
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <h3
                    className="font-display text-3xl"
                    style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.surface }}
                  >
                    Request received.
                  </h3>
                  <p className="mx-auto max-w-md text-sm leading-[1.7]" style={{ color: "rgba(243,236,225,0.7)" }}>
                    {message}
                  </p>
                  <button
                    onClick={() => {
                      setRequestId(null);
                      setForm(defaultForm);
                    }}
                    className="rounded-full border px-5 py-2.5 text-sm"
                    style={{ borderColor: THEME.brass, color: THEME.brassBright }}
                  >
                    Submit another request
                  </button>
                </div>
              ) : (
                <form onSubmit={submitRequest} className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="First name">
                      <input
                        style={inputStyle}
                        placeholder="Your first name"
                        value={form.firstName}
                        onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                      />
                    </Field>
                    <Field label="Last name">
                      <input
                        style={inputStyle}
                        placeholder="Your last name"
                        value={form.lastName}
                        onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                      />
                    </Field>
                  </div>

                  <Field label="Phone">
                    <input
                      style={inputStyle}
                      placeholder="Best number to reach you"
                      value={form.phone}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    />
                  </Field>

                  <Field label="Email">
                    <input
                      type="email"
                      style={inputStyle}
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Client type">
                      <select
                        style={inputStyle}
                        value={form.newOrReturning}
                        onChange={(e) => setForm((f) => ({ ...f, newOrReturning: e.target.value }))}
                      >
                        <option value="New client">New client</option>
                        <option value="Returning client">Returning client</option>
                      </select>
                    </Field>
                    <Field label="Selected service">
                      <select
                        style={inputStyle}
                        value={form.serviceId}
                        onChange={(e) => setForm((f) => ({ ...f, serviceId: e.target.value }))}
                      >
                        {Array.from(servicesByCategory.entries()).map(([category, items]) => (
                          <optgroup key={category} label={category}>
                            {items.map((svc) => (
                              <option key={svc.id} value={svc.id}>
                                {svc.name} · {formatPublicServicePrice(svc.price)}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </Field>
                  </div>

                  {service ? (
                    <div
                      className="flex items-center justify-between border px-4 py-3"
                      style={{ borderColor: "rgba(168,122,61,0.4)", background: "rgba(168,122,61,0.08)" }}
                    >
                      <p className="text-[10px] uppercase tracking-[0.32em]" style={{ color: THEME.brassBright }}>
                        Selected
                      </p>
                      <p className="text-sm" style={{ color: THEME.surface }}>
                        {service.name} · {service.durationMinutes} min ·{" "}
                        {formatPublicServicePrice(service.price)}
                      </p>
                    </div>
                  ) : null}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Preferred date">
                      <input
                        type="date"
                        style={inputStyle}
                        value={form.preferredDate}
                        onChange={(e) => setForm((f) => ({ ...f, preferredDate: e.target.value }))}
                      />
                    </Field>
                    <Field label="Preferred time">
                      <input
                        type="time"
                        style={inputStyle}
                        value={form.preferredTime}
                        onChange={(e) => setForm((f) => ({ ...f, preferredTime: e.target.value }))}
                      />
                    </Field>
                  </div>

                  <Field label="Hair / service notes">
                    <textarea
                      rows={4}
                      style={{ ...inputStyle, resize: "vertical", minHeight: 110 }}
                      placeholder="Tell D'Andra about your hair history, current condition, style goals, and timing."
                      value={form.serviceNotes}
                      onChange={(e) => setForm((f) => ({ ...f, serviceNotes: e.target.value }))}
                    />
                  </Field>

                  <Field label="Allergies or sensitivities">
                    <textarea
                      rows={2}
                      style={{ ...inputStyle, resize: "vertical", minHeight: 80 }}
                      placeholder="Anything to avoid — products, ingredients, scalp sensitivities."
                      value={form.allergies}
                      onChange={(e) => setForm((f) => ({ ...f, allergies: e.target.value }))}
                    />
                  </Field>

                  <div className="space-y-3 pt-2">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.consentToReminders}
                        onChange={(e) => setForm((f) => ({ ...f, consentToReminders: e.target.checked }))}
                        className="mt-1 h-4 w-4 accent-[#a87a3d]"
                      />
                      <span className="text-sm leading-[1.6]" style={{ color: "rgba(243,236,225,0.78)" }}>
                        I consent to receive appointment confirmations and reminders.
                      </span>
                    </label>
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.policyAcknowledged}
                        onChange={(e) => setForm((f) => ({ ...f, policyAcknowledged: e.target.checked }))}
                        className="mt-1 h-4 w-4 accent-[#a87a3d]"
                      />
                      <span className="text-sm leading-[1.6]" style={{ color: "rgba(243,236,225,0.78)" }}>
                        I acknowledge Studio 23's cancellation, reschedule, late arrival, and preparation policies.
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="group relative mt-2 inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-full px-6 py-4 text-sm font-medium transition disabled:opacity-50"
                    style={{ background: THEME.brass, color: THEME.ink }}
                  >
                    <span className="relative z-10">
                      {submitting ? "Sending request…" : "Send appointment request"}
                    </span>
                    {!submitting ? <ArrowRight className="relative z-10 h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" /> : null}
                  </button>
                </form>
              )}
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* ============================== CONTACT ============================== */}
      <section
        id="contact"
        className="relative py-20"
        style={{ background: THEME.bg }}
      >
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                Icon: Phone,
                title: "Call",
                line: salonPhoneDisplay,
                sub: "Wed–Fri · 9:00 AM–2:00 PM ET",
              },
              { Icon: Mail, title: "Email", line: publicBookingData.salon.email, sub: "Reply within a day" },
              { Icon: MapPin, title: "Visit", line: publicBookingData.salon.address, sub: "By appointment only" },
            ].map(({ Icon, title, line, sub }, i) => (
              <RevealBlock key={title} delay={i * 0.1}>
                <div
                  className="group flex items-start gap-5 border p-6 transition-all duration-500 hover:-translate-y-1"
                  style={{ background: THEME.surface, borderColor: THEME.border }}
                >
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-full"
                    style={{ background: THEME.ink, color: THEME.brassBright }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p
                      className="text-[10px] font-semibold uppercase tracking-[0.32em]"
                      style={{ color: THEME.brass }}
                    >
                      {title}
                    </p>
                    <p
                      className="mt-2 font-display text-lg leading-tight"
                      style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.ink }}
                    >
                      {line}
                    </p>
                    <p className="mt-1 text-sm" style={{ color: THEME.muted }}>
                      {sub}
                    </p>
                  </div>
                </div>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* ============================== FOOTER ============================== */}
      <footer
        className="border-t py-12"
        style={{ background: THEME.ink, color: THEME.surface, borderColor: "rgba(243,236,225,0.1)" }}
      >
        <div className="mx-auto grid max-w-[1320px] gap-8 px-5 md:grid-cols-[1.4fr_1fr_1fr] md:px-10">
          <div>
            <div className="flex items-center gap-3">
              <div
                className="flex h-9 w-9 items-center justify-center"
                style={{ background: THEME.brass, color: THEME.ink }}
              >
                <span className="font-display text-lg" style={{ fontFamily: "'Fraunces', Georgia, serif" }}>
                  23
                </span>
              </div>
              <div className="leading-none">
                <p className="text-[10px] uppercase tracking-[0.36em]" style={{ color: THEME.brassBright }}>
                  Maison
                </p>
                <p
                  className="font-display text-lg"
                  style={{ fontFamily: "'Fraunces', Georgia, serif", color: THEME.surface }}
                >
                  Studio 23
                </p>
              </div>
            </div>
            <p className="mt-5 max-w-sm text-sm leading-[1.7]" style={{ color: "rgba(243,236,225,0.65)" }}>
              A private salon studio in Cranbury, NJ, run by D'Andra. Hair care
              that's intentional, quiet, and built around you.
            </p>
          </div>
          <div>
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.32em]"
              style={{ color: THEME.brassBright }}
            >
              Studio
            </p>
            <ul className="mt-5 space-y-2 text-sm" style={{ color: "rgba(243,236,225,0.78)" }}>
              <li><a href="#atelier" className="nav-link">The Atelier</a></li>
              <li><a href="#services" className="nav-link">Services</a></li>
              <li><a href="#availability" className="nav-link">Availability</a></li>
              <li><a href="#policies" className="nav-link">Policies</a></li>
            </ul>
          </div>
          <div>
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.32em]"
              style={{ color: THEME.brassBright }}
            >
              Studio access
            </p>
            <a
              href="/studio-23-admin"
              className="mt-5 inline-flex items-center gap-2 border px-4 py-2.5 text-sm"
              style={{ borderColor: THEME.brass, color: THEME.brassBright }}
            >
              <ShieldCheck className="h-4 w-4" />
              Owner dashboard
            </a>
            <p className="mt-4 text-[10px] uppercase tracking-[0.32em]" style={{ color: "rgba(243,236,225,0.45)" }}>
              Powered by SapLync
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/*  Custom cursor                                                      */
/* ------------------------------------------------------------------ */

function Cursor() {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let dx = 0, dy = 0, rx = 0, ry = 0;
    let mouseX = 0, mouseY = 0;
    let raf = 0;

    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    const animate = () => {
      dx += (mouseX - dx) * 0.5;
      dy += (mouseY - dy) * 0.5;
      rx += (mouseX - rx) * 0.15;
      ry += (mouseY - ry) * 0.15;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate(${dx}px, ${dy}px) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(animate);
    };

    const onOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest("a, button, [role='button'], input, textarea, select, label");
      if (interactive && ringRef.current) {
        ringRef.current.classList.add("hover");
      } else if (ringRef.current) {
        ringRef.current.classList.remove("hover");
      }
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseover", onOver, { passive: true });
    raf = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", onOver);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div ref={ringRef} className="cursor-ring" />
      <div ref={dotRef} className="cursor-dot" />
    </>
  );
}
