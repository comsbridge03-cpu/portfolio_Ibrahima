import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import type { ResourceCategory } from "@/lib/admin-content";
import { getErrorMessage, slugify } from "@/lib/admin-content";
import { requireAdminRoute } from "@/lib/admin-route";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";

export const Route = createFileRoute("/admin/categories")({
  beforeLoad: requireAdminRoute,
  head: () => ({
    meta: [
      { title: "Catégories de ressources | Administration" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ResourceCategoriesPage,
});

function ResourceCategoriesPage() {
  const { adminEmail } = Route.useRouteContext();
  const [categories, setCategories] = useState<ResourceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [position, setPosition] = useState("0");
  const [published, setPublished] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadCategories() {
    setLoading(true);
    setErrorMessage("");
    try {
      const { data, error } = await getBrowserSupabaseClient()
        .from("resource_categories")
        .select("*")
        .order("position", { ascending: true })
        .order("name", { ascending: true });
      if (error) {
        throw error;
      }
      setCategories(data ?? []);
    } catch (error) {
      console.error("Failed to load resource categories.", error);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadCategories();
  }, []);

  function resetForm() {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setPosition("0");
    setPublished(false);
  }

  function editCategory(category: ResourceCategory) {
    setEditingId(category.id);
    setName(category.name);
    setSlug(category.slug);
    setDescription(category.description ?? "");
    setPosition(String(category.position));
    setPublished(category.is_published);
    setErrorMessage("");
    setSuccessMessage("");
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage("");
    setSuccessMessage("");

    const categorySlug = slugify(slug || name);
    const parsedPosition = Number(position);
    if (!categorySlug) {
      setErrorMessage("Le nom doit contenir au moins une lettre ou un chiffre.");
      setPending(false);
      return;
    }
    if (!Number.isInteger(parsedPosition)) {
      setErrorMessage("L’ordre doit être un nombre entier.");
      setPending(false);
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        slug: categorySlug,
        description: description.trim() || null,
        position: parsedPosition,
        is_published: published,
      };
      const supabase = getBrowserSupabaseClient();
      const result = editingId
        ? await supabase
            .from("resource_categories")
            .update(payload)
            .eq("id", editingId)
            .select("id")
            .single()
        : await supabase.from("resource_categories").insert(payload).select("id").single();
      if (result.error) {
        throw result.error;
      }

      setSuccessMessage(editingId ? "Catégorie mise à jour." : "Catégorie créée.");
      resetForm();
      await loadCategories();
    } catch (error) {
      console.error("Failed to save resource category.", error);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(category: ResourceCategory) {
    if (!window.confirm(`Supprimer la catégorie « ${category.name} » ?`)) {
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");
    try {
      const { error } = await getBrowserSupabaseClient()
        .from("resource_categories")
        .delete()
        .eq("id", category.id);
      if (error) {
        throw error;
      }
      setSuccessMessage("Catégorie supprimée.");
      if (editingId === category.id) {
        resetForm();
      }
      await loadCategories();
    } catch (error) {
      console.error("Failed to delete resource category.", error);
      setErrorMessage(getErrorMessage(error));
    }
  }

  return (
    <AdminShell active="categories" adminEmail={adminEmail} title="Catégories de ressources">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Catégories</h2>
              <p className="mt-1 text-sm text-slate-600">
                Classez et ordonnez les ressources pédagogiques.
              </p>
            </div>
            <button
              className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => {
                resetForm();
                setErrorMessage("");
                setSuccessMessage("");
              }}
              type="button"
            >
              Nouvelle catégorie
            </button>
          </div>

          {loading ? (
            <p className="mt-6 text-sm text-slate-600" role="status">
              Chargement…
            </p>
          ) : categories.length === 0 ? (
            <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              Aucune catégorie n’a encore été créée.
            </p>
          ) : (
            <ul className="mt-5 divide-y divide-slate-100">
              {categories.map((category) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                  key={category.id}
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">{category.name}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {category.slug} · ordre d’affichage : {category.position} ·{" "}
                      {category.is_published ? "publiée" : "masquée"}
                    </p>
                    {category.description && (
                      <p className="mt-1 text-sm text-slate-600">{category.description}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      className="min-h-9 rounded-lg border border-slate-300 px-3 text-sm hover:bg-slate-50"
                      onClick={() => editCategory(category)}
                      type="button"
                    >
                      Modifier
                    </button>
                    <button
                      className="min-h-9 rounded-lg border border-red-200 px-3 text-sm text-red-700 hover:bg-red-50"
                      onClick={() => void handleDelete(category)}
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
            {editingId ? "Modifier la catégorie" : "Créer une catégorie"}
          </h2>
          <form className="mt-5 space-y-4" onSubmit={handleSave}>
            <label className="block text-sm font-medium text-slate-700">
              Nom
              <input
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-slate-900"
                maxLength={100}
                onChange={(event) => setName(event.currentTarget.value)}
                required
                value={name}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Adresse courte de la catégorie
              <input
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-slate-900"
                onChange={(event) => setSlug(event.currentTarget.value)}
                placeholder={slugify(name)}
                value={slug}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Description
              <textarea
                className="mt-1.5 min-h-24 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                maxLength={1000}
                onChange={(event) => setDescription(event.currentTarget.value)}
                value={description}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Position d’affichage
              <input
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-slate-900"
                onChange={(event) => setPosition(event.currentTarget.value)}
                required
                type="number"
                value={position}
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                checked={published}
                onChange={(event) => setPublished(event.currentTarget.checked)}
                type="checkbox"
              />
              Catégorie visible publiquement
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
                {pending ? "Enregistrement…" : editingId ? "Enregistrer" : "Créer"}
              </button>
              {editingId && (
                <button
                  className="min-h-11 rounded-lg border border-slate-300 px-4 font-medium text-slate-700"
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
