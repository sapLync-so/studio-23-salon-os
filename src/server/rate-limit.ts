import { getSupabaseAdmin } from "@/server/db/supabase-client";
import { isTestMode } from "@/server/env";

const memoryBuckets = new Map<string, { count: number; windowStart: number }>();
const WINDOW_MS = 15 * 60_000;
const MAX_BOOKING_REQUESTS = 8;

export async function checkBookingRateLimit(key: string): Promise<{ allowed: boolean; retryAfterSec?: number }> {
  const now = Date.now();
  if (isTestMode()) {
    const bucket = memoryBuckets.get(key);
    if (!bucket || now - bucket.windowStart > WINDOW_MS) {
      memoryBuckets.set(key, { count: 1, windowStart: now });
      return { allowed: true };
    }
    if (bucket.count >= MAX_BOOKING_REQUESTS) {
      return { allowed: false, retryAfterSec: Math.ceil((bucket.windowStart + WINDOW_MS - now) / 1000) };
    }
    bucket.count += 1;
    return { allowed: true };
  }

  try {
    const db = getSupabaseAdmin();
    const { data } = await db.from("rate_limit_buckets").select("*").eq("bucket_key", key).maybeSingle();
    const windowStart = data?.window_start ? new Date(data.window_start).getTime() : 0;
    if (!data || now - windowStart > WINDOW_MS) {
      await db.from("rate_limit_buckets").upsert({
        bucket_key: key,
        count: 1,
        window_start: new Date(now).toISOString(),
      });
      return { allowed: true };
    }
    if ((data.count ?? 0) >= MAX_BOOKING_REQUESTS) {
      return {
        allowed: false,
        retryAfterSec: Math.ceil((windowStart + WINDOW_MS - now) / 1000),
      };
    }
    await db
      .from("rate_limit_buckets")
      .update({ count: (data.count ?? 0) + 1 })
      .eq("bucket_key", key);
    return { allowed: true };
  } catch {
    return { allowed: true };
  }
}