import { SupabaseConfigurationError } from "./supabase-config";

type ErrorDetails = {
  code?: string;
  message?: string;
  name?: string;
  status?: number;
};

function getErrorDetails(error: unknown): ErrorDetails {
  if (typeof error !== "object" || error === null) {
    return {};
  }

  const code = "code" in error ? error.code : undefined;
  const message = "message" in error ? error.message : undefined;
  const name = "name" in error ? error.name : undefined;
  const status = "status" in error ? error.status : undefined;

  const details: ErrorDetails = {};
  if (typeof code === "string") details.code = code;
  if (typeof message === "string") details.message = message;
  if (typeof name === "string") details.name = name;
  if (typeof status === "number") details.status = status;
  return details;
}

function sanitizeDiagnostic(value: string) {
  return value
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[e-mail masqué]")
    .replace(/https?:\/\/\S+/gi, "[URL masquée]")
    .replace(/\bBearer\s+\S+/gi, "Bearer [jeton masqué]")
    .replace(/\b(password|token|apikey|authorization)\s*[:=]\s*[^,\s;]+/gi, "$1=[masqué]")
    .replace(
      /\b(?:eyJ[A-Za-z0-9_-]{10,}|sb_(?:publishable|secret)_[A-Za-z0-9_-]+)\b/g,
      "[clé masquée]",
    )
    .slice(0, 240);
}

export function getAdminLoginErrorMessage(error: unknown, isDevelopment: boolean) {
  if (error instanceof SupabaseConfigurationError) {
    return error.message;
  }

  const details = getErrorDetails(error);
  const errorMessage = details.message ?? "";
  const code = details.code?.toLowerCase();
  const name = details.name?.toLowerCase();
  const isNetworkError =
    name === "typeerror" ||
    name === "authretryablefetcherror" ||
    code === "fetch_error" ||
    details.status === 0 ||
    /failed to fetch|fetch failed|networkerror|network request failed|load failed/i.test(
      errorMessage,
    );

  let message: string;
  if (code === "invalid_credentials") {
    message = "Adresse e-mail ou mot de passe incorrect.";
  } else if (code === "email_not_confirmed") {
    message = "Cette adresse e-mail n’a pas été confirmée. Vérifiez votre boîte de réception.";
  } else if (isNetworkError) {
    message =
      "Impossible de joindre Supabase. Vérifiez votre connexion et la configuration du projet.";
  } else {
    message = "La connexion est momentanément impossible. Réessayez plus tard.";
  }

  if (!isDevelopment) {
    return message;
  }

  const diagnostic = [
    details.code ? `code=${sanitizeDiagnostic(details.code)}` : undefined,
    details.status !== undefined ? `status=${details.status}` : undefined,
    details.name ? `type=${sanitizeDiagnostic(details.name)}` : undefined,
    errorMessage ? sanitizeDiagnostic(errorMessage) : undefined,
  ]
    .filter(Boolean)
    .join(" · ");

  return diagnostic ? `${message} (diagnostic : ${diagnostic})` : message;
}
