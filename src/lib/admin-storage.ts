import { getBrowserSupabaseClient } from "./supabase-browser";
import { getSupabaseConfig } from "./supabase-config";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export function validateStorageFile(file: File) {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Le fichier dépasse la limite de 10 Mo.");
  }
}

export function createStoragePath(file: File) {
  const safeName = file.name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(-120);

  return `${crypto.randomUUID()}/${safeName || "fichier"}`;
}

export async function uploadAdminFile(
  bucket: string,
  path: string,
  file: File,
  onProgress: (progress: number) => void,
) {
  validateStorageFile(file);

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
    request.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    request.setRequestHeader("x-upsert", "true");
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
      reject(new Error("Le stockage a refusé le téléversement du fichier."));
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
    throw new Error("L’enregistrement a été supprimé, mais un fichier n’a pas pu être supprimé.", {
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
