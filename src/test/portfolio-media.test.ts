import { describe, expect, it } from "vitest";

import {
  getPortfolioMediaLabel,
  getPortfolioMediaMimeType,
  MAX_PHOTO_SIZE,
  MAX_VIDEO_SIZE,
  validatePortfolioMediaFile,
} from "@/lib/portfolio-media";
import { getStorageUploadErrorMessage } from "@/lib/admin-storage";

describe("portfolio media validation", () => {
  it.each([
    ["photos", "photo.jpg", "image/jpeg"],
    ["photos", "photo.jpeg", "image/jpeg"],
    ["photos", "photo.png", "image/png"],
    ["photos", "photo.webp", "image/webp"],
    ["photos", "photo.gif", "image/gif"],
    ["videos", "video.mp4", "video/mp4"],
    ["videos", "video.webm", "video/webm"],
    ["videos", "video.mov", "video/quicktime"],
  ] as const)("accepts %s file %s with MIME type %s", (kind, name, type) => {
    expect(() => validatePortfolioMediaFile({ name, size: 1024, type }, kind)).not.toThrow();
    expect(getPortfolioMediaMimeType({ name, type })).toBe(type);
  });

  it("rejects unsupported types and files above the per-kind limit", () => {
    expect(() =>
      validatePortfolioMediaFile(
        { name: "document.pdf", size: 1024, type: "application/pdf" },
        "photos",
      ),
    ).toThrow("Choisissez une photo");
    expect(() =>
      validatePortfolioMediaFile(
        { name: "photo.jpg", size: MAX_PHOTO_SIZE + 1, type: "image/jpeg" },
        "photos",
      ),
    ).toThrow("10 Mo");
    expect(() =>
      validatePortfolioMediaFile(
        { name: "video.mp4", size: MAX_VIDEO_SIZE + 1, type: "video/mp4" },
        "videos",
      ),
    ).toThrow("50 Mo");
    expect(() =>
      validatePortfolioMediaFile({ name: "photo.jpg", size: 1024, type: "image/png" }, "photos"),
    ).toThrow("Choisissez une photo");
  });

  it("shows original filenames instead of storage prefixes", () => {
    expect(getPortfolioMediaLabel("5a2a3c84-4198-4efb-9a75-f4da09df2a12-photo-de-dakar.jpg")).toBe(
      "photo-de-dakar.jpg",
    );
  });

  it("explains when Supabase Storage has no configured media bucket", () => {
    expect(
      getStorageUploadErrorMessage(400, '{"statusCode":"404","error":"Bucket not found"}'),
    ).toBe("Le bucket Supabase Storage « portfolio-media » n’est pas configuré.");
  });

  it("explains when a Storage policy calls the incompatible admin function", () => {
    expect(
      getStorageUploadErrorMessage(
        400,
        'There is a database schema mismatch in a trigger or RLS policy: SQL function "is_portfolio_admin" during startup',
      ),
    ).toBe(
      "Une règle RLS de Storage appelle la fonction « is_portfolio_admin », que Supabase ne parvient pas à résoudre. Corrigez la règle pour utiliser public.is_admin(), la fonction d’administration du projet.",
    );
  });
});
