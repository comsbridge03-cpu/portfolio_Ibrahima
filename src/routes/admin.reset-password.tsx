import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { KeyRound, LoaderCircle, LockKeyhole } from "lucide-react";
import { useState, type FormEvent } from "react";

import { getBrowserSupabaseClient } from "@/lib/supabase-browser";
import { SupabaseConfigurationError } from "@/lib/supabase-config";

export const Route = createFileRoute("/admin/reset-password")({
  head: () => ({
    meta: [
      { title: "Réinitialiser le mot de passe | Ibrahima Ndiaye" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ResetAdminPasswordPage,
});

function ResetAdminPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (password !== confirmation) {
      setErrorMessage("Les mots de passe ne correspondent pas.");
      return;
    }

    setPending(true);
    try {
      const supabase = getBrowserSupabaseClient();
      const { data, error: sessionError } = await supabase.auth.getUser();
      if (sessionError || !data.user) {
        setErrorMessage("Ce lien est invalide ou expiré. Demandez-en un nouveau.");
        return;
      }

      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMessage("Le mot de passe n’a pas pu être mis à jour. Demandez un nouveau lien.");
        return;
      }

      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        console.error(
          "Password changed, but signing out the recovery session failed.",
          signOutError,
        );
      }

      await navigate({ to: "/admin/login" });
    } catch (error) {
      console.error("Admin password recovery failed.", error);
      setErrorMessage(
        error instanceof SupabaseConfigurationError
          ? error.message
          : "La réinitialisation est momentanément impossible. Réessayez plus tard.",
      );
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
          <h1 className="text-3xl font-bold text-slate-900">Nouveau mot de passe</h1>
          <p className="mt-2 text-sm text-slate-600">
            Choisissez un mot de passe fort d’au moins 12 caractères pour votre compte
            administrateur.
          </p>
        </div>
        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label
              htmlFor="new-password"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Nouveau mot de passe
            </label>
            <div className="relative">
              <LockKeyhole
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <input
                autoComplete="new-password"
                className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 text-slate-900 outline-none transition focus:border-[#1C398F] focus:ring-2 focus:ring-[#1C398F]/20"
                id="new-password"
                minLength={12}
                onChange={(event) => setPassword(event.currentTarget.value)}
                required
                type="password"
                value={password}
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="confirm-password"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Confirmer le mot de passe
            </label>
            <input
              autoComplete="new-password"
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 outline-none transition focus:border-[#1C398F] focus:ring-2 focus:ring-[#1C398F]/20"
              id="confirm-password"
              minLength={12}
              onChange={(event) => setConfirmation(event.currentTarget.value)}
              required
              type="password"
              value={confirmation}
            />
          </div>
          {errorMessage && (
            <p
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              role="alert"
            >
              {errorMessage}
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
            {pending ? "Mise à jour…" : "Enregistrer le mot de passe"}
          </button>
        </form>
      </section>
    </main>
  );
}
