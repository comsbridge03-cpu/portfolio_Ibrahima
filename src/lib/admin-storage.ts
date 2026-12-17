import { getBrowserSupabaseClient } from "./supabase-browser";
import { getSupabaseConfig } from "./supabase-config";

const DEFAULT_MAX_FILE_SIZE = 10 * 1024 * 1024;

export function getStorageUploadErrorMessage(status: number, responseText: string) {
  let detail = responseText.trim();
  if (detail) {
    try {
      const payload: unknown = JSON.parse(detail);
      if (payload && typeof payload === "object") {
        const record = payload as Record<string, unknown>;
        if (typeof record["message"] === "string") detail = record["message"];
        else if (typeof record["error"] === "string") detail = record["error"];
      }
    } catch {
      detail = responseText.trim();
    }
  }

  const normalizedDetail = detail.toLocaleLowerCase();
  if (
    normalizedDetail.includes("bucket not found") ||
    normalizedDetail.includes("bucket does not exist")
  ) {
    return "Le bucket Supabase Storage « portfolio-media » n’est pas configuré.";
  }
  if (normalizedDetail.includes("is_portfolio_admin")) {
    return "Une règle RLS de Storage appelle la fonction « is_portfolio_admin », que Supabase ne parvient pas à résoudre. Corrigez la règle pour utiliser public.is_admin(), la fonction d’administration du projet.";
  }
  if (normalizedDetail.includes("row-level security") || normalizedDetail.includes("policy")) {
    return `Les règles de sécurité Supabase Storage refusent cet ajout.${detail ? ` Détail : ${detail.slice(0, 160)}` : ""}`;
  }
  if (status === 413 || normalizedDetail.includes("file size")) {
    return "Le fichier dépasse la limite autorisée par le stockage Supabase.";
  }
  return `Le stockage a refusé le téléversement (HTTP ${status}).${detail ? ` ${detail.slice(0, 200)}` : ""}`;
}

function sanitizeFileName(name: string) {
  const safeName = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(-120);

  return safeName || "fichier";
}

export function validateStorageFile(file: Pick<File, "size">, maxFileSize = DEFAULT_MAX_FILE_SIZE) {
  if (file.size > maxFileSize) {
    const maxSizeInMb = Math.floor(maxFileSize / (1024 * 1024));
    throw new Error(`Le fichier dépasse la limite de ${maxSizeInMb} Mo.`);
  }
}

export function createStoragePath(file: File) {
  return `${crypto.randomUUID()}/${sanitizeFileName(file.name)}`;
}

export function createFlatStoragePath(folder: string, file: File) {
  return `${folder}/${crypto.randomUUID()}-${sanitizeFileName(file.name)}`;
}

export async function uploadAdminFile(
  bucket: string,
  path: string,
  file: File,
  onProgress: (progress: number) => void,
  maxFileSize = DEFAULT_MAX_FILE_SIZE,
  contentType = file.type || "application/octet-stream",
) {
  validateStorageFile(file, maxFileSize);

  const supabase = getBrowserSupabaseClient();
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error("La session administrateur n’a pas pu être vérifiée.", { cause: error });
  }
  if (!data.session) {
    throw new Error("Votre session a expiré. Reconnectez-vous.");
  }

  const { url, anonKey } = getSupabaseConfig();
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  const endpoint = `${url.replace(/\/+$/, "")}/storage/v1/object/${encodeURIComponent(bucket)}/${encodedPath}`;

  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", endpoint);
    request.setRequestHeader("apikey", anonKey);
    request.setRequestHeader("Authorization", `Bearer ${data.session.access_token}`);
    request.setRequestHeader("Content-Type", contentType);
    request.setRequestHeader("x-upsert", "false");
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress(100);
        resolve();
        return;
      }
      reject(new Error(getStorageUploadErrorMessage(request.status, request.responseText)));
    };
    request.onerror = () => reject(new Error("Le téléversement a échoué à cause du réseau."));
    request.onabort = () => reject(new Error("Le téléversement a été annulé."));
    request.send(file);
  });
}

export async function removeAdminFiles(bucket: string, paths: Array<string | null | undefined>) {
  const storedPaths = paths.filter((path): path is string => Boolean(path));
  if (storedPaths.length === 0) {
    return;
  }

  const { error } = await getBrowserSupabaseClient().storage.from(bucket).remove(storedPaths);
  if (error) {
    throw new Error("Le fichier n’a pas pu être supprimé du stockage.", {
      cause: error,
    });
  }
}

export async function getAdminFileUrl(bucket: string, path: string) {
  const { data, error } = await getBrowserSupabaseClient()
    .storage.from(bucket)
    .createSignedUrl(path, 60 * 60);
  if (error) {
    throw new Error("Le lien temporaire du fichier n’a pas pu être créé.", { cause: error });
  }
  return data.signedUrl;
}
