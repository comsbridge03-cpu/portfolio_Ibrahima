import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PortfolioContentDashboard } from "@/components/admin/portfolio-content-dashboard";
import { initialPortfolioContent } from "@/content/portfolio";

const { maybeSingleMock, upsertMock } = vi.hoisted(() => ({
  maybeSingleMock: vi.fn(),
  upsertMock: vi.fn(),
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

describe("Portfolio content dashboard", () => {
  beforeEach(() => {
    maybeSingleMock.mockResolvedValue({
      data: { content: structuredClone(initialPortfolioContent) },
      error: null,
    });
    upsertMock.mockResolvedValue({ error: null });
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
