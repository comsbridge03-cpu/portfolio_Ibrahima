import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PortfolioContentDashboard } from "@/components/admin/portfolio-content-dashboard";
import { initialPortfolioContent } from "@/content/portfolio";

const {
  maybeSingleMock,
  upsertMock,
  uploadAdminFileMock,
  removeAdminFilesMock,
  getProjectMediaUrlMock,
} = vi.hoisted(() => ({
  maybeSingleMock: vi.fn(),
  upsertMock: vi.fn(),
  uploadAdminFileMock: vi.fn(),
  removeAdminFilesMock: vi.fn(),
  getProjectMediaUrlMock: vi.fn(),
}));

vi.mock("@/lib/supabase-browser", () => ({
  getBrowserSupabaseClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: maybeSingleMock }),
      }),
      upsert: upsertMock,
    }),
  }),
}));

vi.mock("@/lib/admin-storage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/admin-storage")>();
  return {
    ...actual,
    uploadAdminFile: uploadAdminFileMock,
    removeAdminFiles: removeAdminFilesMock,
  };
});

vi.mock("@/lib/portfolio-media", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/portfolio-media")>();
  return { ...actual, getProjectMediaUrl: getProjectMediaUrlMock };
});

describe("Portfolio content dashboard", () => {
  beforeEach(() => {
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn((file: Blob) => `blob:test/${file.size}`),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
    maybeSingleMock.mockResolvedValue({
      data: { content: structuredClone(initialPortfolioContent) },
      error: null,
    });
    upsertMock.mockResolvedValue({ error: null });
    uploadAdminFileMock.mockResolvedValue(undefined);
    removeAdminFilesMock.mockResolvedValue(undefined);
    getProjectMediaUrlMock.mockResolvedValue("https://storage.example/media");
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("adds a project using the form and saves it to the shared Supabase document", async () => {
    render(<PortfolioContentDashboard />);

    await screen.findByText("Gérez votre contenu");
    fireEvent.click(screen.getByRole("button", { name: "Ajouter un projet" }));

    fireEvent.change(screen.getByLabelText(/Identifiant URL/), {
      target: { value: "nouveau-projet" },
    });
    fireEvent.change(screen.getByLabelText("Titre du projet"), {
      target: { value: "Nouveau projet" },
    });
    fireEvent.change(screen.getByLabelText("Contexte / date"), {
      target: { value: "Projet personnel · 2026" },
    });
    fireEvent.change(screen.getByLabelText("Résumé"), {
      target: { value: "Résumé du nouveau projet" },
    });
    fireEvent.change(screen.getByLabelText("Description détaillée"), {
      target: { value: "Description du nouveau projet" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await screen.findByText("Enregistré. Le portfolio public est mis à jour.");

    expect(upsertMock).toHaveBeenCalledOnce();
    const savedDocument = upsertMock.mock.calls[0]?.[0];
    expect(savedDocument.id).toBe("main");
    expect(savedDocument.content.projets.at(-1)).toMatchObject({
      slug: "nouveau-projet",
      titre: "Nouveau projet",
      outils: [],
    });
    expect(savedDocument.content.projets.at(-1).id).toBeTruthy();
    expect(savedDocument.content.projets.at(-1).gallery).toEqual([]);
  });

  it("creates the project before uploading and associates staged media with its ID", async () => {
    const sequence: string[] = [];
    upsertMock.mockImplementation(async (document) => {
      const project = document.content.projets.at(-1);
      sequence.push(`save:${project.gallery?.length ?? 0}`);
      return { error: null };
    });
    uploadAdminFileMock.mockImplementation(async (_bucket, path) => {
      sequence.push(`upload:${path}`);
    });

    render(<PortfolioContentDashboard />);
    await screen.findByText("Gérez votre contenu");
    fireEvent.click(screen.getByRole("button", { name: "Ajouter un projet" }));
    fireEvent.change(screen.getByLabelText(/Identifiant URL/), {
      target: { value: "projet-avec-media" },
    });
    fireEvent.change(screen.getByLabelText("Titre du projet"), {
      target: { value: "Projet avec média" },
    });
    fireEvent.change(screen.getByLabelText("Contexte / date"), {
      target: { value: "Projet personnel · 2026" },
    });
    fireEvent.change(screen.getByLabelText("Résumé"), {
      target: { value: "Résumé du projet" },
    });
    fireEvent.change(screen.getByLabelText("Description détaillée"), {
      target: { value: "Description du projet" },
    });
    fireEvent.change(screen.getByLabelText("Sélectionner des médias pour Nouveau projet"), {
      target: { files: [new File(["image"], "couverture.png", { type: "image/png" })] },
    });

    await screen.findByRole("img", { name: "Aperçu de couverture.png" });
    expect(uploadAdminFileMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await screen.findByText("Projet créé et 1 média envoyé.");
    expect(sequence).toHaveLength(3);
    expect(sequence[0]).toBe("save:0");
    const createdId = upsertMock.mock.calls[0]?.[0].content.projets.at(-1).id;
    const uploadedPath = sequence[1]?.replace(/^upload:/, "");
    expect(sequence[1]).toMatch(
      new RegExp(`^upload:projects/${createdId}/[0-9a-f-]+-couverture\\.png$`),
    );
    expect(sequence[2]).toBe("save:1");

    const mediaSavedProject = upsertMock.mock.calls[1]?.[0].content.projets.at(-1);
    expect(mediaSavedProject).toMatchObject({
      id: createdId,
      gallery: [
        {
          path: uploadedPath,
          name: "couverture.png",
          kind: "photo",
          mimeType: "image/png",
        },
      ],
    });
  });

  it("keeps a failed upload retryable without creating a duplicate project", async () => {
    uploadAdminFileMock
      .mockRejectedValueOnce(new Error("Storage indisponible"))
      .mockResolvedValueOnce(undefined);

    render(<PortfolioContentDashboard />);
    await screen.findByText("Gérez votre contenu");
    fireEvent.click(screen.getByRole("button", { name: "Ajouter un projet" }));
    fireEvent.change(screen.getByLabelText(/Identifiant URL/), {
      target: { value: "projet-a-reprendre" },
    });
    fireEvent.change(screen.getByLabelText("Titre du projet"), {
      target: { value: "Projet à reprendre" },
    });
    fireEvent.change(screen.getByLabelText("Contexte / date"), {
      target: { value: "Projet personnel · 2026" },
    });
    fireEvent.change(screen.getByLabelText("Résumé"), {
      target: { value: "Résumé du projet" },
    });
    fireEvent.change(screen.getByLabelText("Description détaillée"), {
      target: { value: "Description du projet" },
    });
    fireEvent.change(screen.getByLabelText("Sélectionner des médias pour Nouveau projet"), {
      target: { files: [new File(["image"], "visuel.jpg", { type: "image/jpeg" })] },
    });
    await screen.findByRole("img", { name: "Aperçu de visuel.jpg" });

    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await screen.findByText(/Le projet est enregistré, mais l’envoi des médias a échoué/);
    expect(upsertMock).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await screen.findByText("Projet créé et 1 média envoyé.");

    const projectIds = upsertMock.mock.calls.map((call) => call[0].content.projets.at(-1).id);
    expect(new Set(projectIds).size).toBe(1);
    expect(upsertMock.mock.calls.at(-1)?.[0].content.projets).toHaveLength(
      initialPortfolioContent.projets.length + 1,
    );
    expect(uploadAdminFileMock).toHaveBeenCalledTimes(2);
  });

  it("shows a clear media action on every project card", async () => {
    render(<PortfolioContentDashboard />);

    await screen.findByText("Gérez votre contenu");

    expect(screen.getAllByRole("button", { name: /Ajouter un média au projet/ })).toHaveLength(
      initialPortfolioContent.projets.length,
    );
  });

  it("updates a project through its edit form", async () => {
    render(<PortfolioContentDashboard />);

    await screen.findByText("Gérez votre contenu");
    fireEvent.click(screen.getAllByRole("button", { name: "Modifier" })[0]!);
    fireEvent.change(screen.getByLabelText("Titre du projet"), {
      target: { value: "Titre modifié" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await screen.findByText("Enregistré. Le portfolio public est mis à jour.");

    const savedDocument = upsertMock.mock.calls[0]?.[0];
    expect(savedDocument.content.projets[0].titre).toBe("Titre modifié");
  });

  it("preserves a project's media and cover when editing its details", async () => {
    const content = structuredClone(initialPortfolioContent);
    content.projets[0] = {
      ...content.projets[0]!,
      id: "stable-project-id",
      gallery: [
        {
          id: "photo-id",
          path: "projects/stable-project-id/photo.jpg",
          name: "photo.jpg",
          kind: "photo",
          mimeType: "image/jpeg",
          size: 1024,
          createdAt: "2026-12-15T00:00:00.000Z",
        },
      ],
      coverMediaId: "photo-id",
    };
    maybeSingleMock.mockResolvedValue({ data: { content }, error: null });
    render(<PortfolioContentDashboard />);

    await screen.findByText("Gérez votre contenu");
    fireEvent.click(screen.getAllByRole("button", { name: "Modifier" })[0]!);
    fireEvent.change(screen.getByLabelText("Titre du projet"), {
      target: { value: "Titre modifié" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await screen.findByText("Enregistré. Le portfolio public est mis à jour.");

    const savedProject = upsertMock.mock.calls[0]?.[0].content.projets[0];
    expect(savedProject).toMatchObject({
      id: "stable-project-id",
      titre: "Titre modifié",
      coverMediaId: "photo-id",
      gallery: [{ path: "projects/stable-project-id/photo.jpg" }],
    });
  });

  it("deletes a project only after confirmation and saves the result", async () => {
    render(<PortfolioContentDashboard />);

    await screen.findByText("Gérez votre contenu");
    fireEvent.click(screen.getAllByRole("button", { name: "Supprimer" })[0]!);
    fireEvent.click(screen.getAllByRole("button", { name: "Supprimer" }).at(-1)!);

    await waitFor(() => expect(upsertMock).toHaveBeenCalledOnce());

    const savedDocument = upsertMock.mock.calls[0]?.[0];
    expect(savedDocument.content.projets).toHaveLength(initialPortfolioContent.projets.length - 1);
  });
});
