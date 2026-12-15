import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";

import {
  PortfolioContentContext,
  PublishedProfileStatusContext,
} from "./portfolio-content-context";
import { portfolioContentSchema, type PortfolioContent } from "./portfolio-schema";
import {
  getPublicProfileStatusError,
  publishedProfileStatusSchema,
  type PublishedProfileStatus,
} from "./profile-status-schema";

export function PortfolioContentProvider({
  children,
  content,
  profileStatus,
  profileStatusError,
}: {
  children: ReactNode;
  content: PortfolioContent;
  profileStatus: PublishedProfileStatus | null;
  profileStatusError: string | null;
}) {
  const router = useRouter();
  const [liveContent, setLiveContent] = useState(content);
  const [realtimeError, setRealtimeError] = useState("");
  const [liveProfileStatus, setLiveProfileStatus] = useState(profileStatus);
  const [liveProfileStatusError, setLiveProfileStatusError] = useState(profileStatusError);

  useEffect(() => {
    setLiveContent(content);
  }, [content]);

  useEffect(() => {
    setLiveProfileStatus(profileStatus);
    setLiveProfileStatusError(profileStatusError);
  }, [profileStatus, profileStatusError]);

  useEffect(() => {
    let disposed = false;
    let removeSubscription: (() => void) | undefined;

    async function connectRealtime() {
      try {
        const { getBrowserSupabaseClient } = await import("./supabase-browser");
        if (disposed) return;

        const supabase = getBrowserSupabaseClient();
        let receivedChanges = 0;
        const reportRefreshFailure = () => {
          setRealtimeError(
            "Le contenu a changé, mais sa dernière version n’a pas pu être rechargée. Actualisez la page.",
          );
        };
        const refreshRouter = () => {
          void router.invalidate().catch((error: unknown) => {
            console.error("Public route refresh after portfolio update failed.", error);
            reportRefreshFailure();
          });
        };
        const applyContent = (value: unknown) => {
          const parsed = portfolioContentSchema.safeParse(value);
          if (!parsed.success) {
            console.error("Realtime portfolio content failed validation.", {
              issues: parsed.error.issues.map(({ path, message }) => ({
                path: path.join("."),
                message,
              })),
            });
            setRealtimeError("Une mise à jour reçue de Supabase a un format invalide.");
            return false;
          }

          setLiveContent(parsed.data);
          setRealtimeError("");
          return true;
        };
        const refreshCurrentContent = async () => {
          const revisionAtRequest = receivedChanges;
          try {
            const { data, error } = await supabase
              .from("portfolio_content")
              .select("content")
              .eq("id", "main")
              .maybeSingle();
            if (error) {
              console.error("Realtime portfolio refresh query failed.", { code: error.code });
              reportRefreshFailure();
              return;
            }
            if (revisionAtRequest !== receivedChanges) return;
            if (!data || !applyContent(data.content)) {
              if (!data) reportRefreshFailure();
              return;
            }
            refreshRouter();
          } catch (error) {
            console.error("Realtime portfolio refresh request failed.", error);
            reportRefreshFailure();
          }
        };
        const refreshPublishedProfileStatus = async () => {
          try {
            const { data, error } = await supabase
              .from("profile_status")
              .select("label,status,message")
              .eq("is_published", true)
              .maybeSingle();

            if (disposed) return;
            if (error) {
              console.error("Public profile status refresh failed.", { code: error.code });
              setLiveProfileStatus(null);
              setLiveProfileStatusError(getPublicProfileStatusError(error.code));
              return;
            }
            if (!data) {
              setLiveProfileStatus(null);
              setLiveProfileStatusError(null);
              return;
            }

            const parsed = publishedProfileStatusSchema.safeParse(data);
            if (!parsed.success) {
              console.error("Public profile status update failed validation.", {
                issues: parsed.error.issues.map(({ path, message }) => ({
                  path: path.join("."),
                  message,
                })),
              });
              setLiveProfileStatus(null);
              setLiveProfileStatusError("Le statut professionnel enregistré a un format invalide.");
              return;
            }

            setLiveProfileStatus(parsed.data);
            setLiveProfileStatusError(null);
          } catch (error) {
            if (disposed) return;
            console.error("Public profile status refresh request failed.", error);
            setLiveProfileStatusError(
              "Impossible d’actualiser le statut professionnel. Rechargez la page.",
            );
          }
        };

        const channel = supabase
          .channel("portfolio-content-live")
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "portfolio_content",
              filter: "id=eq.main",
            },
            (payload) => {
              if (payload.eventType === "DELETE") {
                receivedChanges += 1;
                setRealtimeError(
                  "Le contenu a été supprimé. Rechargez le site après sa restauration.",
                );
                return;
              }

              receivedChanges += 1;
              if (applyContent(payload.new["content"])) refreshRouter();
            },
          )
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "profile_status",
            },
            () => {
              void refreshPublishedProfileStatus();
            },
          )
          .subscribe((status, error) => {
            if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
              console.error("Portfolio Realtime subscription failed.", { status, error });
              setRealtimeError(
                "Les mises à jour en direct sont indisponibles. Rechargez la page pour obtenir la dernière version.",
              );
            } else if (status === "SUBSCRIBED") {
              setRealtimeError("");
              void refreshCurrentContent();
              void refreshPublishedProfileStatus();
            }
          });

        removeSubscription = () => {
          void supabase.removeChannel(channel);
        };
      } catch (error) {
        if (!disposed) {
          console.error("Portfolio Realtime client could not be initialized.", error);
          setRealtimeError(
            "Les mises à jour en direct n’ont pas pu démarrer. Rechargez la page pour obtenir la dernière version.",
          );
        }
      }
    }

    void connectRealtime();

    return () => {
      disposed = true;
      removeSubscription?.();
    };
  }, [router]);

  return (
    <>
      <PortfolioContentContext.Provider value={liveContent}>
        <PublishedProfileStatusContext.Provider
          value={{ status: liveProfileStatus, error: liveProfileStatusError }}
        >
          {children}
        </PublishedProfileStatusContext.Provider>
      </PortfolioContentContext.Provider>
      {(realtimeError || liveProfileStatusError) && (
        <div className="fixed bottom-4 right-4 z-[70] flex max-w-sm flex-col gap-2">
          {realtimeError && (
            <p
              className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 shadow-lg"
              role="alert"
            >
              {realtimeError}
            </p>
          )}
          {liveProfileStatusError && (
            <p
              className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 shadow-lg"
              role="alert"
            >
              {liveProfileStatusError}
            </p>
          )}
        </div>
      )}
    </>
  );
}
