import QRCode from "qrcode";
import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, Download, Printer, QrCode } from "lucide-react";
import { getPublicBookingUrl } from "@/lib/studio23-api";

export function BookingSharePanel({
  salonName,
  bookingSlug,
  onToast,
}: {
  salonName: string;
  bookingSlug: string;
  onToast: (message: string, type?: "success" | "error") => void;
}) {
  const bookingUrl = getPublicBookingUrl(bookingSlug);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [qrReady, setQrReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    QRCode.toCanvas(canvas, bookingUrl, {
      width: 280,
      margin: 2,
      color: { dark: "#1f1812", light: "#fbf5ea" },
    })
      .then(() => {
        if (!cancelled) setQrReady(true);
      })
      .catch(() => onToast("Could not generate QR code", "error"));
    return () => {
      cancelled = true;
    };
  }, [bookingUrl, onToast]);

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(bookingUrl);
      onToast("Booking link copied", "success");
    } catch {
      onToast("Copy failed — select the link manually", "error");
    }
  }, [bookingUrl, onToast]);

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `${bookingSlug}-booking-qr.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    onToast("QR PNG downloaded", "success");
  }, [bookingSlug, onToast]);

  const printCard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const win = window.open("", "_blank", "width=480,height=640");
    if (!win) return;
    win.document.write(`
      <html><head><title>${salonName} — Book online</title></head>
      <body style="font-family:Georgia,serif;text-align:center;padding:32px;">
        <h1 style="font-size:22px;margin-bottom:8px;">${salonName}</h1>
        <p style="font-size:14px;color:#555;">Scan to book your appointment</p>
        <img src="${canvas.toDataURL("image/png")}" width="280" height="280" alt="Booking QR code" />
        <p style="font-size:12px;word-break:break-all;margin-top:16px;">${bookingUrl}</p>
      </body></html>`);
    win.document.close();
    win.focus();
    win.print();
  }, [bookingUrl, salonName]);

  return (
    <section className="rounded-2xl border border-[var(--atelier-border)] bg-[var(--atelier-elevated)] p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <QrCode className="size-5 text-[var(--atelier-accent)]" />
        <h2 className="font-display text-lg font-medium">Share booking link & QR</h2>
      </div>
      <p className="mt-2 text-sm text-[var(--atelier-muted)]">
        Share this link on Instagram, text, or print a QR card for your chair.
      </p>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex shrink-0 flex-col items-center rounded-xl border border-[var(--atelier-border)] bg-[var(--atelier-bg)] p-4">
          <canvas ref={canvasRef} className="rounded-lg" aria-label="Booking QR code" />
          {!qrReady ? <p className="mt-2 text-xs text-[var(--atelier-faint)]">Generating…</p> : null}
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <p className="break-all rounded-xl border border-[var(--atelier-border)] bg-[var(--atelier-bg)] px-3 py-2 font-mono text-xs">
            {bookingUrl}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void copyLink()}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--atelier-ink)] px-4 py-2 text-sm text-[var(--atelier-bg)]"
            >
              <Copy className="size-4" /> Copy link
            </button>
            <button
              type="button"
              onClick={downloadPng}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--atelier-border)] px-4 py-2 text-sm"
            >
              <Download className="size-4" /> Download PNG
            </button>
            <button
              type="button"
              onClick={printCard}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--atelier-border)] px-4 py-2 text-sm"
            >
              <Printer className="size-4" /> Print card
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}