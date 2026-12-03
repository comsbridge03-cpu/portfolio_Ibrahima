import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  ExternalLink,
  FileText,
  LogOut,
  Plus,
  Settings2,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { errorMessage, getSupabase, getSupabaseConfigError } from "@/lib/supabase";

export const Route = createFileRoute("/admin")({ component: AdminPage });

type Resource = {
  id: string;
  category_id: string | null;
  slug: string;
  title: string;
  summary: string | null;
  resource_type: "document" | "video" | "link" | "course" | "article";
  external_url: string | null;
  file_path: string | null;
  cover_path: string | null;
  position: number;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
};
type Certificate = {
  id: string;
  title: string;
  issuer: string;
  issued_on: string | null;
  expires_on: string | null;
  credential_id: string | null;
  credential_url: string | null;
  file_path: string | null;
  image_path: string | null;
  position: number;
  is_published: boolean;
  created_at: string;
};
type Category = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  is_published: boolean;
};
type ProfileStatus = {
  id: string;
  label: string;
  status: string;
  message: string | null;
  is_published: boolean;
};
type Classification = { module: string; theme: string; skill: string };
type ResourceDraft = Omit<Resource, "id" | "created_at"> & Classification;
type CertificateDraft = Omit<Certificate, "id" | "created_at">;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const FILE_TYPES = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.webp";
const CERTIFICATE_FILE_TYPES = ".pdf,.png,.jpg,.jpeg,.webp";
const tabs = ["Vue dâ€™ensemble", "Ressources", "Certifications", "Profil", "Maintenance"] as const;
type Tab = (typeof tabs)[number];

function AdminPage() {
  const supabase = getSupabase();
  const [userId, setUserId] = useState<string | null>(null);
  const [access, setAccess] = useState<"loading" | "signed-out" | "setup-password" | "denied" | "allowed">("loading");
  const [tab, setTab] = useState<Tab>("Vue dâ€™ensemble");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resources, setResources] = useState<Resource[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [profileStatus, setProfileStatus] = useState<ProfileStatus | null>(null);
  const [maintenance, setMaintenance] = useState(false);
  const [resourceForm, setResourceForm] = useState<Resource | null | undefined>(undefined);
  const [certificateForm, setCertificateForm] = useState<Certificate | null | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("Tous les modules");
  const [themeFilter, setThemeFilter] = useState("Toutes les thÃ©matiques");
  const [skillFilter, setSkillFilter] = useState("Toutes les compÃ©tences");

  async function loadData() {
    if (!supabase) return;
    const [resourceResult, categoryResult, certificateResult, statusResult, settingResult] =
      await Promise.all([
        supabase
          .from("learning_resources")
          .select("*")
          .order("position")
          .order("created_at", { ascending: false }),
        supabase.from("resource_categories").select("*").order("name"),
        supabase
          .from("certifications")
          .select("*")
          .order("position")
          .order("created_at", { ascending: false }),
        supabase
          .from("profile_status")
          .select("*")
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.from("site_settings").select("value").eq("key", "maintenance_mode").maybeSingle(),
      ]);
    const failure =
      resourceResult.error ??
      categoryResult.error ??
      certificateResult.error ??
      statusResult.error ??
      settingResult.error;
    if (failure) throw failure;
    setResources((resourceResult.data ?? []) as Resource[]);
    setCategories((categoryResult.data ?? []) as Category[]);
    setCertificates((certificateResult.data ?? []) as Certificate[]);
    setProfileStatus(statusResult.data as ProfileStatus | null);
    const value = settingResult.data?.value as { enabled?: boolean } | null;
    setMaintenance(Boolean(value?.enabled));
  }

  async function verifyUser(id: string | null) {
    if (!supabase) {
      setAccess("signed-out");
      return;
    }
    setUserId(id);
    if (!id) {
      setAccess("signed-out");
      return;
    }
    const { data, error: checkError } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", id)
      .maybeSingle();
    if (checkError) {
      setError(checkError.message);
      setAccess("denied");
      return;
    }
    if (!data) {
      const { data: userResult, error: userError } = await supabase.auth.getUser();
      if (!userError && userResult.user?.email?.toLowerCase() === "tontonkhalil2003@gmail.com") {
        setAccess("setup-password");
        return;
      }
      setAccess("denied");
      return;
    }
    try {
      await loadData();
      setAccess("allowed");
    } catch (cause) {
      setError(errorMessage(cause));
      setAccess("allowed");
    }
  }

  useEffect(() => {
    if (!supabase) {
      setAccess("signed-out");
      return;
    }
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) void verifyUser(data.session?.user.id ?? null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setAccess(session?.user ? "loading" : "signed-out");
        window.setTimeout(() => {
          if (active) void verifyUser(session?.user.id ?? null);
        }, 0);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
    // The client is a module singleton.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const values = new FormData(event.currentTarget);
    const { error: signInError } = await supabase!.auth.signInWithPassword({
      email: String(values.get("email")),
      password: String(values.get("password")),
    });
    if (signInError) setError("E-mail ou mot de passe incorrect.");
    setBusy(false);
  }

  async function requestInitialAdminLink() {
    if (!supabase) return { ok: false, message: getSupabaseConfigError() ?? "Configuration Supabase indisponible." };
    setBusy(true);
    const { error: linkError } = await supabase.auth.signInWithOtp({
      email: "tontonkhalil2003@gmail.com",
      options: { emailRedirectTo: window.location.origin + "/admin", shouldCreateUser: true },
    });
    setBusy(false);
    if (linkError) return { ok: false, message: "Le lien securise ne peut pas etre envoye. Verifie les reglages e-mail Supabase." };
    return { ok: true, message: "Un lien de verification a ete envoye a ton adresse. Ouvre-le pour choisir ton mot de passe." };
  }

  async function finishInitialAdminSetup(password: string, confirmation: string) {
    if (!supabase) return;
    if (password.length < 12) { setError("Choisis un mot de passe avec au moins 12 caracteres."); return; }
    if (password !== confirmation) { setError("Les deux mots de passe ne correspondent pas."); return; }
    setBusy(true);
    setError("");
    const { error: passwordError } = await supabase.auth.updateUser({ password });
    if (passwordError) { setError("Impossible d enregistrer le mot de passe. Ouvre a nouveau le lien de verification."); setBusy(false); return; }
    const { data: claimed, error: claimError } = await supabase.rpc("claim_initial_admin");
    if (claimError || !claimed) { setError("Le premier compte Admin ne peut plus etre active."); setBusy(false); return; }
    try { await loadData(); setAccess("allowed"); }
    catch (cause) { setError(errorMessage(cause)); setAccess("allowed"); }
    finally { setBusy(false); }
  }
  async function saveResource(
    draft: ResourceDraft,
    file: File | null,
    cover: File | null,
    current: Resource | null,
  ) {
    if (!supabase || !userId) return;
    setBusy(true);
    setError("");
    const uploaded: string[] = [];
    let recordSaved = false;
    try {
      if (draft.external_url && !isHttpUrl(draft.external_url))
        throw new Error("Le lien doit commencer par https:// ou http://.");
      if (file && file.size > MAX_FILE_SIZE)
        throw new Error("Le fichier doit faire 10 Mo maximum.");
      if (cover && cover.size > MAX_FILE_SIZE) throw new Error("Lâ€™image doit faire 10 Mo maximum.");
      let filePath = current?.file_path ?? null;
      let coverPath = current?.cover_path ?? null;
      if (file) {
        filePath = await uploadFile("learning-resources", file, userId);
        uploaded.push(filePath);
      }
      if (cover) {
        coverPath = await uploadFile("learning-resources", cover, userId);
        uploaded.push(coverPath);
      }
      const classification = {
        module: draft.module.trim(),
        theme: draft.theme.trim(),
        skill: draft.skill.trim(),
      };
      const categoryId = await saveClassification(classification, Boolean(draft.is_published));
      const payload = {
        category_id: categoryId,
        slug: slugify(draft.slug || draft.title),
        title: draft.title.trim(),
        summary: draft.summary?.trim() || null,
        resource_type: draft.resource_type,
        external_url: draft.external_url?.trim() || null,
        file_path: filePath,
        cover_path: coverPath,
        position: Number(draft.position) || 0,
        is_published: draft.is_published,
        published_at: draft.is_published
          ? (current?.published_at ?? new Date().toISOString())
          : null,
      };
      const result = current
        ? await supabase
            .from("learning_resources")
            .update(payload)
            .eq("id", current.id)
            .select()
            .single()
        : await supabase.from("learning_resources").insert(payload).select().single();
      if (result.error) throw result.error;
      recordSaved = true;
      await removeReplacedFile("learning-resources", current?.file_path, filePath);
      await removeReplacedFile("learning-resources", current?.cover_path, coverPath);
      await loadData();
      setResourceForm(undefined);
    } catch (cause) {
      if (uploaded.length && !recordSaved)
        await supabase.storage.from("learning-resources").remove(uploaded);
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function deleteResource(resource: Resource) {
    if (!supabase || !window.confirm(`Supprimer Â« ${resource.title} Â» ?`)) return;
    setBusy(true);
    setError("");
    const { error: deleteError } = await supabase
      .from("learning_resources")
      .delete()
      .eq("id", resource.id);
    if (deleteError) setError(deleteError.message);
    else {
      const paths = [resource.file_path, resource.cover_path].filter((path): path is string =>
        Boolean(path),
      );
      if (paths.length) await supabase.storage.from("learning-resources").remove(paths);
      await loadData();
    }
    setBusy(false);
  }

  async function saveCertificate(
    draft: CertificateDraft,
    file: File | null,
    current: Certificate | null,
  ) {
    if (!supabase || !userId) return;
    setBusy(true);
    setError("");
    let uploaded: string | null = null;
    let recordSaved = false;
    try {
      if (!draft.issued_on) throw new Error("Indique la date dâ€™obtention.");
      if (draft.expires_on && draft.expires_on < draft.issued_on)
        throw new Error("La date dâ€™expiration doit Ãªtre postÃ©rieure Ã  la date dâ€™obtention.");
      if (draft.credential_url && !isHttpUrl(draft.credential_url))
        throw new Error("Le lien doit commencer par https:// ou http://.");
      if (file && file.size > MAX_FILE_SIZE)
        throw new Error("Le fichier doit faire 10 Mo maximum.");
      let filePath = current?.file_path ?? null;
      if (file) {
        filePath = await uploadFile("certifications", file, userId);
        uploaded = filePath;
      }
      const payload = {
        title: draft.title.trim(),
        issuer: draft.issuer.trim(),
        issued_on: draft.issued_on,
        expires_on: draft.expires_on || null,
        credential_id: draft.credential_id?.trim() || null,
        credential_url: draft.credential_url?.trim() || null,
        file_path: filePath,
        position: Number(draft.position) || 0,
        is_published: draft.is_published,
      };
      const result = current
        ? await supabase
            .from("certifications")
            .update(payload)
            .eq("id", current.id)
            .select()
            .single()
        : await supabase.from("certifications").insert(payload).select().single();
      if (result.error) throw result.error;
      recordSaved = true;
      await removeReplacedFile("certifications", current?.file_path, filePath);
      await loadData();
      setCertificateForm(undefined);
    } catch (cause) {
      if (uploaded && !recordSaved)
        await supabase.storage.from("certifications").remove([uploaded]);
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function deleteCertificate(cert: Certificate) {
    if (!supabase || !window.confirm(`Supprimer Â« ${cert.title} Â» ?`)) return;
    setBusy(true);
    setError("");
    const { error: deleteError } = await supabase.from("certifications").delete().eq("id", cert.id);
    if (deleteError) setError(deleteError.message);
    else {
      if (cert.file_path) await supabase.storage.from("certifications").remove([cert.file_path]);
      await loadData();
    }
    setBusy(false);
  }

  async function saveProfileStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const label = String(form.get("label"));
    const message = String(form.get("message") ?? "").trim() || null;
    const isPublished = form.get("is_published") === "on";
    const dbStatus =
      label === "Disponible"
        ? "available"
        : label === "Disponible en freelance"
          ? "open_to_work"
          : "busy";
    const payload = { label, message, status: dbStatus, is_published: isPublished };
    const result = profileStatus
      ? await supabase.from("profile_status").update(payload).eq("id", profileStatus.id)
      : await supabase.from("profile_status").insert(payload);
    if (result.error) setError(result.error.message);
    else await loadData();
    setBusy(false);
  }

  async function toggleMaintenance(next: boolean) {
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: updateError } = await supabase
      .from("site_settings")
      .upsert(
        { key: "maintenance_mode", value: { enabled: next }, is_public: true },
        { onConflict: "key" },
      );
    if (updateError) setError(updateError.message);
    else setMaintenance(next);
    setBusy(false);
  }

  const filteredResources = resources.filter(
    (resource) =>
      `${resource.title} ${resource.summary ?? ""} ${resource.external_url ?? ""}`
        .toLocaleLowerCase()
        .includes(search.toLocaleLowerCase()) &&
      (() => {
        const category = categories.find((item) => item.id === resource.category_id);
        const classification = parseClassification(category?.description);
        return (
          (moduleFilter === "Tous les modules" || classification.module === moduleFilter) &&
          (themeFilter === "Toutes les thÃ©matiques" || classification.theme === themeFilter) &&
          (skillFilter === "Toutes les compÃ©tences" || classification.skill === skillFilter)
        );
      })(),
  );
  const classifications = categories.map((category) => parseClassification(category.description));
  const moduleOptions = uniqueValues(classifications.map((item) => item.module));
  const themeOptions = uniqueValues(classifications.map((item) => item.theme));
  const skillOptions = uniqueValues(classifications.map((item) => item.skill));

  if (access === "loading") return <CenteredCard>VÃ©rification de lâ€™accÃ¨sâ€¦</CenteredCard>;
  if (access === "signed-out")
    return <LoginCard onSubmit={signIn} onRequestInitialAdminLink={requestInitialAdminLink} busy={busy} error={error} />;
  if (access === "setup-password")
    return <InitialAdminPasswordCard onSubmit={finishInitialAdminSetup} busy={busy} error={error} />;
  if (access === "denied")
    return (
      <CenteredCard>
        <ShieldCheck className="mx-auto h-9 w-9 text-highlight" />
        <h1 className="mt-4 text-2xl font-bold">AccÃ¨s rÃ©servÃ©</h1>
        <p className="mt-2 text-muted-foreground">
          Ce compte nâ€™est pas autorisÃ© Ã  gÃ©rer le portfolio.
        </p>
        <button
          className="mt-5 text-sm font-semibold text-primary underline"
          onClick={() => void supabase?.auth.signOut()}
        >
          Se dÃ©connecter
        </button>
      </CenteredCard>
    );

  return (
    <div className="min-h-screen bg-muted/40 pb-16">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Settings2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-muted-foreground">
                Espace privÃ©
              </p>
              <h1 className="font-heading text-lg font-bold">Administration du portfolio</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"
            >
              <ArrowLeft className="h-4 w-4" /> Voir le portfolio
            </a>
            <button
              className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted"
              onClick={() => void supabase?.auth.signOut()}
            >
              <LogOut className="h-4 w-4" /> DÃ©connexion
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <nav className="mb-7 flex flex-wrap gap-2" aria-label="Rubriques dâ€™administration">
          {tabs.map((item) => (
            <button
              key={item}
              aria-current={tab === item ? "page" : undefined}
              onClick={() => {
                setTab(item);
                setError("");
              }}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${tab === item ? "bg-primary text-primary-foreground" : "border border-border bg-background text-muted-foreground hover:text-foreground"}`}
            >
              {item}
            </button>
          ))}
        </nav>
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}
        {tab === "Vue dâ€™ensemble" && (
          <Overview
            resources={resources}
            certificates={certificates}
            maintenance={maintenance}
            onReload={() => void loadData()}
          />
        )}
        {tab === "Ressources" && (
          <section>
            <SectionHeading
              title="Ressources pÃ©dagogiques"
              subtitle="Classe tes supports et liens par module, thÃ©matique et compÃ©tence."
              action={
                <button className={primaryButton} onClick={() => setResourceForm(null)}>
                  <Plus className="h-4 w-4" /> Ajouter une ressource
                </button>
              }
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une ressourceâ€¦"
              className={`${inputClass} mb-4 max-w-md`}
            />
            <div className="mb-5 grid gap-3 sm:grid-cols-3">
              <select
                aria-label="Filtrer par module"
                value={moduleFilter}
                onChange={(event) => setModuleFilter(event.target.value)}
                className={inputClass}
              >
                <option>Tous les modules</option>
                {moduleOptions.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <select
                aria-label="Filtrer par thÃ©matique"
                value={themeFilter}
                onChange={(event) => setThemeFilter(event.target.value)}
                className={inputClass}
              >
                <option>Toutes les thÃ©matiques</option>
                {themeOptions.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <select
                aria-label="Filtrer par compÃ©tence"
                value={skillFilter}
                onChange={(event) => setSkillFilter(event.target.value)}
                className={inputClass}
              >
                <option>Toutes les compÃ©tences</option>
                {skillOptions.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredResources.map((resource) => (
                <ResourceCard
                  key={resource.id}
                  resource={resource}
                  categories={categories}
                  onEdit={() => setResourceForm(resource)}
                  onDelete={() => void deleteResource(resource)}
                  onToggle={async () => {
                    await supabase
                      ?.from("learning_resources")
                      .update({
                        is_published: !resource.is_published,
                        published_at: resource.is_published ? null : new Date().toISOString(),
                      })
                      .eq("id", resource.id);
                    await loadData();
                  }}
                />
              ))}
            </div>
            {filteredResources.length === 0 && (
              <EmptyState
                icon={<BookOpen />}
                title="Aucune ressource trouvÃ©e"
                detail="Ajoute un support de cours, un lien ou un tutoriel."
              />
            )}
          </section>
        )}
        {tab === "Certifications" && (
          <section>
            <SectionHeading
              title="Certifications et attestations"
              subtitle="Ajoute tes certifications et choisis celles qui apparaissent sur le portfolio."
              action={
                <button className={primaryButton} onClick={() => setCertificateForm(null)}>
                  <Plus className="h-4 w-4" /> Ajouter une certification
                </button>
              }
            />
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {certificates.map((cert) => (
                <CertificateCard
                  key={cert.id}
                  certificate={cert}
                  onEdit={() => setCertificateForm(cert)}
                  onDelete={() => void deleteCertificate(cert)}
                  onToggle={async () => {
                    await supabase
                      ?.from("certifications")
                      .update({ is_published: !cert.is_published })
                      .eq("id", cert.id);
                    await loadData();
                  }}
                />
              ))}
            </div>
            {certificates.length === 0 && (
              <EmptyState
                icon={<Award />}
                title="Aucune certification pour le moment"
                detail="Les certifications publiÃ©es apparaÃ®tront dans ton portfolio."
              />
            )}
          </section>
        )}
        {tab === "Profil" && (
          <section className="max-w-2xl">
            <SectionHeading
              title="Badge de disponibilitÃ©"
              subtitle="Choisis le statut affichÃ© sur ton profil public."
            />
            <form
              onSubmit={saveProfileStatus}
              className="space-y-5 rounded-2xl border border-border bg-background p-6 shadow-card"
            >
              <Field label="Statut">
                <select
                  name="label"
                  defaultValue={profileStatus?.label ?? "Disponible"}
                  className={inputClass}
                >
                  <option>En poste</option>
                  <option>En stage</option>
                  <option>Disponible</option>
                  <option>Disponible en freelance</option>
                </select>
              </Field>
              <Field label="Message (facultatif)">
                <textarea
                  name="message"
                  defaultValue={profileStatus?.message ?? ""}
                  maxLength={500}
                  rows={3}
                  placeholder="Ex. Ouvert aux opportunitÃ©s Ã  Dakar"
                  className={inputClass}
                />
              </Field>
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  name="is_published"
                  defaultChecked={profileStatus?.is_published ?? true}
                  className="h-4 w-4 accent-primary"
                />{" "}
                Afficher le badge sur le portfolio
              </label>
              <button disabled={busy} className={primaryButton}>
                <Check className="h-4 w-4" /> Enregistrer le badge
              </button>
            </form>
          </section>
        )}
        {tab === "Maintenance" && (
          <section className="max-w-3xl">
            <SectionHeading
              title="Mode maintenance"
              subtitle="Masque les pages publiques pendant une mise Ã  jour. Lâ€™espace admin reste accessible."
            />
            <div className="rounded-2xl border border-border bg-background p-6 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div>
                  <p className="font-semibold">Ã‰tat du site public</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {maintenance
                      ? "Les visiteurs voient actuellement la page de maintenance."
                      : "Le portfolio est actuellement visible par tous."}
                  </p>
                </div>
                <button
                  disabled={busy}
                  role="switch"
                  aria-checked={maintenance}
                  onClick={() => void toggleMaintenance(!maintenance)}
                  className={`relative h-8 w-14 rounded-full transition-colors ${maintenance ? "bg-highlight" : "bg-muted-foreground/40"}`}
                >
                  <span
                    className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${maintenance ? "translate-x-7" : "translate-x-1"}`}
                  />
                </button>
              </div>
              <div
                className={`mt-5 rounded-xl px-4 py-3 text-sm font-medium ${maintenance ? "bg-highlight/10 text-highlight" : "bg-success/10 text-success"}`}
              >
                {maintenance ? "Maintenance activÃ©e" : "Site en ligne"}
              </div>
            </div>
          </section>
        )}
      </main>
      {resourceForm !== undefined && (
        <ResourceForm
          resource={resourceForm}
          categories={categories}
          busy={busy}
          onClose={() => setResourceForm(undefined)}
          onSave={(draft, file, cover) => void saveResource(draft, file, cover, resourceForm)}
        />
      )}
      {certificateForm !== undefined && (
        <CertificateForm
          certificate={certificateForm}
          busy={busy}
          onClose={() => setCertificateForm(undefined)}
          onSave={(draft, file) => void saveCertificate(draft, file, certificateForm)}
        />
      )}
    </div>
  );
}

function LoginCard({ onSubmit, onRequestInitialAdminLink, busy, error }: {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onRequestInitialAdminLink: () => Promise<{ ok: boolean; message: string }>;
  busy: boolean;
  error: string;
}) {
  const configError = getSupabaseConfigError();
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkMessage, setLinkMessage] = useState("");
  const [linkError, setLinkError] = useState("");
  async function requestLink() {
    setLinkBusy(true); setLinkMessage(""); setLinkError("");
    const result = await onRequestInitialAdminLink();
    if (result.ok) setLinkMessage(result.message); else setLinkError(result.message);
    setLinkBusy(false);
  }
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-border bg-background p-8 shadow-card">
        <a href="/" className="text-sm font-semibold text-muted-foreground hover:text-foreground">Retour au portfolio</a>
        <div className="mt-7 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><ShieldCheck className="h-6 w-6" /></div>
        <h1 className="mt-5 font-heading text-3xl font-bold">Connexion admin</h1>
        <p className="mt-2 text-sm text-muted-foreground">Connecte-toi avec le compte administrateur du portfolio.</p>
        {(error || configError) && <p role="alert" className="mt-5 rounded-xl bg-destructive/5 p-3 text-sm text-destructive">{configError ?? error}</p>}
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <Field label="Adresse e-mail"><input name="email" type="email" autoComplete="username" required className={inputClass} /></Field>
          <Field label="Mot de passe"><input name="password" type="password" autoComplete="current-password" required minLength={8} className={inputClass} /></Field>
          <button disabled={busy || Boolean(configError)} className={primaryButton + " w-full justify-center"}>{busy ? "Connexion..." : "Se connecter"}</button>
        </form>
        <div className="mt-6 border-t border-border pt-5">
          <p className="text-sm font-semibold">Premier acces ?</p>
          <p className="mt-1 text-xs text-muted-foreground">Le lien securise est reserve a tontonkhalil2003@gmail.com. Apres verification, tu choisiras ton propre mot de passe.</p>
          <button type="button" onClick={() => void requestLink()} disabled={linkBusy || busy || Boolean(configError)} className={secondaryButton + " mt-3 w-full justify-center"}>{linkBusy ? "Envoi..." : "Recevoir le lien de configuration"}</button>
          {linkMessage && <p role="status" className="mt-3 text-sm text-emerald-700">{linkMessage}</p>}
          {linkError && <p role="alert" className="mt-3 text-sm text-destructive">{linkError}</p>}
        </div>
        <p className="mt-5 text-xs text-muted-foreground">Seule l?adresse autorisee peut obtenir les droits Admin. Apres activation, connecte-toi avec le mot de passe choisi.</p>
      </div>
    </div>
  );
}

function InitialAdminPasswordCard({ onSubmit, busy, error }: {
  onSubmit: (password: string, confirmation: string) => void;
  busy: boolean;
  error: string;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    onSubmit(String(values.get("new-password")), String(values.get("confirm-password")));
  }
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-border bg-background p-8 shadow-card">
        <a href="/" className="text-sm font-semibold text-muted-foreground hover:text-foreground">Retour au portfolio</a>
        <div className="mt-7 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><ShieldCheck className="h-6 w-6" /></div>
        <h1 className="mt-5 font-heading text-3xl font-bold">Choisis ton mot de passe Admin</h1>
        <p className="mt-2 text-sm text-muted-foreground">Ton adresse a ete verifiee. Choisis un mot de passe fort pour terminer l?activation.</p>
        {error && <p role="alert" className="mt-5 rounded-xl bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="Nouveau mot de passe"><input name="new-password" type="password" autoComplete="new-password" required minLength={12} className={inputClass} /></Field>
          <Field label="Confirmer le mot de passe"><input name="confirm-password" type="password" autoComplete="new-password" required minLength={12} className={inputClass} /></Field>
          <button disabled={busy} className={primaryButton + " w-full justify-center"}>{busy ? "Activation..." : "Enregistrer et ouvrir l?Admin"}</button>
        </form>
      </div>
    </div>
  );
}
function Overview({
  resources,
  certificates,
  maintenance,
  onReload,
}: {
  resources: Resource[];
  certificates: Certificate[];
  maintenance: boolean;
  onReload: () => void;
}) {
  return (
    <section>
      <SectionHeading
        title="Vue dâ€™ensemble"
        subtitle="GÃ¨re tes ressources et les Ã©lÃ©ments affichÃ©s sur le portfolio."
        action={
          <button onClick={onReload} className={secondaryButton}>
            Actualiser
          </button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={<BookOpen />}
          label="Ressources"
          value={resources.length}
          detail={`${resources.filter((item) => item.is_published).length} publiÃ©es`}
        />
        <Stat
          icon={<Award />}
          label="Certifications"
          value={certificates.length}
          detail={`${certificates.filter((item) => item.is_published).length} affichÃ©es`}
        />
        <Stat
          icon={<ShieldCheck />}
          label="AccÃ¨s"
          value="ProtÃ©gÃ©"
          detail="Compte administrateur vÃ©rifiÃ©"
        />
        <Stat
          icon={<Settings2 />}
          label="Portfolio"
          value={maintenance ? "Maintenance" : "En ligne"}
          detail={maintenance ? "Visible aux visiteurs" : "Accessible au public"}
        />
      </div>
      <div className="mt-6 rounded-2xl border border-border bg-background p-6">
        <h2 className="font-heading text-xl font-bold">Bienvenue dans ton espace admin</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Ajoute des cours et ressources externes, publie les certifications que tu souhaites mettre
          en avant et ajuste le statut de ton profil.
        </p>
      </div>
    </section>
  );
}

function ResourceCard({
  resource,
  categories,
  onEdit,
  onDelete,
  onToggle,
}: {
  resource: Resource;
  categories: Category[];
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  const category = categories.find((item) => item.id === resource.category_id);
  const classification = parseClassification(category?.description);
  return (
    <article className="flex flex-col rounded-2xl border border-border bg-background p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-primary">
          <FileText className="h-5 w-5" />
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${resource.is_published ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}
        >
          {resource.is_published ? "PubliÃ©e" : "Brouillon"}
        </span>
      </div>
      <h3 className="mt-4 font-heading text-lg font-bold">{resource.title}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
        {resource.summary || "Aucune description."}
      </p>
      <p className="mt-3 text-xs text-muted-foreground">
        {classification.module} Â· {classification.theme} Â· {classification.skill}
      </p>
      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-muted px-2.5 py-1 capitalize">
          {resource.resource_type}
        </span>
        {resource.file_path && (
          <PrivateFileLink bucket="learning-resources" path={resource.file_path} />
        )}
        {resource.external_url && (
          <a
            href={resource.external_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-primary"
          >
            Lien <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <button onClick={onEdit} className={secondaryButton}>
          Modifier
        </button>
        <button onClick={onToggle} className={secondaryButton}>
          {resource.is_published ? "DÃ©publier" : "Publier"}
        </button>
        <button
          aria-label={`Supprimer ${resource.title}`}
          onClick={onDelete}
          className={iconButton}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}

function CertificateCard({
  certificate,
  onEdit,
  onDelete,
  onToggle,
}: {
  certificate: Certificate;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  return (
    <article className="flex flex-col rounded-2xl border border-border bg-background p-5 shadow-card">
      <div className="flex items-start justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-highlight/10 text-highlight">
          <Award className="h-5 w-5" />
        </span>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${certificate.is_published ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}
        >
          {certificate.is_published ? "AffichÃ©e" : "MasquÃ©e"}
        </span>
      </div>
      <h3 className="mt-4 font-heading text-lg font-bold">{certificate.title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{certificate.issuer}</p>
      <p className="mt-3 text-xs text-muted-foreground">
        Obtenue le {formatDate(certificate.issued_on)}
      </p>
      <div className="mt-3 flex gap-3 text-xs">
        {certificate.credential_url && (
          <a
            href={certificate.credential_url}
            target="_blank"
            rel="noreferrer"
            className="text-primary underline"
          >
            VÃ©rifier
          </a>
        )}
        {certificate.file_path && (
          <PrivateFileLink bucket="certifications" path={certificate.file_path} />
        )}
      </div>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <button onClick={onEdit} className={secondaryButton}>
          Modifier
        </button>
        <button onClick={onToggle} className={secondaryButton}>
          {certificate.is_published ? "Masquer" : "Afficher"}
        </button>
        <button
          aria-label={`Supprimer ${certificate.title}`}
          onClick={onDelete}
          className={iconButton}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}

function ResourceForm({
  resource,
  categories,
  busy,
  onClose,
  onSave,
}: {
  resource: Resource | null;
  categories: Category[];
  busy: boolean;
  onClose: () => void;
  onSave: (draft: ResourceDraft, file: File | null, cover: File | null) => void;
}) {
  const classification = parseClassification(
    categories.find((item) => item.id === resource?.category_id)?.description,
  );
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const draft = {
      category_id: resource?.category_id ?? null,
      slug: String(values.get("slug") ?? ""),
      title: String(values.get("title") ?? ""),
      summary: String(values.get("summary") ?? ""),
      resource_type: String(values.get("resource_type")) as ResourceDraft["resource_type"],
      external_url: String(values.get("external_url") ?? ""),
      file_path: resource?.file_path ?? null,
      cover_path: resource?.cover_path ?? null,
      position: Number(values.get("position")) || 0,
      is_published: values.get("is_published") === "on",
      published_at: resource?.published_at ?? null,
      module: String(values.get("module") ?? ""),
      theme: String(values.get("theme") ?? ""),
      skill: String(values.get("skill") ?? ""),
    };
    onSave(
      draft,
      (form.elements.namedItem("file") as HTMLInputElement).files?.[0] ?? null,
      (form.elements.namedItem("cover") as HTMLInputElement).files?.[0] ?? null,
    );
  }
  return (
    <Modal title={resource ? "Modifier la ressource" : "Ajouter une ressource"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Titre">
            <input
              name="title"
              defaultValue={resource?.title}
              required
              maxLength={200}
              className={inputClass}
            />
          </Field>
          <Field label="Type">
            <select
              name="resource_type"
              defaultValue={resource?.resource_type ?? "document"}
              className={inputClass}
            >
              <option value="document">Document</option>
              <option value="video">VidÃ©o</option>
              <option value="link">Lien</option>
              <option value="course">Cours</option>
              <option value="article">Article</option>
            </select>
          </Field>
        </div>
        <Field label="Description">
          <textarea
            name="summary"
            defaultValue={resource?.summary ?? ""}
            maxLength={2000}
            rows={3}
            className={inputClass}
          />
        </Field>
        <Field label="Lien externe (facultatif)">
          <input
            name="external_url"
            type="url"
            defaultValue={resource?.external_url ?? ""}
            placeholder="https://â€¦"
            className={inputClass}
          />
        </Field>
        <Field label="Fichier pÃ©dagogique (10 Mo maximum)">
          <input name="file" type="file" accept={FILE_TYPES} className={fileClass} />
        </Field>
        <Field label="Image de couverture (facultative)">
          <input
            name="cover"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className={fileClass}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Module">
            <input
              name="module"
              defaultValue={classification.module}
              required
              maxLength={35}
              className={inputClass}
            />
          </Field>
          <Field label="ThÃ©matique">
            <input
              name="theme"
              defaultValue={classification.theme}
              required
              maxLength={35}
              className={inputClass}
            />
          </Field>
          <Field label="CompÃ©tence">
            <input
              name="skill"
              defaultValue={classification.skill}
              required
              maxLength={35}
              className={inputClass}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Slug (facultatif)">
            <input
              name="slug"
              defaultValue={resource?.slug ?? ""}
              placeholder="GÃ©nÃ©rÃ© depuis le titre"
              className={inputClass}
            />
          </Field>
          <Field label="Ordre dâ€™affichage">
            <input
              name="position"
              type="number"
              defaultValue={resource?.position ?? 0}
              min={0}
              className={inputClass}
            />
          </Field>
        </div>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            name="is_published"
            defaultChecked={resource?.is_published ?? false}
            className="h-4 w-4 accent-primary"
          />{" "}
          Publier cette ressource
        </label>
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <button type="button" className={secondaryButton} onClick={onClose}>
            Annuler
          </button>
          <button disabled={busy} className={primaryButton}>
            {busy ? "Enregistrementâ€¦" : "Enregistrer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function CertificateForm({
  certificate,
  busy,
  onClose,
  onSave,
}: {
  certificate: Certificate | null;
  busy: boolean;
  onClose: () => void;
  onSave: (draft: CertificateDraft, file: File | null) => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const draft = {
      title: String(values.get("title")),
      issuer: String(values.get("issuer")),
      issued_on: String(values.get("issued_on")),
      expires_on: String(values.get("expires_on") ?? ""),
      credential_id: String(values.get("credential_id") ?? ""),
      credential_url: String(values.get("credential_url") ?? ""),
      file_path: certificate?.file_path ?? null,
      image_path: certificate?.image_path ?? null,
      position: Number(values.get("position")) || 0,
      is_published: values.get("is_published") === "on",
    };
    onSave(draft, (form.elements.namedItem("file") as HTMLInputElement).files?.[0] ?? null);
  }
  return (
    <Modal
      title={certificate ? "Modifier la certification" : "Ajouter une certification"}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nom de la certification">
            <input
              name="title"
              defaultValue={certificate?.title}
              required
              maxLength={200}
              className={inputClass}
            />
          </Field>
          <Field label="Organisme">
            <input
              name="issuer"
              defaultValue={certificate?.issuer}
              required
              maxLength={200}
              className={inputClass}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date dâ€™obtention">
            <input
              name="issued_on"
              type="date"
              defaultValue={certificate?.issued_on ?? ""}
              required
              className={inputClass}
            />
          </Field>
          <Field label="Date dâ€™expiration (facultative)">
            <input
              name="expires_on"
              type="date"
              defaultValue={certificate?.expires_on ?? ""}
              className={inputClass}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Identifiant de certification (facultatif)">
            <input
              name="credential_id"
              defaultValue={certificate?.credential_id ?? ""}
              className={inputClass}
            />
          </Field>
          <Field label="Lien de vÃ©rification (facultatif)">
            <input
              name="credential_url"
              type="url"
              defaultValue={certificate?.credential_url ?? ""}
              placeholder="https://â€¦"
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Attestation ou certificat (10 Mo maximum)">
          <input name="file" type="file" accept={CERTIFICATE_FILE_TYPES} className={fileClass} />
        </Field>
        <Field label="Ordre dâ€™affichage">
          <input
            name="position"
            type="number"
            defaultValue={certificate?.position ?? 0}
            min={0}
            className={inputClass}
          />
        </Field>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            name="is_published"
            defaultChecked={certificate?.is_published ?? false}
            className="h-4 w-4 accent-primary"
          />{" "}
          Afficher cette certification sur le portfolio
        </label>
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <button type="button" className={secondaryButton} onClick={onClose}>
            Annuler
          </button>
          <button disabled={busy} className={primaryButton}>
            {busy ? "Enregistrementâ€¦" : "Enregistrer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="font-heading text-2xl font-bold">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
function Stat({
  icon,
  label,
  value,
  detail,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-background p-5 shadow-card">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-primary">
        {icon}
      </span>
      <p className="mt-4 text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-2xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5 text-sm font-medium">
      <span>{label}</span>
      {children}
    </label>
  );
}
function CenteredCard({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-border bg-background p-8 text-center shadow-card">
        {children}
      </div>
    </div>
  );
}
function EmptyState({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-background px-6 py-14 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-primary">
        {icon}
      </span>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}
function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-3 sm:p-6"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-background p-5 shadow-xl sm:p-7"
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="font-heading text-xl font-bold">{title}</h2>
          <button type="button" aria-label="Fermer" className={iconButton} onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function PrivateFileLink({ bucket, path }: { bucket: string; path: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void getSupabase()
      ?.storage.from(bucket)
      .createSignedUrl(path, 60 * 60)
      .then(({ data, error }) => {
        if (active && !error) setUrl(data.signedUrl);
      });
    return () => {
      active = false;
    };
  }, [bucket, path]);
  return url ? (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-primary"
    >
      TÃ©lÃ©charger <ExternalLink className="h-3 w-3" />
    </a>
  ) : (
    <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">Document privÃ©</span>
  );
}

async function uploadFile(bucket: string, file: File, userId: string) {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase nâ€™est pas configurÃ©.");
  const allowedTypes =
    bucket === "certifications"
      ? new Set(["application/pdf", "image/png", "image/jpeg", "image/webp"])
      : new Set([
          "application/pdf",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "application/vnd.ms-powerpoint",
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
          "application/vnd.ms-excel",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "text/plain",
          "image/png",
          "image/jpeg",
          "image/webp",
        ]);
  const allowedExtensions =
    bucket === "certifications"
      ? new Set(["pdf", "png", "jpg", "jpeg", "webp"])
      : new Set([
          "pdf",
          "doc",
          "docx",
          "ppt",
          "pptx",
          "xls",
          "xlsx",
          "txt",
          "png",
          "jpg",
          "jpeg",
          "webp",
        ]);
  const extension = file.name.split(".").pop()?.toLocaleLowerCase() ?? "";
  if (!allowedExtensions.has(extension) || (file.type && !allowedTypes.has(file.type)))
    throw new Error("Ce format de fichier nâ€™est pas acceptÃ©.");
  const cleanName =
    file.name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "document";
  const path = `${userId}/${crypto.randomUUID()}-${cleanName}`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { upsert: false, contentType: file.type || "application/octet-stream" });
  if (error) throw error;
  return path;
}
async function removeReplacedFile(
  bucket: string,
  oldPath?: string | null,
  newPath?: string | null,
) {
  if (oldPath && oldPath !== newPath) await getSupabase()?.storage.from(bucket).remove([oldPath]);
}
async function saveClassification(classification: Classification, published: boolean) {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase nâ€™est pas configurÃ©.");
  const description = JSON.stringify(classification);
  const name = `${classification.module} â€” ${classification.theme} â€” ${classification.skill}`;
  const slug =
    slugify(`${classification.module}-${classification.theme}-${classification.skill}`) ||
    crypto.randomUUID();
  const { data: existing, error: queryError } = await supabase
    .from("resource_categories")
    .select("id,is_published")
    .eq("slug", slug)
    .maybeSingle();
  if (queryError) throw queryError;
  if (existing) {
    const { error } = await supabase
      .from("resource_categories")
      .update({ name, description, is_published: published || existing.is_published })
      .eq("id", existing.id);
    if (error) throw error;
    return existing.id as string;
  }
  const { data, error } = await supabase
    .from("resource_categories")
    .insert({ slug, name, description, is_published: published })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}
function parseClassification(raw?: string | null): Classification {
  if (!raw) return { module: "", theme: "", skill: "" };
  try {
    const value = JSON.parse(raw) as Partial<Classification>;
    return { module: value.module ?? "", theme: value.theme ?? "", skill: value.skill ?? "" };
  } catch {
    return { module: raw, theme: "", skill: "" };
  }
}
function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 180);
}
function uniqueValues(values: string[]) {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, "fr"),
  );
}
function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
function formatDate(value: string | null) {
  return value
    ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(new Date(`${value}T12:00:00`))
    : "Date non renseignÃ©e";
}

const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";
const fileClass =
  "block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:font-medium";
const primaryButton =
  "inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButton =
  "inline-flex min-h-9 items-center justify-center rounded-lg border border-input bg-background px-3 py-1.5 text-sm font-semibold hover:bg-muted disabled:opacity-60";
const iconButton =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-input text-muted-foreground hover:bg-destructive/5 hover:text-destructive";

