import {
  createProjectMediaPath,
  getPortfolioMediaMimeType,
  MAX_PHOTO_SIZE,
  MAX_VIDEO_SIZE,
  PORTFOLIO_MEDIA_BUCKET,
  type PortfolioMediaKind,
  validatePortfolioMediaFile,
} from "@/lib/portfolio-media";
import { removeAdminFiles, uploadAdminFile } from "@/lib/admin-storage";
import type { Project, ProjectMedia } from "@/lib/portfolio-schema";

export function getProjectMediaKind(file: File): PortfolioMediaKind {
  return /\.(mp4|webm|mov)$/i.test(file.name) ? "videos" : "photos";
}

export async function uploadProjectMediaFile(
  project: Project,
  file: File,
  onSaveProject: (project: Project) => Promise<boolean>,
  onProgress: (progress: number) => void,
): Promise<Project> {
  const kind = getProjectMediaKind(file);
  validatePortfolioMediaFile(file, kind);
  const projectId = project.id ?? project.slug;
  const path = createProjectMediaPath(projectId, file);
  const mimeType = getPortfolioMediaMimeType(file);

  await uploadAdminFile(
    PORTFOLIO_MEDIA_BUCKET,
    path,
    file,
    onProgress,
    kind === "photos" ? MAX_PHOTO_SIZE : MAX_VIDEO_SIZE,
    mimeType,
  );

  const media: ProjectMedia = {
    id: crypto.randomUUID(),
    path,
    name: file.name,
    kind: kind === "photos" ? "photo" : "video",
    mimeType,
    size: file.size,
    createdAt: new Date().toISOString(),
  };
  const updatedProject: Project = {
    ...project,
    id: projectId,
    gallery: [...(project.gallery ?? []), media],
  };

  if (!(await onSaveProject(updatedProject))) {
    try {
      await removeAdminFiles(PORTFOLIO_MEDIA_BUCKET, [path]);
    } catch (cleanupError) {
      console.error("Failed to clean up an unregistered project media upload.", cleanupError);
      throw new Error(
        "Le projet n’a pas été enregistré et le fichier temporaire n’a pas pu être supprimé.",
      );
    }
    throw new Error("Le média a été envoyé, mais son association au projet a échoué.");
  }

  return updatedProject;
}
