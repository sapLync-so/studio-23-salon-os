import { isTestMode } from "@/server/env";
import { MemoryStore } from "@/server/db/memory-store";
import { SupabaseStore } from "@/server/db/supabase-store";

export type SalonDatastore = MemoryStore | SupabaseStore;

let testStore: MemoryStore | null = null;

export function getStore(): SalonDatastore {
  if (isTestMode()) {
    if (!testStore) testStore = new MemoryStore();
    return testStore;
  }
  return new SupabaseStore();
}

export function resetTestStore(): void {
  testStore = new MemoryStore();
}