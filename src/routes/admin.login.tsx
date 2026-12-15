import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";

import { getAdminSession } from "@/lib/admin-auth.server";
import { getAdminLoginErrorMessage } from "@/lib/admin-login-error";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";

export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [
      { title: "Connexion administrateur | Ibrahima Ndiaye" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage("");
    setSuccessMessage("");

    let supabase: ReturnType<typeof getBrowserSupabaseClient> | undefined;
    let authenticated = false;

    try {
      supabase = getBrowserSupabaseClient();

      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/admin/reset-password`,
        });

        if (error) {
          throw error;
        }

        setSuccessMessage(
          "Si cette adresse correspond à un compte administrateur, un lien de réinitialisation lui sera envoyé.",
        );
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setErrorMessage(getAdminLoginErrorMessage(error, import.meta.env.DEV));
        return;
      }

      authenticated = true;
      const admin = await getAdminSession();
      if (!admin) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          console.error("Failed to clear a non-admin Supabase session.", signOutError);
        }
        authenticated = false;
        setErrorMessage(
          "Connexion réussie, mais l’accès administrateur n’est pas autorisé pour ce compte. Vérifiez son rôle dans Supabase.",
        );
        return;
      }

      authenticated = false;
      await navigate({ to: "/admin" });
    } catch (error) {
      if (supabase && authenticated) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          console.error(
            "Failed to clear a Supabase session after an admin check error.",
            signOutError,
          );
        }
      }

      setErrorMessage(getAdminLoginErrorMessage(error, import.meta.env.DEV));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
        <Link
          to="/"
          aria-label="Retour au portfolio"
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1C398F] font-heading text-xl font-bold text-white"
        >
          IN
        </Link>
        <div className="mt-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#1C398F]">
            Ibrahima Ndiaye
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Espace d’administration</h1>
          <p className="mt-2 text-sm text-slate-600">
            {mode === "login"
              ? "Connectez-vous avec votre compte administrateur."
              : "Recevez un lien sécurisé pour réinitialiser votre mot de passe."}
          </p>
        </div>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Adresse e-mail
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <input
                autoComplete="email"
                className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 text-slate-900 outline-none transition focus:border-[#1C398F] focus:ring-2 focus:ring-[#1C398F]/20"
                id="admin-email"
                name="email"
                onChange={(event) => setEmail(event.currentTarget.value)}
                required
                type="email"
                value={email}
              />
            </div>
          </div>

          {mode === "login" && (
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Mot de passe
              </label>
              <div className="relative">
                <LockKeyhole
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden
                />
                <input
                  autoComplete="current-password"
                  className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-12 text-slate-900 outline-none transition focus:border-[#1C398F] focus:ring-2 focus:ring-[#1C398F]/20"
                  id="admin-password"
                  name="password"
                  onChange={(event) => setPassword(event.currentTarget.value)}
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                />
                <button
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  onClick={() => setShowPassword((visible) => !visible)}
                  type="button"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden />
                  )}
                </button>
              </div>
            </div>
          )}

          {errorMessage && (
            <p
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              role="alert"
            >
              {errorMessage}
            </p>
          )}
          {successMessage && (
            <p
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              role="status"
            >
              {successMessage}
            </p>
          )}

          <button
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1C398F] px-4 font-semibold text-white transition hover:bg-[#172f76] disabled:cursor-not-allowed disabled:opacity-60"
            disabled={pending}
            type="submit"
          >
            {pending ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <KeyRound className="h-4 w-4" aria-hidden />
            )}
            {pending
              ? "Veuillez patienter…"
              : mode === "login"
                ? "Se connecter"
                : "Envoyer le lien"}
          </button>
        </form>

        <div className="mt-5 text-center">
          <button
            className="text-sm font-medium text-[#1C398F] underline-offset-4 hover:underline"
            onClick={() => {
              setMode((current) => (current === "login" ? "reset" : "login"));
              setErrorMessage("");
              setSuccessMessage("");
            }}
            type="button"
          >
            {mode === "login" ? "Mot de passe oublié ?" : "Retour à la connexion"}
          </button>
        </div>

        <p className="mt-8 border-t border-slate-100 pt-5 text-center text-xs text-slate-500">
          Accès privé réservé à l’administrateur.
        </p>
      </section>
    </main>
  );
}
