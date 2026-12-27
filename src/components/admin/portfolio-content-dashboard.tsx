import { useEffect, useState, type ReactNode } from "react";
import {
  BriefcaseBusiness,
  FileText,
  FolderKanban,
  Link2,
  PanelsTopLeft,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  Wrench,
} from "lucide-react";
import { z } from "zod";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ContentEditorDialog,
  type ContentEditorField,
} from "@/components/admin/content-editor-dialog";
import {
  ProjectMediaManager,
  ProjectMediaSelection,
  type StagedMediaFile,
} from "@/components/admin/project-media-manager";
import { ProjectCoverImage } from "@/components/site/ProjectGallery";
import { initialPortfolioContent } from "@/content/portfolio";
import {
  experienceSchema,
  portfolioContentSchema,
  portfolioIconNames,
  profileSchema,
  projectSchema,
  sectionSchema,
  seoSchema,
  skillCategorySchema,
  skillSchema,
  socialLinkSchema,
  type Project,
  type PortfolioContent,
} from "@/lib/portfolio-schema";
import { removeAdminFiles } from "@/lib/admin-storage";
import { getErrorMessage } from "@/lib/admin-content";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";
import { PORTFOLIO_MEDIA_BUCKET } from "@/lib/portfolio-media";
import { uploadProjectMediaFile } from "@/lib/project-media-upload";

const profileFields: ContentEditorField[] = [
  { name: "nom", label: "Nom complet", required: true },
  { name: "initiales", label: "Initiales", required: true },
  { name: "titre", label: "Titre professionnel", required: true },
  { name: "localisation", label: "Localisation", required: true },
  { name: "email", label: "Adresse e-mail", type: "email", required: true },
  { name: "whatsapp", label: "Téléphone / WhatsApp", required: true },
  { name: "photoUrl", label: "URL ou chemin de la photo", optional: true },
  { name: "photoAlt", label: "Description de la photo", optional: true },
  { name: "cvUrl", label: "URL ou chemin du CV", optional: true },
  {
    name: "accroche",
    label: "Phrase d’introduction",
    type: "textarea",
    required: true,
  },
  {
    name: "aPropos",
    label: "Paragraphes « À propos » (un par ligne)",
    type: "list",
  },
  {
    name: "parcours",
    label: "Résumé du parcours",
    type: "textarea",
    required: true,
  },
  {
    name: "interets",
    label: "Centres d’intérêt (un par ligne)",
    type: "list",
  },
];

const seoFields: ContentEditorField[] = [
  { name: "titre", label: "Titre de la page", required: true },
  {
    name: "description",
    label: "Description pour les moteurs de recherche",
    type: "textarea",
    required: true,
  },
];

const projectFields: ContentEditorField[] = [
  {
    name: "slug",
    label: "Identifiant URL (ex. mon-projet)",
    required: true,
    helperText:
      "Minuscules, chiffres et tirets uniquement. Il détermine l’adresse de la page projet.",
  },
  { name: "titre", label: "Titre du projet", required: true },
  { name: "contexte", label: "Contexte / date", required: true },
  { name: "resume", label: "Résumé", type: "textarea", required: true },
  { name: "description", label: "Description détaillée", type: "textarea", required: true },
  {
    name: "outils",
    label: "Outils mobilisés (un par ligne)",
    type: "list",
  },
  {
    name: "competences",
    label: "Compétences (une par ligne)",
    type: "list",
  },
  { name: "imageUrl", label: "URL ou chemin de l’image", optional: true },
  { name: "imageAlt", label: "Description de l’image", optional: true },
  {
    name: "imageFit",
    label: "Ajustement de l’image",
    type: "select",
    optional: true,
    options: [{ value: "contain", label: "Afficher toute l’image" }],
  },
  { name: "imageWidth", label: "Largeur de l’image (px)", type: "number", optional: true },
  { name: "imageHeight", label: "Hauteur de l’image (px)", type: "number", optional: true },
  { name: "demoUrl", label: "Lien de démonstration", type: "url", optional: true },
  { name: "codeUrl", label: "Lien vers le code", type: "url", optional: true },
  {
    name: "imageDetailLayout",
    label: "Présentation de l’image",
    type: "select",
    optional: true,
    options: [{ value: "poster", label: "Affiche verticale" }],
  },
];

const experienceFields: ContentEditorField[] = [
  {
    name: "type",
    label: "Type",
    type: "select",
    required: true,
    options: [
      { value: "Formation", label: "Formation" },
      { value: "Expérience", label: "Expérience" },
    ],
  },
  { name: "intitule", label: "Intitulé", required: true },
  { name: "organisation", label: "Organisation", required: true },
  { name: "lieu", label: "Lieu", required: true },
  { name: "periode", label: "Période", required: true },
  { name: "description", label: "Description", type: "textarea", optional: true },
];

const socialFields: ContentEditorField[] = [
  { name: "nom", label: "Nom du réseau", required: true },
  { name: "url", label: "Adresse du profil", type: "url", required: true },
];

const categoryFields: ContentEditorField[] = [
  { name: "categorie", label: "Nom de la catégorie", required: true },
];

const skillFields: ContentEditorField[] = [
  { name: "nom", label: "Nom de la compétence", required: true },
  {
    name: "icone",
    label: "Icône",
    type: "select",
    required: true,
    options: portfolioIconNames.map((value) => ({ value, label: value })),
  },
  {
    name: "niveau",
    label: "Niveau",
    type: "select",
    optional: true,
    options: ["Débutant", "Intermédiaire", "Avancé"].map((value) => ({
      value,
      label: value,
    })),
  },
];

const sectionFields: ContentEditorField[] = [
  {
    name: "id",
    label: "Section du site",
    type: "select",
    required: true,
    options: [
      { value: "accueil", label: "Accueil" },
      { value: "a-propos", label: "À propos" },
      { value: "competences", label: "Compétences" },
      { value: "projets", label: "Réalisations" },
      { value: "services", label: "Services" },
      { value: "contact", label: "Contact" },
    ],
  },
  { name: "label", label: "Texte du menu", required: true },
];

const tabs = [
  { id: "profile", label: "Profil & SEO", icon: UserRound },
  { id: "projects", label: "Projets", icon: FolderKanban },
  { id: "experience", label: "Parcours", icon: BriefcaseBusiness },
  { id: "skills", label: "Compétences", icon: Wrench },
  { id: "social", label: "Réseaux sociaux", icon: Link2 },
  { id: "sections", label: "Menu du site", icon: PanelsTopLeft },
] as const;

type TabId = (typeof tabs)[number]["id"];
type ConfirmAction = { label: string; description?: string; run: () => Promise<boolean> };

export function PortfolioContentDashboard() {
  const [content, setContent] = useState<PortfolioContent | null>(null);
  const [hasRow, setHasRow] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<TabId>("projects");
  const [confirmation, setConfirmation] = useState<ConfirmAction | null>(null);

  useEffect(() => {
    let active = true;

    async function loadContent() {
      try {
        const { data, error } = await getBrowserSupabaseClient()
          .from("portfolio_content")
          .select("content")
          .eq("id", "main")
          .maybeSingle();
        if (error) throw error;

        if (data) {
          const parsed = portfolioContentSchema.safeParse(data.content);
          if (!parsed.success) {
            throw new Error("Le contenu enregistré ne respecte pas le format attendu.");
          }
          if (active) {
            setContent(parsed.data);
            setHasRow(true);
          }
        }
      } catch (error) {
        console.error("Admin portfolio content load failed.", error);
        if (active) {
          setMessage(
            "Impossible de charger le contenu. Vérifiez le schéma Supabase, votre rôle Admin et les politiques RLS.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadContent();
    return () => {
      active = false;
    };
  }, []);

  async function saveContent(value: PortfolioContent) {
    const parsed = portfolioContentSchema.safeParse(value);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setMessage(
        `Donnée invalide${issue?.path.length ? ` (${issue.path.join(".")})` : ""} : ${issue?.message ?? "vérifiez les champs."}`,
      );
      return false;
    }

    setSaving(true);
    setMessage("");
    try {
      const { error } = await getBrowserSupabaseClient()
        .from("portfolio_content")
        .upsert({ id: "main", content: parsed.data }, { onConflict: "id" });
      if (error) throw error;
      setContent(parsed.data);
      setHasRow(true);
      setMessage("Enregistré. Le portfolio public est mis à jour.");
      return true;
    } catch (error) {
      console.error("Admin portfolio content save failed.", error);
      setMessage(
        "Enregistrement impossible. Vérifiez votre connexion, votre rôle Admin et les politiques RLS.",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function savePart<T>(
    schema: z.ZodType<T>,
    value: unknown,
    update: (parsed: T) => PortfolioContent,
  ) {
    const parsed = schema.safeParse(value);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setMessage(
        `Vérifiez le formulaire${issue?.path.length ? ` (${issue.path.join(".")})` : ""} : ${issue?.message ?? "donnée invalide."}`,
      );
      return false;
    }
    if (!content) return false;
    return saveContent(update(parsed.data));
  }

  function requestDelete(label: string, run: () => Promise<boolean>, description?: string) {
    setConfirmation({ label, ...(description ? { description } : {}), run });
  }

  const projectCount = content?.projets.length ?? 0;
  const experienceCount = content?.experiences.length ?? 0;
  const skillCount =
    content?.competences.reduce((total, category) => total + category.competences.length, 0) ?? 0;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-[#1C398F] to-[#2854bd] p-5 text-white shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-blue-100">GESTION DU PORTFOLIO</p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Gérez votre contenu</h2>
            <p className="mt-2 text-sm leading-6 text-blue-100">
              Ajoutez, modifiez ou supprimez vos projets, expériences, compétences et informations
              publiques. Chaque enregistrement est partagé avec le site.
            </p>
          </div>
          <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm">
            <p className="font-semibold">
              {saving
                ? "Enregistrement…"
                : hasRow
                  ? "Connecté à Supabase"
                  : "Configuration requise"}
            </p>
            <p className="mt-1 text-blue-100">
              {hasRow ? "Modifications synchronisées" : "Initialisez le contenu pour commencer"}
            </p>
          </div>
        </div>
      </section>

      {message && (
        <p
          className={`rounded-xl border px-4 py-3 text-sm ${
            message.startsWith("Enregistré")
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
          role={message.startsWith("Enregistré") ? "status" : "alert"}
        >
          {message}
        </p>
      )}

      {loading ? (
        <div
          className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-600"
          role="status"
        >
          Chargement de vos données…
        </div>
      ) : !content ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#1C398F]">
            <FileText aria-hidden className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">Aucun contenu initialisé</h3>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
            La base ne contient pas encore le document du portfolio. Initialisez-le une seule fois
            avec les données actuelles du projet pour commencer à le gérer.
          </p>
          <button
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1C398F] px-5 text-sm font-semibold text-white transition hover:bg-[#172f76] disabled:opacity-60"
            disabled={saving}
            onClick={() => void saveContent(portfolioContentSchema.parse(initialPortfolioContent))}
            type="button"
          >
            <Plus className="h-4 w-4" aria-hidden />
            {saving ? "Initialisation…" : "Initialiser avec le contenu du portfolio"}
          </button>
        </div>
      ) : (
        <>
          <section aria-label="Résumé du contenu" className="grid gap-3 sm:grid-cols-3">
            <StatCard label="Projets" value={projectCount} icon={<FolderKanban aria-hidden />} />
            <StatCard
              label="Expériences et formations"
              value={experienceCount}
              icon={<BriefcaseBusiness aria-hidden />}
            />
            <StatCard label="Compétences" value={skillCount} icon={<Wrench aria-hidden />} />
          </section>

          <nav
            aria-label="Sections de gestion du contenu"
            className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-2 sm:grid-cols-3 lg:grid-cols-6"
          >
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                aria-pressed={tab === id}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition ${
                  tab === id
                    ? "bg-blue-50 text-[#1C398F] ring-1 ring-blue-100"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
                key={id}
                onClick={() => setTab(id)}
                type="button"
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {label}
              </button>
            ))}
          </nav>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            {tab === "profile" && (
              <ProfileEditor content={content} saving={saving} onSave={savePart} />
            )}
            {tab === "projects" && (
              <ProjectsEditor
                content={content}
                saving={saving}
                onSave={savePart}
                onDelete={requestDelete}
              />
            )}
            {tab === "experience" && (
              <ExperiencesEditor
                content={content}
                saving={saving}
                onSave={savePart}
                onDelete={requestDelete}
              />
            )}
            {tab === "skills" && (
              <SkillsEditor
                content={content}
                saving={saving}
                onSave={savePart}
                onDelete={requestDelete}
              />
            )}
            {tab === "social" && (
              <SocialEditor
                content={content}
                saving={saving}
                onSave={savePart}
                onDelete={requestDelete}
              />
            )}
            {tab === "sections" && (
              <SectionsEditor
                content={content}
                saving={saving}
                onSave={savePart}
                onDelete={requestDelete}
              />
            )}
          </div>
        </>
      )}

      <AlertDialog
        open={confirmation !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
      >
        <AlertDialogContent className="border-slate-200 bg-white text-slate-900">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmation?.description ??
                `Supprimer « ${confirmation?.label} » du portfolio public ? Cette action sera enregistrée immédiatement.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 text-white hover:bg-red-700"
              disabled={saving}
              onClick={(event) => {
                event.preventDefault();
                if (!confirmation) return;
                void confirmation.run().then((success) => {
                  if (success) setConfirmation(null);
                });
              }}
            >
              {saving ? "Suppression…" : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

interface EditorProps {
  content: PortfolioContent;
  saving: boolean;
  onSave: <T>(
    schema: z.ZodType<T>,
    value: unknown,
    update: (parsed: T) => PortfolioContent,
  ) => Promise<boolean>;
}

interface CollectionEditorProps extends EditorProps {
  onDelete: (label: string, run: () => Promise<boolean>, description?: string) => void;
}

function ProfileEditor({ content, saving, onSave }: EditorProps) {
  const [profileFormOpen, setProfileFormOpen] = useState(false);
  const [seoFormOpen, setSeoFormOpen] = useState(false);

  return (
    <div className="space-y-6">
      <EditorHeading
        title="Profil et référencement"
        description="Gérez les coordonnées, le texte de présentation et les informations de référencement."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-slate-200 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900">{content.profil.nom}</h3>
              <p className="mt-1 text-sm text-slate-600">{content.profil.titre}</p>
              <p className="mt-3 text-sm text-slate-500">{content.profil.email}</p>
            </div>
            <button
              className={secondaryButton}
              onClick={() => setProfileFormOpen(true)}
              type="button"
            >
              <Pencil aria-hidden className="h-4 w-4" /> Modifier
            </button>
          </div>
          <p className="mt-4 line-clamp-3 text-sm leading-6 text-slate-600">
            {content.profil.accroche}
          </p>
        </article>
        <article className="rounded-xl border border-slate-200 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900">Référencement SEO</h3>
              <p className="mt-2 text-sm font-medium text-slate-700">{content.seo.titre}</p>
            </div>
            <button className={secondaryButton} onClick={() => setSeoFormOpen(true)} type="button">
              <Pencil aria-hidden className="h-4 w-4" /> Modifier
            </button>
          </div>
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">
            {content.seo.description}
          </p>
        </article>
      </div>
      <ContentEditorDialog
        key="profile-form"
        open={profileFormOpen}
        title="Modifier le profil"
        description="Ces informations apparaissent sur le portfolio public."
        fields={profileFields}
        initialValues={content.profil}
        saving={saving}
        onOpenChange={setProfileFormOpen}
        onSave={(value) => onSave(profileSchema, value, (profil) => ({ ...content, profil }))}
      />
      <ContentEditorDialog
        key="seo-form"
        open={seoFormOpen}
        title="Modifier le référencement"
        description="Mettez à jour le titre et la description affichés dans les moteurs de recherche."
        fields={seoFields}
        initialValues={content.seo}
        saving={saving}
        onOpenChange={setSeoFormOpen}
        onSave={(value) => onSave(seoSchema, value, (seo) => ({ ...content, seo }))}
      />
    </div>
  );
}

function ProjectsEditor({ content, saving, onSave, onDelete }: CollectionEditorProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteWarning, setDeleteWarning] = useState("");
  const [projectFeedback, setProjectFeedback] = useState("");
  const [newProjectId, setNewProjectId] = useState<string | null>(null);
  const [newProjectMedia, setNewProjectMedia] = useState<StagedMediaFile[]>([]);
  const [newProjectMediaError, setNewProjectMediaError] = useState("");
  const [newProjectMediaProgress, setNewProjectMediaProgress] = useState<number | null>(null);
  const [newProjectMediaSaving, setNewProjectMediaSaving] = useState(false);
  const editing = editingIndex === null ? null : content.projets[editingIndex];

  function openCreate() {
    setEditingIndex(null);
    setProjectFeedback("");
    setNewProjectId(null);
    setNewProjectMedia([]);
    setNewProjectMediaError("");
    setNewProjectMediaProgress(null);
    setFormOpen(true);
  }

  function openEdit(index: number) {
    setEditingIndex(index);
    setFormOpen(true);
  }

  function handleFormOpenChange(open: boolean) {
    setFormOpen(open);
    if (!open) {
      setNewProjectId(null);
      setNewProjectMedia([]);
      setNewProjectMediaError("");
      setNewProjectMediaProgress(null);
    }
  }

  async function saveNewProject(value: Record<string, unknown>) {
    const result = projectSchema.safeParse(value);
    if (!result.success) {
      const issue = result.error.issues[0];
      setNewProjectMediaError(
        `Vérifiez le formulaire${issue?.path.length ? ` (${issue.path.join(".")})` : ""} : ${issue?.message ?? "donnée invalide."}`,
      );
      return false;
    }

    setNewProjectMediaSaving(true);
    setNewProjectMediaError("");
    setProjectFeedback("");
    const projectId = newProjectId ?? crypto.randomUUID();
    const existingProject = content.projets.find(
      (project) => project.id === projectId || project.slug === projectId,
    );
    const projectToSave: Project = {
      ...result.data,
      id: projectId,
      gallery: existingProject?.gallery ?? [],
      coverMediaId: existingProject?.coverMediaId,
    };
    let currentProjects = existingProject
      ? content.projets.map((project) =>
          project.id === projectId || project.slug === projectId ? projectToSave : project,
        )
      : [...content.projets, projectToSave];
    let currentProject = projectToSave;

    async function persistProject(updatedProject: Project) {
      return onSave(projectSchema, updatedProject, (parsed) => {
        currentProject = parsed;
        currentProjects = currentProjects.some(
          (project) => project.id === projectId || project.slug === projectId,
        )
          ? currentProjects.map((project) =>
              project.id === projectId || project.slug === projectId ? parsed : project,
            )
          : [...currentProjects, parsed];
        return { ...content, projets: currentProjects };
      });
    }

    try {
      if (!(await persistProject(projectToSave))) return false;
      setNewProjectId(projectId);

      if (newProjectMedia.length === 0) {
        setProjectFeedback("Projet créé et publié.");
        return true;
      }

      const totalBytes = newProjectMedia.reduce((total, { file }) => total + file.size, 0);
      let completedBytes = 0;
      let uploadedCount = 0;
      for (const stagedFile of newProjectMedia) {
        currentProject = await uploadProjectMediaFile(
          currentProject,
          stagedFile.file,
          persistProject,
          (progress) => {
            const overallProgress = Math.round(
              ((completedBytes + (stagedFile.file.size * progress) / 100) / totalBytes) * 100,
            );
            setNewProjectMediaProgress(Math.min(100, overallProgress));
          },
        );
        completedBytes += stagedFile.file.size;
        uploadedCount += 1;
        setNewProjectMedia((files) => files.filter(({ id }) => id !== stagedFile.id));
      }

      setProjectFeedback(
        `Projet créé et ${uploadedCount} média${uploadedCount === 1 ? "" : "s"} envoyé${uploadedCount === 1 ? "" : "s"}.`,
      );
      return true;
    } catch (error) {
      console.error("Failed to upload media for a newly created project.", error);
      setNewProjectMediaError(
        `Le projet est enregistré, mais l’envoi des médias a échoué. ${getErrorMessage(error)}`,
      );
      return false;
    } finally {
      setNewProjectMediaSaving(false);
      setNewProjectMediaProgress(null);
    }
  }

  async function saveProjectForm(value: Record<string, unknown>) {
    if (editingIndex === null) return saveNewProject(value);

    return onSave(projectSchema, value, (parsed) => {
      const currentProject = content.projets[editingIndex];
      const nextProject: Project = {
        ...parsed,
        id: currentProject?.id ?? currentProject?.slug,
        gallery: currentProject?.gallery ?? [],
        coverMediaId: currentProject?.coverMediaId,
      };
      return {
        ...content,
        projets: content.projets.map((project, index) =>
          index === editingIndex ? nextProject : project,
        ),
      };
    });
  }

  async function saveProjectMedia(updatedProject: Project) {
    const projectIndex = content.projets.findIndex((project) =>
      updatedProject.id
        ? project.id === updatedProject.id || project.slug === updatedProject.id
        : project.slug === updatedProject.slug,
    );
    if (projectIndex < 0) return false;
    return onSave(projectSchema, updatedProject, (parsed) => ({
      ...content,
      projets: content.projets.map((project, index) => (index === projectIndex ? parsed : project)),
    }));
  }

  return (
    <div className="space-y-5">
      <EditorHeading
        title="Projets"
        description={`${content.projets.length} projet${content.projets.length === 1 ? "" : "s"} publié${content.projets.length === 1 ? "" : "s"} sur le portfolio. Les modifications sont publiées dès leur enregistrement.`}
        action={<PrimaryButton onClick={openCreate} label="Ajouter un projet" />}
      />
      {projectFeedback && (
        <p
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
          role="status"
        >
          {projectFeedback}
        </p>
      )}
      {deleteWarning && (
        <p
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
          role="alert"
        >
          {deleteWarning}
        </p>
      )}
      {content.projets.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {content.projets.map((project, index) => (
            <article
              className="flex gap-4 rounded-xl border border-slate-200 p-4"
              key={project.slug}
            >
              {project.coverMediaId ? (
                <ProjectCoverImage
                  project={project}
                  className="h-20 w-20 shrink-0 rounded-lg bg-slate-100 object-cover"
                />
              ) : project.imageUrl ? (
                <img
                  alt={project.imageAlt ?? ""}
                  className="h-20 w-20 shrink-0 rounded-lg bg-slate-100 object-cover"
                  src={project.imageUrl}
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#1C398F]">
                  <FolderKanban aria-hidden className="h-7 w-7" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h3 className="line-clamp-1 font-bold text-slate-900">{project.titre}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-slate-500">{project.contexte}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className={secondaryButton} onClick={() => openEdit(index)} type="button">
                    <Pencil aria-hidden className="h-4 w-4" /> Modifier
                  </button>
                  <ProjectMediaManager project={project} onSaveProject={saveProjectMedia} />
                  <button
                    className={dangerButton}
                    onClick={() => {
                      setDeleteWarning("");
                      onDelete(
                        project.titre,
                        async () => {
                          const saved = await onSave(projectSchema, project, () => ({
                            ...content,
                            projets: content.projets.filter((_, itemIndex) => itemIndex !== index),
                          }));
                          if (!saved) return false;

                          const mediaPaths = (project.gallery ?? []).map((media) => media.path);
                          if (mediaPaths.length) {
                            try {
                              await removeAdminFiles(PORTFOLIO_MEDIA_BUCKET, mediaPaths);
                            } catch (error) {
                              console.error(
                                "Deleted project content but failed to remove its media files.",
                                error,
                              );
                              setDeleteWarning(
                                `Le projet a été supprimé, mais ${mediaPaths.length} fichier${mediaPaths.length === 1 ? "" : "s"} n’a pas pu être supprimé de Supabase Storage.`,
                              );
                            }
                          }
                          return true;
                        },
                        (project.gallery?.length ?? 0) > 0
                          ? `Supprimer « ${project.titre} » et ses ${project.gallery?.length} média${project.gallery?.length === 1 ? "" : "s"} du portfolio public ? Cette action sera enregistrée immédiatement.`
                          : undefined,
                      );
                    }}
                    type="button"
                  >
                    <Trash2 aria-hidden className="h-4 w-4" /> Supprimer
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState label="Aucun projet pour le moment." />
      )}
      <ContentEditorDialog
        key={editing ? `project-${editing.slug}` : "new-project"}
        open={formOpen}
        title={editing ? "Modifier le projet" : "Ajouter un projet"}
        description="Renseignez les champs qui seront affichés sur la page du projet."
        fields={projectFields}
        initialValues={editing ?? emptyProject}
        saving={saving || newProjectMediaSaving}
        onOpenChange={handleFormOpenChange}
        onSave={saveProjectForm}
      >
        {editingIndex === null && (
          <div className="space-y-3 rounded-xl border border-slate-200 p-4">
            <ProjectMediaSelection
              addButtonLabel="Ajouter des photos et vidéos"
              description="Les fichiers seront envoyés après l’enregistrement du projet."
              disabled={saving || newProjectMediaSaving}
              heading="Galerie médias"
              onError={setNewProjectMediaError}
              onSelectedFilesChange={setNewProjectMedia}
              projectTitle="Nouveau projet"
              selectedFiles={newProjectMedia}
              uploadProgress={newProjectMediaProgress}
            />
            {newProjectMediaError && (
              <p
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                role="alert"
              >
                {newProjectMediaError}
              </p>
            )}
          </div>
        )}
      </ContentEditorDialog>
    </div>
  );
}

function ExperiencesEditor({ content, saving, onSave, onDelete }: CollectionEditorProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const editing = editingIndex === null ? null : content.experiences[editingIndex];

  return (
    <div className="space-y-5">
      <EditorHeading
        title="Expériences et formations"
        description={`${content.experiences.length} entrée${content.experiences.length === 1 ? "" : "s"} dans votre parcours.`}
        action={
          <PrimaryButton
            label="Ajouter une entrée"
            onClick={() => {
              setEditingIndex(null);
              setFormOpen(true);
            }}
          />
        }
      />
      {content.experiences.length ? (
        <div className="space-y-3">
          {content.experiences.map((item, index) => (
            <article
              className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 p-4"
              key={`${item.intitule}-${index}`}
            >
              <div className="min-w-0">
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1C398F]">
                  {item.type}
                </span>
                <h3 className="mt-2 font-bold text-slate-900">{item.intitule}</h3>
                <p className="mt-1 text-sm text-slate-600">
                  {item.organisation} · {item.lieu} · {item.periode}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  className={secondaryButton}
                  onClick={() => {
                    setEditingIndex(index);
                    setFormOpen(true);
                  }}
                  type="button"
                >
                  <Pencil aria-hidden className="h-4 w-4" /> Modifier
                </button>
                <button
                  className={dangerButton}
                  onClick={() =>
                    onDelete(item.intitule, async () =>
                      onSave(experienceSchema, item, () => ({
                        ...content,
                        experiences: content.experiences.filter(
                          (_, itemIndex) => itemIndex !== index,
                        ),
                      })),
                    )
                  }
                  type="button"
                >
                  <Trash2 aria-hidden className="h-4 w-4" /> Supprimer
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState label="Aucune expérience ni formation pour le moment." />
      )}
      <ContentEditorDialog
        key={editing ? `experience-${editing.intitule}-${editingIndex}` : "new-experience"}
        open={formOpen}
        title={editing ? "Modifier le parcours" : "Ajouter au parcours"}
        description="Ajoutez une formation ou une expérience professionnelle."
        fields={experienceFields}
        initialValues={editing ?? emptyExperience}
        saving={saving}
        onOpenChange={setFormOpen}
        onSave={(value) =>
          onSave(experienceSchema, value, (parsed) => ({
            ...content,
            experiences:
              editingIndex === null
                ? [...content.experiences, parsed]
                : content.experiences.map((item, index) =>
                    index === editingIndex ? parsed : item,
                  ),
          }))
        }
      />
    </div>
  );
}

function SkillsEditor({ content, saving, onSave, onDelete }: CollectionEditorProps) {
  const [categoryIndex, setCategoryIndex] = useState<number | null>(null);
  const [skillIndex, setSkillIndex] = useState<number | null>(null);
  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  const [skillFormOpen, setSkillFormOpen] = useState(false);
  const editingCategory = categoryIndex === null ? null : content.competences[categoryIndex];
  const editingSkill =
    categoryIndex === null || skillIndex === null
      ? null
      : (content.competences[categoryIndex]?.competences[skillIndex] ?? null);

  return (
    <div className="space-y-5">
      <EditorHeading
        title="Compétences"
        description="Organisez vos compétences par catégories et gérez chaque élément."
        action={
          <PrimaryButton
            label="Ajouter une catégorie"
            onClick={() => {
              setCategoryIndex(null);
              setCategoryFormOpen(true);
            }}
          />
        }
      />
      {content.competences.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {content.competences.map((category, index) => (
            <article
              className="rounded-xl border border-slate-200 p-4"
              key={`${category.categorie}-${index}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">{category.categorie}</h3>
                  <p className="text-xs text-slate-500">
                    {category.competences.length} compétence(s)
                  </p>
                </div>
                <div className="flex gap-2">
                  <IconButton
                    label={`Modifier ${category.categorie}`}
                    icon={<Pencil aria-hidden />}
                    onClick={() => {
                      setCategoryIndex(index);
                      setCategoryFormOpen(true);
                    }}
                  />
                  <IconButton
                    label={`Supprimer ${category.categorie}`}
                    danger
                    icon={<Trash2 aria-hidden />}
                    onClick={() =>
                      onDelete(category.categorie, async () =>
                        onSave(skillCategorySchema, category, () => ({
                          ...content,
                          competences: content.competences.filter(
                            (_, itemIndex) => itemIndex !== index,
                          ),
                        })),
                      )
                    }
                  />
                </div>
              </div>
              <ul className="mt-4 divide-y divide-slate-100">
                {category.competences.map((skill, itemIndex) => (
                  <li
                    className="flex items-center justify-between gap-3 py-2.5"
                    key={`${skill.nom}-${itemIndex}`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{skill.nom}</p>
                      <p className="text-xs text-slate-500">
                        {skill.niveau ?? "Niveau non précisé"} · {skill.icone}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <IconButton
                        label={`Modifier ${skill.nom}`}
                        icon={<Pencil aria-hidden />}
                        onClick={() => {
                          setCategoryIndex(index);
                          setSkillIndex(itemIndex);
                          setSkillFormOpen(true);
                        }}
                      />
                      <IconButton
                        label={`Supprimer ${skill.nom}`}
                        danger
                        icon={<Trash2 aria-hidden />}
                        onClick={() =>
                          onDelete(skill.nom, async () =>
                            onSave(skillSchema, skill, () => ({
                              ...content,
                              competences: content.competences.map((entry, entryIndex) =>
                                entryIndex === index
                                  ? {
                                      ...entry,
                                      competences: entry.competences.filter(
                                        (_, skillItemIndex) => skillItemIndex !== itemIndex,
                                      ),
                                    }
                                  : entry,
                              ),
                            })),
                          )
                        }
                      />
                    </div>
                  </li>
                ))}
              </ul>
              <button
                className="mt-2 inline-flex min-h-9 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-[#1C398F] hover:bg-blue-50"
                onClick={() => {
                  setCategoryIndex(index);
                  setSkillIndex(null);
                  setSkillFormOpen(true);
                }}
                type="button"
              >
                <Plus aria-hidden className="h-4 w-4" /> Ajouter une compétence
              </button>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState label="Aucune catégorie de compétence pour le moment." />
      )}
      <ContentEditorDialog
        key={editingCategory ? `category-${categoryIndex}` : "new-category"}
        open={categoryFormOpen}
        title={editingCategory ? "Modifier la catégorie" : "Ajouter une catégorie"}
        description="Créez un groupe pour organiser les compétences."
        fields={categoryFields}
        initialValues={editingCategory ?? { categorie: "" }}
        saving={saving}
        onOpenChange={setCategoryFormOpen}
        onSave={(value) =>
          onSave(
            skillCategorySchema,
            { ...value, competences: editingCategory?.competences ?? [] },
            (parsed) => ({
              ...content,
              competences:
                categoryIndex === null
                  ? [...content.competences, parsed]
                  : content.competences.map((item, index) =>
                      index === categoryIndex ? parsed : item,
                    ),
            }),
          )
        }
      />
      <ContentEditorDialog
        key={editingSkill ? `skill-${categoryIndex}-${skillIndex}` : `new-skill-${categoryIndex}`}
        open={skillFormOpen}
        title={editingSkill ? "Modifier la compétence" : "Ajouter une compétence"}
        description={`Catégorie : ${editingCategory?.categorie ?? ""}`}
        fields={skillFields}
        initialValues={editingSkill ?? emptySkill}
        saving={saving}
        onOpenChange={setSkillFormOpen}
        onSave={(value) =>
          onSave(skillSchema, value, (parsed) => ({
            ...content,
            competences: content.competences.map((category, index) =>
              index !== categoryIndex
                ? category
                : {
                    ...category,
                    competences:
                      skillIndex === null
                        ? [...category.competences, parsed]
                        : category.competences.map((skill, itemIndex) =>
                            itemIndex === skillIndex ? parsed : skill,
                          ),
                  },
            ),
          }))
        }
      />
    </div>
  );
}

function SocialEditor({ content, saving, onSave, onDelete }: CollectionEditorProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const editing = editingIndex === null ? null : content.liensSociaux[editingIndex];

  return (
    <div className="space-y-5">
      <EditorHeading
        title="Réseaux sociaux"
        description="Gérez les liens vers vos profils publics."
        action={
          <PrimaryButton
            label="Ajouter un lien"
            onClick={() => {
              setEditingIndex(null);
              setFormOpen(true);
            }}
          />
        }
      />
      {content.liensSociaux.length ? (
        <div className="divide-y divide-slate-100">
          {content.liensSociaux.map((social, index) => (
            <article
              className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0"
              key={`${social.nom}-${index}`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1C398F]">
                  <Link2 aria-hidden className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-900">{social.nom}</h3>
                  <p className="truncate text-sm text-slate-500">{social.url}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  className={secondaryButton}
                  onClick={() => {
                    setEditingIndex(index);
                    setFormOpen(true);
                  }}
                  type="button"
                >
                  <Pencil aria-hidden className="h-4 w-4" /> Modifier
                </button>
                <button
                  className={dangerButton}
                  onClick={() =>
                    onDelete(social.nom, async () =>
                      onSave(socialLinkSchema, social, () => ({
                        ...content,
                        liensSociaux: content.liensSociaux.filter(
                          (_, itemIndex) => itemIndex !== index,
                        ),
                      })),
                    )
                  }
                  type="button"
                >
                  <Trash2 aria-hidden className="h-4 w-4" /> Supprimer
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState label="Aucun lien social. Ajoutez vos profils pour les rendre visibles." />
      )}
      <ContentEditorDialog
        key={editing ? `social-${editingIndex}` : "new-social"}
        open={formOpen}
        title={editing ? "Modifier le lien" : "Ajouter un lien social"}
        description="Le lien sera affiché dans les coordonnées publiques."
        fields={socialFields}
        initialValues={editing ?? emptySocial}
        saving={saving}
        onOpenChange={setFormOpen}
        onSave={(value) =>
          onSave(socialLinkSchema, value, (parsed) => ({
            ...content,
            liensSociaux:
              editingIndex === null
                ? [...content.liensSociaux, parsed]
                : content.liensSociaux.map((item, index) =>
                    index === editingIndex ? parsed : item,
                  ),
          }))
        }
      />
    </div>
  );
}

function SectionsEditor({ content, saving, onSave, onDelete }: CollectionEditorProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const editing = editingIndex === null ? null : content.sections[editingIndex];
  const sectionIds = [
    "accueil",
    "a-propos",
    "competences",
    "projets",
    "services",
    "contact",
  ] as const;
  const availableSectionFields = sectionFields.map((field) =>
    field.name === "id"
      ? {
          ...field,
          ...(field.options
            ? {
                options: field.options.filter(
                  (option) =>
                    option.value === editing?.id ||
                    !content.sections.some((section) => section.id === option.value),
                ),
              }
            : {}),
        }
      : field,
  );

  return (
    <div className="space-y-5">
      <EditorHeading
        title="Menu du site"
        description="Définissez les liens de navigation visibles sur le portfolio public."
        action={
          <PrimaryButton
            disabled={content.sections.length >= sectionIds.length}
            label="Ajouter une section"
            onClick={() => {
              setEditingIndex(null);
              setFormOpen(true);
            }}
          />
        }
      />
      <div className="space-y-2">
        {content.sections.map((section, index) => (
          <article
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
            key={`${section.id}-${index}`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-sm font-bold text-slate-600">
                {index + 1}
              </span>
              <div>
                <h3 className="font-semibold text-slate-900">{section.label}</h3>
                <p className="text-xs text-slate-500">{section.id}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <IconButton
                label={`Modifier ${section.label}`}
                icon={<Pencil aria-hidden />}
                onClick={() => {
                  setEditingIndex(index);
                  setFormOpen(true);
                }}
              />
              <IconButton
                label={`Supprimer ${section.label}`}
                danger
                icon={<Trash2 aria-hidden />}
                onClick={() =>
                  onDelete(section.label, async () =>
                    onSave(sectionSchema, section, () => ({
                      ...content,
                      sections: content.sections.filter((_, itemIndex) => itemIndex !== index),
                    })),
                  )
                }
              />
            </div>
          </article>
        ))}
      </div>
      <ContentEditorDialog
        key={editing ? `section-${editingIndex}` : "new-section"}
        open={formOpen}
        title={editing ? "Modifier la section" : "Ajouter une section"}
        description="Choisissez une destination et le libellé affiché dans la navigation."
        fields={availableSectionFields}
        initialValues={editing ?? { id: "", label: "" }}
        saving={saving}
        onOpenChange={setFormOpen}
        onSave={(value) =>
          onSave(sectionSchema, value, (parsed) => ({
            ...content,
            sections:
              editingIndex === null
                ? [...content.sections, parsed]
                : content.sections.map((section, index) =>
                    index === editingIndex ? parsed : section,
                  ),
          }))
        }
      />
    </div>
  );
}

function EditorHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </div>
      {action}
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <article className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1C398F] [&>svg]:h-5 [&>svg]:w-5">
        {icon}
      </span>
      <div>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        <p className="text-xs text-slate-500">{label}</p>
      </div>
    </article>
  );
}

function PrimaryButton({
  label,
  onClick,
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#1C398F] px-4 text-sm font-semibold text-white transition hover:bg-[#172f76] disabled:cursor-not-allowed disabled:opacity-50"
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <Plus aria-hidden className="h-4 w-4" />
      {label}
    </button>
  );
}

function IconButton({
  label,
  icon,
  onClick,
  danger = false,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      aria-label={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition ${
        danger
          ? "border-red-200 text-red-600 hover:bg-red-50"
          : "border-slate-200 text-slate-600 hover:bg-slate-50"
      }`}
      onClick={onClick}
      type="button"
    >
      {icon}
    </button>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
      <Search aria-hidden className="mx-auto h-7 w-7 text-slate-400" />
      <p className="mt-2 text-sm text-slate-600">{label}</p>
    </div>
  );
}

const secondaryButton =
  "inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50";
const dangerButton =
  "inline-flex min-h-9 items-center gap-2 rounded-lg border border-red-200 px-3 text-sm font-semibold text-red-700 transition hover:bg-red-50";

const emptyProject = {
  slug: "",
  titre: "",
  contexte: "",
  resume: "",
  description: "",
  outils: [],
  competences: [],
};
const emptyExperience = {
  type: "Expérience",
  intitule: "",
  organisation: "",
  lieu: "",
  periode: "",
};
const emptySkill = { nom: "", icone: "pen-tool" };
const emptySocial = { nom: "", url: "" };
