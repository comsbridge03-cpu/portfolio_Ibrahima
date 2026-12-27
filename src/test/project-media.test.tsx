import { fireEvent, render, screen, waitFor, cleanup, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ProjectMediaManager } from "@/components/admin/project-media-manager";
import { CreationGalleries } from "@/components/site/CreationGalleries";
import { ProjectGallery } from "@/components/site/ProjectGallery";
import type { Project } from "@/lib/portfolio-schema";

const {
  uploadAdminFileMock,
  removeAdminFilesMock,
  getProjectMediaUrlMock,
  listPortfolioMediaMock,
} = vi.hoisted(() => ({
  uploadAdminFileMock: vi.fn(),
  removeAdminFilesMock: vi.fn(),
  getProjectMediaUrlMock: vi.fn(),
  listPortfolioMediaMock: vi.fn(),
}));

vi.mock("@/lib/admin-storage", () => ({
  uploadAdminFile: uploadAdminFileMock,
  removeAdminFiles: removeAdminFilesMock,
}));

vi.mock("@/lib/portfolio-media", () => ({
  MAX_PHOTO_SIZE: 10 * 1024 * 1024,
  MAX_VIDEO_SIZE: 50 * 1024 * 1024,
  PORTFOLIO_MEDIA_BUCKET: "portfolio-media",
  createProjectMediaPath: (projectId: string, file: File) => `projects/${projectId}/${file.name}`,
  getPortfolioMediaMimeType: (file: File) => file.type,
  getProjectMediaLabel: (media: { alt?: string; name: string }) => media.alt || media.name,
  getProjectMediaUrl: getProjectMediaUrlMock,
  getPortfolioMediaLabel: (name: string) => name,
  listPortfolioMedia: listPortfolioMediaMock,
  validatePortfolioMediaFile: vi.fn(),
}));

const initialProject: Project = {
  id: "project-id",
  slug: "demo",
  titre: "Projet test",
  contexte: "Projet personnel",
  resume: "Résumé",
  description: "Description",
  outils: [],
  gallery: [],
};

function ProjectEditorHarness({
  onSaveProject,
}: {
  onSaveProject: (project: Project) => Promise<boolean>;
}) {
  const [project, setProject] = useState(initialProject);
  return (
    <ProjectMediaManager
      project={project}
      onSaveProject={async (nextProject) => {
        const saved = await onSaveProject(nextProject);
        if (saved) setProject(nextProject);
        return saved;
      }}
    />
  );
}

describe("project media management and galleries", () => {
  beforeEach(() => {
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn((file: Blob) => `blob:test/${file.size}`),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
    uploadAdminFileMock.mockResolvedValue(undefined);
    removeAdminFilesMock.mockResolvedValue(undefined);
    getProjectMediaUrlMock.mockImplementation(
      async (path: string) => `https://storage.example/${path}`,
    );
    listPortfolioMediaMock.mockResolvedValue([]);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("previews a project photo before explicit upload and can select it as cover", async () => {
    const saveProject = vi.fn(async (_project: Project) => true);
    render(<ProjectEditorHarness onSaveProject={saveProject} />);
    fireEvent.click(screen.getByRole("button", { name: /Ajouter un média au projet Projet test/ }));
    fireEvent.change(screen.getByLabelText("Sélectionner des médias pour Projet test"), {
      target: { files: [new File(["photo"], "visuel.gif", { type: "image/gif" })] },
    });

    await screen.findByRole("img", { name: "Aperçu de visuel.gif" });
    expect(uploadAdminFileMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Envoyer 1 média" }));

    await waitFor(() => expect(saveProject).toHaveBeenCalledOnce());
    const savedProject = saveProject.mock.calls[0]![0];
    expect(savedProject.gallery?.[0]).toMatchObject({
      path: "projects/project-id/visuel.gif",
      name: "visuel.gif",
      kind: "photo",
      mimeType: "image/gif",
    });
    expect(uploadAdminFileMock).toHaveBeenCalledWith(
      "portfolio-media",
      "projects/project-id/visuel.gif",
      expect.any(File),
      expect.any(Function),
      10 * 1024 * 1024,
      "image/gif",
    );

    await screen.findByRole("button", { name: "Choisir en couverture" });
    fireEvent.click(screen.getByRole("button", { name: "Choisir en couverture" }));
    await waitFor(() => expect(saveProject).toHaveBeenCalledTimes(2));
    expect(saveProject.mock.calls[1]?.[0].coverMediaId).toBe(savedProject.gallery?.[0]?.id);
  });

  it("registers videos for only the selected project", async () => {
    const saveProject = vi.fn(async (_project: Project) => true);
    render(<ProjectEditorHarness onSaveProject={saveProject} />);
    fireEvent.click(screen.getByRole("button", { name: /Ajouter un média au projet Projet test/ }));
    fireEvent.change(screen.getByLabelText("Sélectionner des médias pour Projet test"), {
      target: { files: [new File(["video"], "clip.mov", { type: "video/quicktime" })] },
    });

    await screen.findByLabelText("Aperçu de clip.mov");
    expect(uploadAdminFileMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Envoyer 1 média" }));

    await waitFor(() => expect(saveProject).toHaveBeenCalledOnce());
    expect(saveProject.mock.calls[0]?.[0].gallery?.[0]).toMatchObject({
      path: "projects/project-id/clip.mov",
      kind: "video",
      mimeType: "video/quicktime",
    });
    expect(uploadAdminFileMock).toHaveBeenCalledOnce();
    expect(removeAdminFilesMock).not.toHaveBeenCalled();
  });

  it("lets the admin remove a selected file before uploading", async () => {
    const saveProject = vi.fn(async (_project: Project) => true);
    render(<ProjectEditorHarness onSaveProject={saveProject} />);
    fireEvent.click(screen.getByRole("button", { name: /Ajouter un média au projet Projet test/ }));
    fireEvent.change(screen.getByLabelText("Sélectionner des médias pour Projet test"), {
      target: { files: [new File(["photo"], "a-retirer.jpg", { type: "image/jpeg" })] },
    });

    await screen.findByRole("img", { name: "Aperçu de a-retirer.jpg" });
    fireEvent.click(screen.getByRole("button", { name: "Retirer a-retirer.jpg avant l’envoi" }));

    expect(screen.queryByRole("img", { name: "Aperçu de a-retirer.jpg" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Envoyer les médias" })).toBeDisabled();
    expect(uploadAdminFileMock).not.toHaveBeenCalled();
    expect(saveProject).not.toHaveBeenCalled();
  });

  it("shows upload progress while sending selected media", async () => {
    let finishUpload: (() => void) | undefined;
    uploadAdminFileMock.mockImplementation(
      async (_bucket, _path, _file, onProgress: (progress: number) => void) => {
        onProgress(50);
        await new Promise<void>((resolve) => {
          finishUpload = resolve;
        });
      },
    );
    const saveProject = vi.fn(async (_project: Project) => true);
    render(<ProjectEditorHarness onSaveProject={saveProject} />);
    fireEvent.click(screen.getByRole("button", { name: /Ajouter un média au projet Projet test/ }));
    fireEvent.change(screen.getByLabelText("Sélectionner des médias pour Projet test"), {
      target: { files: [new File(["photo"], "progress.jpg", { type: "image/jpeg" })] },
    });

    await screen.findByRole("img", { name: "Aperçu de progress.jpg" });
    fireEvent.click(screen.getByRole("button", { name: "Envoyer 1 média" }));

    const progress = await screen.findByRole("progressbar", {
      name: "Progression du téléversement",
    });
    expect(progress).toHaveAttribute("value", "50");

    finishUpload?.();
    await screen.findByRole("status");
  });

  it("removes media metadata and the associated Storage object", async () => {
    const existingProject: Project = {
      ...initialProject,
      gallery: [
        {
          id: "photo-id",
          path: "projects/project-id/photo.jpg",
          name: "photo.jpg",
          kind: "photo",
          mimeType: "image/jpeg",
          size: 1024,
          createdAt: "2026-12-15T00:00:00.000Z",
        },
      ],
      coverMediaId: "photo-id",
    };
    const saveProject = vi.fn(async (_project: Project) => true);
    render(<ProjectMediaManager project={existingProject} onSaveProject={saveProject} />);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: /Ajouter un média au projet Projet test/ }));
    await screen.findByRole("button", { name: "Supprimer photo.jpg" });
    fireEvent.click(screen.getByRole("button", { name: "Supprimer photo.jpg" }));

    await waitFor(() => expect(saveProject).toHaveBeenCalledOnce());
    expect(saveProject.mock.calls[0]?.[0].gallery).toEqual([]);
    expect(saveProject.mock.calls[0]?.[0].coverMediaId).toBeUndefined();
    await waitFor(() =>
      expect(removeAdminFilesMock).toHaveBeenCalledWith("portfolio-media", [
        "projects/project-id/photo.jpg",
      ]),
    );
  });

  it("renders a project's own photos and playable videos and enlarges photos", async () => {
    const project: Project = {
      ...initialProject,
      gallery: [
        {
          id: "photo-id",
          path: "projects/project-id/photo.jpg",
          name: "photo.jpg",
          kind: "photo",
          mimeType: "image/jpeg",
          size: 1024,
          createdAt: "2026-12-15T00:00:00.000Z",
        },
        {
          id: "video-id",
          path: "projects/project-id/clip.mp4",
          name: "clip.mp4",
          kind: "video",
          mimeType: "video/mp4",
          size: 2048,
          createdAt: "2026-12-15T00:00:00.000Z",
        },
      ],
    };
    render(<ProjectGallery project={project} />);

    const enlargeButton = await screen.findByRole("button", { name: "Agrandir photo.jpg" });
    const video = await screen.findByLabelText("clip.mp4");
    expect(video).toHaveAttribute("controls");
    expect(video).toHaveAttribute("src", "https://storage.example/projects/project-id/clip.mp4");

    fireEvent.click(enlargeButton);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("img", { name: "photo.jpg" })).toHaveAttribute(
      "src",
      "https://storage.example/projects/project-id/photo.jpg",
    );
  });

  it("opens the creation gallery with zoom controls and touch navigation", async () => {
    listPortfolioMediaMock.mockImplementation(async (kind: string) =>
      kind === "photos"
        ? [
            {
              name: "creation-one.jpg",
              path: "photos/creation-one.jpg",
              url: "https://storage.example/photos/creation-one.jpg",
              createdAt: null,
            },
            {
              name: "creation-two.jpg",
              path: "photos/creation-two.jpg",
              url: "https://storage.example/photos/creation-two.jpg",
              createdAt: null,
            },
          ]
        : [],
    );
    render(<CreationGalleries />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Ouvrir la photo 1 en grand format" }),
    );
    expect(screen.queryByText("creation-one.jpg")).not.toBeInTheDocument();
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByText("creation-one.jpg")).not.toBeInTheDocument();
    const image = within(dialog).getByRole("img", { name: "Photo 1" });
    expect(image).toHaveStyle({ transform: "translate(0px, 0px) scale(1)" });

    fireEvent.click(within(dialog).getByRole("button", { name: "Agrandir le zoom" }));
    expect(image).toHaveStyle({ transform: "translate(0px, 0px) scale(1.25)" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Création suivante" }));
    expect(within(dialog).getByRole("img", { name: "Photo 2" })).toBeInTheDocument();

    const stage = within(dialog).getByRole("group", { name: "Navigation de la galerie" });
    const startTouch = { clientX: 240, clientY: 100 };
    fireEvent.touchStart(stage, { changedTouches: [startTouch], touches: [startTouch] });
    fireEvent.touchEnd(stage, {
      changedTouches: [{ clientX: 80, clientY: 104 }],
      touches: [],
    });
    expect(within(dialog).getByRole("img", { name: "Photo 1" })).toBeInTheDocument();
  });

  it("shows a short design selection by default and lets visitors expand it", async () => {
    listPortfolioMediaMock.mockImplementation(async (kind: string) =>
      kind === "photos"
        ? Array.from({ length: 8 }, (_, index) => ({
            name: `creation-${index + 1}.jpg`,
            path: `photos/creation-${index + 1}.jpg`,
            url: `https://storage.example/photos/creation-${index + 1}.jpg`,
            createdAt: null,
          }))
        : [],
    );
    render(<CreationGalleries />);

    expect(await screen.findAllByRole("button", { name: /Ouvrir la photo/ })).toHaveLength(6);
    expect(screen.queryByText("creation-1.jpg")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Voir les 8 créations" }));
    expect(screen.getAllByRole("button", { name: /Ouvrir la photo/ })).toHaveLength(8);
  });
});
