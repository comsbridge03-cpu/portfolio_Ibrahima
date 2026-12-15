import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { getErrorMessage, parseMaintenanceSetting } from "@/lib/admin-content";
import { requireAdminRoute } from "@/lib/admin-route";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";

export const Route = createFileRoute("/admin/maintenance")({
  beforeLoad: requireAdminRoute,
  head: () => ({
    meta: [
      { title: "Mode maintenance | Administration" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: MaintenanceSettingsPage,
});

function MaintenanceSettingsPage() {
  const { adminEmail } = Route.useRouteContext();
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState("");
  const [settingExists, setSettingExists] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadSetting() {
    setLoading(true);
    setErrorMessage("");
    try {
      const { data, error } = await getBrowserSupabaseClient()
        .from("site_settings")
        .select("key,value")
        .eq("key", "maintenance")
        .maybeSingle();
      if (error) {
        throw error;
      }
      setSettingExists(Boolean(data));
      const setting = parseMaintenanceSetting(data?.value);
      setEnabled(setting.enabled);
      setMessage(setting.message);
    } catch (error) {
      console.error("Failed to load maintenance settings.", error);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadSetting();
  }, []);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const supabase = getBrowserSupabaseClient();
      const payload = {
        value: { enabled, message: message.trim() },
        is_public: true,
      };
      const result = settingExists
        ? await supabase
            .from("site_settings")
            .update(payload)
            .eq("key", "maintenance")
            .select("key")
            .single()
        : await supabase
            .from("site_settings")
            .insert({ key: "maintenance", ...payload })
            .select("key")
            .single();
      if (result.error) {
        throw result.error;
      }

      setSettingExists(true);
      setSuccessMessage("Paramètres de maintenance enregistrés.");
    } catch (error) {
      console.error("Failed to save maintenance settings.", error);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AdminShell active="maintenance" adminEmail={adminEmail} title="Mode maintenance">
      <section className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <h2 className="text-xl font-semibold text-slate-900">Disponibilité du portfolio</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Définissez le statut du mode maintenance et le message destiné aux visiteurs.
        </p>

        {loading ? (
          <p className="mt-6 text-sm text-slate-600" role="status">
            Chargement…
          </p>
        ) : (
          <form className="mt-6 space-y-5" onSubmit={handleSave}>
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4">
              <input
                checked={enabled}
                className="mt-1 h-4 w-4 accent-[#1C398F]"
                onChange={(event) => setEnabled(event.currentTarget.checked)}
                type="checkbox"
              />
              <span>
                <span className="block font-semibold text-slate-900">
                  {enabled ? "Mode maintenance sélectionné" : "Mode maintenance désactivé"}
                </span>
                <span className="mt-1 block text-sm text-slate-600">
                  {enabled
                    ? "Cette option n’est pas encore appliquée au site."
                    : "Le portfolio reste accessible aux visiteurs."}
                </span>
              </span>
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Message destiné aux visiteurs
              <textarea
                className="mt-1.5 min-h-32 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                maxLength={1000}
                onChange={(event) => setMessage(event.currentTarget.value)}
                placeholder="Le site est temporairement indisponible. Merci de revenir bientôt."
                value={message}
              />
            </label>

            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Le mode maintenance n’est pas encore appliqué au site. Le portfolio restera accessible
              aux visiteurs, même si cette option est activée.
            </p>

            {errorMessage && (
              <p
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                role="alert"
              >
                {errorMessage}
              </p>
            )}
            {successMessage && (
              <p
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
                role="status"
              >
                {successMessage}
              </p>
            )}
            <button
              className="min-h-11 w-full rounded-lg bg-[#1C398F] px-4 font-semibold text-white hover:bg-[#172f76] disabled:opacity-60 sm:w-auto"
              disabled={pending}
              type="submit"
            >
              {pending ? "Enregistrement…" : "Enregistrer les paramètres"}
            </button>
          </form>
        )}
      </section>
    </AdminShell>
  );
}
