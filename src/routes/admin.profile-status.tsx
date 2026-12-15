import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import type { ProfileStatus } from "@/lib/admin-content";
import { getProfileStatusErrorMessage } from "@/lib/admin-content";
import { requireAdminRoute } from "@/lib/admin-route";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";

export const Route = createFileRoute("/admin/profile-status")({
  beforeLoad: requireAdminRoute,
  head: () => ({
    meta: [
      { title: "Statut professionnel | Administration" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ProfileStatusPage,
});

const statuses = [
  { value: "employed", label: "En poste" },
  { value: "internship", label: "En stage" },
  { value: "available", label: "Disponible" },
  { value: "freelance", label: "Disponible en freelance" },
] as const;

function ProfileStatusPage() {
  const { adminEmail } = Route.useRouteContext();
  const [records, setRecords] = useState<ProfileStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [editing, setEditing] = useState<ProfileStatus | null>(null);
  const [label, setLabel] = useState("");
  const [status, setStatus] = useState("available");
  const [message, setMessage] = useState("");
  const [published, setPublished] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadStatuses() {
    setLoading(true);
    setErrorMessage("");
    try {
      const { data, error } = await getBrowserSupabaseClient()
        .from("profile_status")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) {
        throw error;
      }
      setRecords(data ?? []);
    } catch (error) {
      console.error("Failed to load professional statuses.", error);
      setErrorMessage(getProfileStatusErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadStatuses();
  }, []);

  function resetForm() {
    setEditing(null);
    setLabel("");
    setStatus("available");
    setMessage("");
    setPublished(false);
  }

  function editRecord(record: ProfileStatus) {
    setEditing(record);
    setLabel(record.label);
    setStatus(record.status);
    setMessage(record.message ?? "");
    setPublished(record.is_published);
    setErrorMessage("");
    setSuccessMessage("");
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage("");
    setSuccessMessage("");

    const statusLabel = label.trim() || statuses.find((item) => item.value === status)?.label;
    if (!statusLabel) {
      setErrorMessage("Saisissez un libellé pour ce statut.");
      setPending(false);
      return;
    }

    try {
      const supabase = getBrowserSupabaseClient();
      if (published) {
        const { error: hideOtherRecordsError } = await supabase
          .from("profile_status")
          .update({ is_published: false })
          .neq("id", editing?.id ?? "00000000-0000-0000-0000-000000000000");
        if (hideOtherRecordsError) {
          throw hideOtherRecordsError;
        }
      }

      const payload = {
        label: statusLabel,
        status,
        message: message.trim() || null,
        is_published: published,
      };
      const result = editing
        ? await supabase
            .from("profile_status")
            .update(payload)
            .eq("id", editing.id)
            .select("id")
            .single()
        : await supabase.from("profile_status").insert(payload).select("id").single();
      if (result.error) {
        throw result.error;
      }

      setSuccessMessage(editing ? "Statut mis à jour." : "Statut créé.");
      resetForm();
      await loadStatuses();
    } catch (error) {
      console.error("Failed to save professional status.", error);
      setErrorMessage(getProfileStatusErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(record: ProfileStatus) {
    if (!window.confirm(`Supprimer le statut « ${record.label} » ?`)) {
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");
    try {
      const { error } = await getBrowserSupabaseClient()
        .from("profile_status")
        .delete()
        .eq("id", record.id);
      if (error) {
        throw error;
      }
      setSuccessMessage("Statut supprimé.");
      if (editing?.id === record.id) {
        resetForm();
      }
      await loadStatuses();
    } catch (error) {
      console.error("Failed to delete professional status.", error);
      setErrorMessage(getProfileStatusErrorMessage(error));
    }
  }

  return (
    <AdminShell active="status" adminEmail={adminEmail} title="Statut professionnel">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Statuts enregistrés</h2>
              <p className="mt-1 text-sm text-slate-600">
                Un seul statut peut être publié à la fois.
              </p>
            </div>
            <button
              className="min-h-10 rounded-lg bg-[#1C398F] px-4 text-sm font-semibold text-white hover:bg-[#172f76]"
              onClick={() => {
                resetForm();
                setErrorMessage("");
                setSuccessMessage("");
              }}
              type="button"
            >
              Nouveau statut
            </button>
          </div>

          {loading ? (
            <p className="mt-6 text-sm text-slate-600" role="status">
              Chargement…
            </p>
          ) : records.length === 0 ? (
            <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              Aucun statut n’a encore été enregistré.
            </p>
          ) : (
            <ul className="mt-5 divide-y divide-slate-100">
              {records.map((record) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                  key={record.id}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{record.label}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {statuses.find((item) => item.value === record.status)?.label ??
                        record.status}{" "}
                      · {record.is_published ? "badge publié" : "badge masqué"}
                    </p>
                    {record.message && (
                      <p className="mt-1 text-sm text-slate-600">{record.message}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      className="min-h-9 rounded-lg border border-slate-300 px-3 text-sm hover:bg-slate-50"
                      onClick={() => editRecord(record)}
                      type="button"
                    >
                      Modifier
                    </button>
                    <button
                      className="min-h-9 rounded-lg border border-red-200 px-3 text-sm text-red-700 hover:bg-red-50"
                      onClick={() => void handleDelete(record)}
                      type="button"
                    >
                      Supprimer
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            {editing ? "Modifier le statut" : "Nouveau statut"}
          </h2>
          <form className="mt-5 space-y-4" onSubmit={handleSave}>
            <label className="block text-sm font-medium text-slate-700">
              Statut professionnel
              <select
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3"
                onChange={(event) => {
                  setStatus(event.currentTarget.value);
                  if (!label.trim()) {
                    setLabel(
                      statuses.find((item) => item.value === event.currentTarget.value)?.label ??
                        "",
                    );
                  }
                }}
                value={status}
              >
                {statuses.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
                {!statuses.some((item) => item.value === status) && (
                  <option value={status}>{status}</option>
                )}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Texte du badge
              <input
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3"
                maxLength={100}
                onChange={(event) => setLabel(event.currentTarget.value)}
                required
                value={label}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Message complémentaire
              <textarea
                className="mt-1.5 min-h-24 w-full rounded-lg border border-slate-300 px-3 py-2"
                maxLength={1000}
                onChange={(event) => setMessage(event.currentTarget.value)}
                value={message}
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                checked={published}
                onChange={(event) => setPublished(event.currentTarget.checked)}
                type="checkbox"
              />
              Afficher le badge sur le portfolio
            </label>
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
            <div className="flex gap-2">
              <button
                className="min-h-11 flex-1 rounded-lg bg-[#1C398F] px-4 font-semibold text-white hover:bg-[#172f76] disabled:opacity-60"
                disabled={pending}
                type="submit"
              >
                {pending ? "Enregistrement…" : editing ? "Enregistrer" : "Créer"}
              </button>
              {editing && (
                <button
                  className="min-h-11 rounded-lg border border-slate-300 px-4"
                  onClick={resetForm}
                  type="button"
                >
                  Annuler
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
    </AdminShell>
  );
}
