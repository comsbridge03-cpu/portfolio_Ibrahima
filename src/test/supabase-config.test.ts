import { afterEach, describe, expect, it, vi } from "vitest";

import { getSupabaseConfig, SupabaseConfigurationError } from "@/lib/supabase-config";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Supabase configuration", () => {
  it("uses the configured publishable key", () => {
    vi.stubEnv("VITE_SUPABASE_URL", " https://example.supabase.co ");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", " sb_publishable_test ");

    expect(getSupabaseConfig()).toEqual({
      url: "https://example.supabase.co",
      anonKey: "sb_publishable_test",
    });
  });

  it("supports the legacy anon key when no publishable key is configured", () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "legacy-anon-key");

    expect(getSupabaseConfig()).toEqual({
      url: "https://example.supabase.co",
      anonKey: "legacy-anon-key",
    });
  });

  it("reports missing configuration", () => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "");

    expect(() => getSupabaseConfig()).toThrow(SupabaseConfigurationError);
  });
});
