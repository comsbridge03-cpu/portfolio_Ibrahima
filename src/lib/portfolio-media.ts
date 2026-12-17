import { getBrowserSupabaseClient } from "./supabase-browser";
import { createFlatStoragePath, validateStorageFile } from "./admin-storage";
import type { ProjectMedia } from "./portfolio-schema";

export const PORTFOLIO_MEDIA_BUCKET = "portfolio-media";
export const MAX_PHOTO_SIZE = 10 * 1024 * 1024;
export const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

export type PortfolioMediaKind = "photos" | "videos";

export interface PortfolioMediaItem {
  path: string;
  name: string;
  url: string;
  createdAt: string | null;
}

const acceptedFileTypes: Record<
  string,
  { kind: PortfolioMediaKind; mimeTypes: readonly string[] }
> = {
  jpg: { kind: "photos", mimeTypes: ["image/jpeg"] },
  jpeg: { kind: "photos", mimeTypes: ["image/jpeg"] },
  png: { kind: "photos", mimeTypes: ["image/png"] },
  webp: { kind: "photos", mimeTypes: ["image/webp"] },
  gif: { kind: "photos", mimeTypes: ["image/gif"] },
  mp4: { kind: "videos", mimeTypes: ["video/mp4"] },
  webm: { kind: "videos", mimeTypes: ["video/webm"] },
  mov: { kind: "videos", mimeTypes: ["video/quicktime"] },
};

const maxFileSizes: Record<PortfolioMediaKind, number> = {
  photos: MAX_PHOTO_SIZE,
  videos: MAX_VIDEO_SIZE,
};

export function validatePortfolioMediaFile(
  file: Pick<File, "name" | "size" | "type">,
  kind: PortfolioMediaKind,
) {
  const extension = file.name.split(".").at(-1)?.toLocaleLowerCase() ?? "";
  const acceptedType = acceptedFileTypes[extension];
  const mimeType = file.type.toLocaleLowerCase();
  if (
    !acceptedType ||
    acceptedType.kind !== kind ||
    (mimeType !== "" && !acceptedType.mimeTypes.includes(mimeType))
  ) {
    throw new Error(
      kind === "photos"
        ? "Choisissez une photo au format JPG, PNG, WebP ou GIF."
        : "Choisissez une vidéo au format MP4, WebM ou MOV.",
    );
  }
  if (file.size <= 0) {
    throw new Error("Le fichier sélectionné est vide.");
  }
  validateStorageFile(file, maxFileSizes[kind]);
}

export function getPortfolioMediaMimeType(file: Pick<File, "name" | "type">) {
  const extension = file.name.split(".").at(-1)?.toLocaleLowerCase() ?? "";
  const acceptedType = acceptedFileTypes[extension];
  const mimeType = acceptedType?.mimeTypes[0];
  if (!mimeType || (file.type && !acceptedType.mimeTypes.includes(file.type.toLocaleLowerCase()))) {
    throw new Error("Le type de fichier ne correspond pas à son extension.");
  }
  return mimeType;
}

export function createPortfolioMediaPath(kind: PortfolioMediaKind, file: File) {
  return createFlatStoragePath(kind, file);
}

export function createProjectMediaPath(projectId: string, file: File) {
  if (!/^[a-zA-Z0-9_-]+$/.test(projectId)) {
    throw new Error("L’identifiant du projet est invalide.");
  }
  return createFlatStoragePath(`projects/${projectId}`, file);
}

export async function getProjectMediaUrl(path: string) {
  const { data, error } = await getBrowserSupabaseClient()
    .storage.from(PORTFOLIO_MEDIA_BUCKET)
    .createSignedUrl(path, 60 * 60);
  if (error) {
    throw new Error("Ce média n’est pas accessible selon les règles Supabase Storage.", {
      cause: error,
    });
  }
  return data.signedUrl;
}

export function getProjectMediaLabel(media: Pick<ProjectMedia, "alt" | "name">) {
  return media.alt?.trim() || media.name;
}

export function getPortfolioMediaLabel(name: string) {
  return name.replace(/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}-/i, "") || name;
}

export async function listPortfolioMedia(kind: PortfolioMediaKind) {
  const bucket = getBrowserSupabaseClient().storage.from(PORTFOLIO_MEDIA_BUCKET);
  const files: PortfolioMediaItem[] = [];
  const pageSize = 100;
  let offset = 0;

  while (true) {
    const { data, error } = await bucket.list(kind, {
      limit: pageSize,
      offset,
      sortBy: { column: "created_at", order: "desc" },
    });
    if (error) {
      const message =
        error.message.toLocaleLowerCase().includes("bucket not found") ||
        error.message.toLocaleLowerCase().includes("bucket does not exist")
          ? "Le bucket Supabase Storage « portfolio-media » n’est pas encore configuré."
          : `La galerie ${kind === "photos" ? "photo" : "vidéo"} n’a pas pu être chargée.`;
      throw new Error(message, { cause: error });
    }

    for (const file of data) {
      if (!file.id) continue;
      const path = `${kind}/${file.name}`;
      const publicUrl = bucket.getPublicUrl(path).data.publicUrl;
      if (!publicUrl) {
        throw new Error(`L’URL publique du fichier « ${file.name} » n’a pas pu être créée.`);
      }
      files.push({
        name: file.name,
        createdAt: file.created_at,
        path,
        url: publicUrl,
      });
    }

    if (data.length < pageSize) break;
    offset += data.length;
  }

  return files;
}
