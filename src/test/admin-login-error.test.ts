import { describe, expect, it } from "vitest";

import { getAdminLoginErrorMessage } from "@/lib/admin-login-error";
import { SupabaseConfigurationError } from "@/lib/supabase-config";

describe("admin login error diagnostics", () => {
  it("distinguishes invalid credentials and confirms the Supabase code in development", () => {
    expect(
      getAdminLoginErrorMessage(
        Object.assign(new Error("Invalid login credentials"), {
          code: "invalid_credentials",
          status: 400,
        }),
        true,
      ),
    ).toContain("code=invalid_credentials");
  });

  it("explains when the email has not been confirmed", () => {
    expect(
      getAdminLoginErrorMessage(
        Object.assign(new Error("Email not confirmed"), { code: "email_not_confirmed" }),
        false,
      ),
    ).toContain("n’a pas été confirmée");
  });

  it("classifies network failures without showing raw details in production", () => {
    expect(getAdminLoginErrorMessage(new TypeError("Failed to fetch"), false)).toContain(
      "Impossible de joindre Supabase",
    );
  });

  it("reports missing configuration without revealing credentials", () => {
    expect(getAdminLoginErrorMessage(new SupabaseConfigurationError(), false)).toContain(
      "Supabase n'est pas configuré",
    );
  });

  it("redacts emails and URLs from development diagnostics", () => {
    const message = getAdminLoginErrorMessage(
      Object.assign(
        new Error("Request for https://example.supabase.co with test@example.com failed"),
        {
          code: "unexpected",
        },
      ),
      true,
    );

    expect(message).not.toContain("test@example.com");
    expect(message).not.toContain("https://example.supabase.co");
    expect(message).toContain("[e-mail masqué]");
    expect(message).toContain("[URL masquée]");
  });

  it("redacts credentials and tokens from development diagnostics", () => {
    const message = getAdminLoginErrorMessage(
      Object.assign(new Error("token=secret-value Bearer eyJabcdefghijk.secret.signature"), {
        code: "sb_publishable_test-value",
      }),
      true,
    );

    expect(message).not.toContain("secret-value");
    expect(message).not.toContain("eyJabcdefghijk");
    expect(message).not.toContain("sb_publishable_test-value");
    expect(message).toContain("[masqué]");
    expect(message).toContain("[clé masquée]");
  });
});
