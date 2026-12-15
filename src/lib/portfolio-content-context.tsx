import { createContext, useContext } from "react";

import type { PortfolioContent } from "./portfolio-schema";
import type { PublishedProfileStatus } from "./profile-status-schema";

export const PortfolioContentContext = createContext<PortfolioContent | null>(null);
export const PublishedProfileStatusContext = createContext<{
  status: PublishedProfileStatus | null;
  error: string | null;
} | null>(null);

export function usePortfolioContent() {
  const content = useContext(PortfolioContentContext);
  if (!content) {
    throw new Error("Le contenu public du portfolio n’est pas disponible.");
  }
  return content;
}

export function usePublishedProfileStatus() {
  const status = useContext(PublishedProfileStatusContext);
  if (!status) {
    throw new Error("Le statut professionnel public n’est pas disponible.");
  }
  return status;
}
