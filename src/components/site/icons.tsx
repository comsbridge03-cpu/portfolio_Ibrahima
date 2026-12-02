import {
  PenTool, Image, Figma, Film, Clapperboard, Scissors, LayoutDashboard, Megaphone, Palette,
  CalendarClock, BarChart3, Target, Kanban, MessageSquare, ListChecks, SquareCheck, FileText,
  Cloud, NotebookPen, Video, type LucideIcon,
} from "lucide-react";
import type { IconName } from "@/content/portfolio";

export const skillIcons: Record<IconName, LucideIcon> = {
  "pen-tool": PenTool, image: Image, figma: Figma, film: Film, clapperboard: Clapperboard,
  scissors: Scissors, video: Video, "layout-dashboard": LayoutDashboard, megaphone: Megaphone, palette: Palette,
  "calendar-clock": CalendarClock, "bar-chart-3": BarChart3, target: Target, kanban: Kanban,
  "message-square": MessageSquare, "list-checks": ListChecks, "check-square": SquareCheck,
  "file-text": FileText, cloud: Cloud, "notebook-pen": NotebookPen,
};
