// Données initiales d’import. Le site public lit le contenu courant depuis Supabase.
import type { Project } from "@/lib/portfolio-schema";
import { Camera, Palette, Share2 } from "lucide-react";

export type IconName =
  | "pen-tool"
  | "image"
  | "figma"
  | "film"
  | "clapperboard"
  | "scissors"
  | "video"
  | "layout-dashboard"
  | "megaphone"
  | "palette"
  | "calendar-clock"
  | "bar-chart-3"
  | "target"
  | "kanban"
  | "message-square"
  | "list-checks"
  | "check-square"
  | "file-text"
  | "cloud"
  | "notebook-pen"
  | "capcut"
  | "filmora"
  | "davinci-resolve"
  | "premiere-pro";

export interface Skill {
  nom: string;
  icone: IconName;
  niveau?: "Débutant" | "Intermédiaire" | "Avancé";
}
export interface SkillCategory {
  categorie: string;
  competences: Skill[];
}
export type { Project };
export interface Experience {
  type: "Formation" | "Expérience";
  intitule: string;
  organisation: string;
  lieu: string;
  periode: string;
  description?: string;
}
export interface SocialLink {
  nom: string;
  url: string;
}

export const profil = {
  nom: "Ibrahima Ndiaye",
  initiales: "IN",
  titre: "Référent digital",
  localisation: "Dakar, Sénégal",
  accroche:
    "Communication digitale, design graphique et production audiovisuelle : je crée des contenus qui valorisent les talents et les projets.",
  email: "ibrahimandiayedigital@gmail.com",
  whatsapp: "+221 76 322 34 36",
  photoUrl: "/ibrahima-ndiaye-portrait.jpg" as string | undefined,
  photoAlt: "Portrait d'Ibrahima Ndiaye",
  cvUrl: undefined as string | undefined,
  aPropos: [
    "Mon parcours est guidé par la curiosité, la créativité et l'envie d'apprendre.",
    "Après mon **baccalauréat littéraire** au lycée Ababacar Sy de Tivaouane, j'ai poursuivi mes études à Thiès. J'y ai préparé un **BTS en management des produits et services culturels**. Cette formation a renforcé mon intérêt pour la culture, la valorisation des talents, la gestion de projets et la promotion des initiatives culturelles.",
    "Pour élargir mes compétences, j'ai rejoint **Sonatel Academy**, l'École du Code à Dakar, où je suis une formation de **référent digital**. J'y développe des compétences en communication digitale, création de contenu, design graphique, production audiovisuelle et gestion de projets numériques.",
    "Passionné par les nouvelles technologies et les possibilités offertes par le numérique, je m'intéresse à sa capacité à valoriser les talents, à renforcer la visibilité des initiatives et à faire émerger des projets innovants.",
    "Curieux et créatif, je continue d'apprendre. Je m'investis dans chaque projet avec rigueur, esprit d'équipe et sens de l'organisation. J'associe créativité, réflexion et outils numériques pour concevoir des contenus pertinents et des solutions adaptées aux besoins.",
    "Je souhaite mettre mes compétences au service de projets innovants, contribuer à la transformation numérique et enrichir mon parcours de nouvelles expériences.",
  ],
  parcours:
    "Après un baccalauréat littéraire au lycée Ababacar Sy de Tivaouane, j'ai suivi un BTS en management des produits et services culturels à Thiès. J'ai ensuite rejoint Sonatel Academy pour me spécialiser dans le numérique.",
  interets: [
    "Numérique et nouvelles technologies",
    "Design graphique",
    "Production audiovisuelle",
    "Valorisation du patrimoine culturel",
  ],
};

export const seo = {
  titre: "Ibrahima Ndiaye – Référent digital | Portfolio",
  description:
    "Portfolio d'Ibrahima Ndiaye, référent digital à Dakar : design graphique, gestion des réseaux sociaux et production audiovisuelle.",
};

export const liensSociaux: SocialLink[] = [];

export const competences: SkillCategory[] = [
  {
    categorie: "Design graphique",
    competences: [
      { nom: "Adobe Illustrator", icone: "pen-tool" },
      { nom: "Adobe Photoshop", icone: "image" },
      { nom: "Figma", icone: "figma" },
    ],
  },
  {
    categorie: "Montage vidéo",
    competences: [
      { nom: "CapCut", icone: "capcut" },
      { nom: "Filmora", icone: "filmora" },
      { nom: "DaVinci Resolve", icone: "davinci-resolve" },
      { nom: "Adobe Premiere Pro", icone: "premiere-pro" },
    ],
  },
  {
    categorie: "Gestion des réseaux sociaux",
    competences: [
      { nom: "Meta Business Suite", icone: "layout-dashboard" },
      { nom: "Agorapulse", icone: "megaphone" },
      { nom: "Canva", icone: "palette" },
      { nom: "ContentStudio", icone: "calendar-clock" },
    ],
  },
  {
    categorie: "Marketing digital",
    competences: [
      { nom: "Google Analytics", icone: "bar-chart-3" },
      { nom: "Meta Ads Manager", icone: "target" },
    ],
  },
  {
    categorie: "Gestion de projet digital",
    competences: [
      { nom: "Trello", icone: "kanban" },
      { nom: "Slack", icone: "message-square" },
      { nom: "Jira", icone: "list-checks" },
      { nom: "ClickUp", icone: "check-square" },
    ],
  },
  {
    categorie: "Bureautique et outils collaboratifs",
    competences: [
      { nom: "Suite Microsoft Office", icone: "file-text" },
      { nom: "Google Workspace", icone: "cloud" },
      { nom: "Notion", icone: "notebook-pen" },
    ],
  },
];

export const projets: Project[] = [
  {
    slug: "identite-marque-toktok",
    titre: "Identité de marque TOKTOK",
    contexte: "École du Code Sonatel Academy · juin 2026",
    resume:
      "Création d'une identité visuelle complète, avec un logo, une planche d'inspiration et une charte graphique, puis déclinaison sur des supports pour les réseaux sociaux.",
    description: `Création d'une identité visuelle complète pour la marque TOKTOK.
- Conception du logo
- Réalisation de la planche d'inspiration
- Rédaction de la charte graphique
- Conception de supports de communication pour les réseaux sociaux`,
    outils: ["Adobe Illustrator", "Adobe Photoshop", "Figma"],
    imageUrl: "/projects/toktok-logo.webp",
    imageAlt: "Logo de la marque TOKTOK",
    imageFit: "contain",
    imageWidth: 225,
    imageHeight: 300,
  },
  {
    slug: "identite-visuelle-joj-dakar-2026",
    titre: "Identité visuelle – JOJ Dakar 2026",
    contexte: "École du Code Sonatel Academy · juillet 2026",
    resume:
      "Conception d'une identité visuelle et d'une charte graphique, appliquées à des affiches, des tracts et des visuels pour les réseaux sociaux.",
    description: `Conception d'une identité visuelle autour des Jeux Olympiques de la Jeunesse Dakar 2026.
- Choix des couleurs, des typographies et des éléments graphiques
- Élaboration d'une charte graphique
- Application sur des affiches, des tracts et des visuels pour les réseaux sociaux`,
    outils: ["Identité visuelle", "Charte graphique", "Affiches et tracts"],
    imageUrl: "/projects/joj-dakar-2026.webp",
    imageAlt: "Logo du projet JOJ Dakar 2026",
    imageFit: "contain",
    imageWidth: 320,
    imageHeight: 543,
  },
  {
    slug: "projet-audiovisuel",
    titre: "Projet audiovisuel",
    contexte: "École du code Sonatel Academy · Depuis septembre 2026",
    resume:
      "Cadreur et monteur vidéo : prises de vue, choix des plans, montage des séquences, effets et synchronisation audio-vidéo.",
    description: `Participation à un projet audiovisuel en tant que cadreur et monteur vidéo.
- Réalisation des prises de vue et choix des plans
- Montage des séquences et ajout d'effets
- Synchronisation audio-vidéo
- Contribution à la postproduction et à la finalisation du projet`,
    outils: ["Cadrage", "Montage vidéo", "Postproduction"],
    imageUrl: "/projects/audiovisuel-affiche.webp",
    imageAlt: "Affiche du projet audiovisuel",
    imageFit: "contain",
    imageWidth: 768,
    imageHeight: 960,
    imageDetailLayout: "poster",
  },
  {
    slug: "coms-bridge",
    titre: "COM’S BRIDGE",
    contexte: "Communication digitale et marketing",
    resume:
      "Projet entrepreneurial d'agence de communication spécialisée dans la communication digitale, la création graphique, la production audiovisuelle et la stratégie marketing.",
    description: `Rôle : Chargé de communication digitale

Projet entrepreneurial d'agence de communication spécialisée dans la communication digitale, la création graphique, la production audiovisuelle et la stratégie marketing.

Missions :
- Création et configuration des comptes professionnels sur les réseaux sociaux
- Configuration et optimisation des profils numériques
- Création et conception de contenus digitaux
- Élaboration de publications adaptées aux différentes plateformes`,
    outils: [],
    competences: [
      "Community Management",
      "Création de contenu",
      "Communication digitale",
      "Gestion des réseaux sociaux",
    ],
    imageUrl: "/projects/coms-bridge-logo.jpg",
    imageAlt: "Logo officiel de COM’S BRIDGE",
    imageFit: "contain",
    imageWidth: 959,
    imageHeight: 959,
  },
];

export const experiences: Experience[] = [
  {
    type: "Formation",
    intitule: "Certificat professionnel de spécialisation en référent digital",
    organisation: "École du Code Sonatel Academy",
    lieu: "Dakar",
    periode: "Févr. 2026 – déc. 2026",
    description:
      "Communication digitale, création de contenu, design graphique et production audiovisuelle.",
  },
  {
    type: "Expérience",
    intitule: "Gestionnaire des réseaux sociaux, designer graphique et monteur vidéo",
    organisation: "ASC DAMELS de Tivaouane (National 1)",
    lieu: "Tivaouane",
    periode: "Oct. 2025 – juin 2026",
    description: `Membre de la cellule de communication du club, chargé de la création de contenus visuels et audiovisuels pour renforcer sa visibilité.
- Gestion et animation des réseaux sociaux du club
- Conception d'affiches, de visuels et de supports de communication
- Montage vidéo pour valoriser les matchs, les joueurs et les actualités
- Participation à la stratégie de communication du club`,
  },
  {
    type: "Formation",
    intitule: "BTS en management des produits et services culturels",
    organisation: "Institut Supérieur d'Enseignement Professionnel de Thiès",
    lieu: "Thiès",
    periode: "Févr. 2024 – oct. 2025",
  },
  {
    type: "Expérience",
    intitule: "Stagiaire",
    organisation: "Musée d'Art africain Théodore Monod",
    lieu: "Dakar",
    periode: "Déc. 2024 – févr. 2025",
    description: `- Documentation, inventaire et numérisation des photographies d'objets culturels
- Prises de vue et mise en valeur visuelle des collections
- Initiation aux techniques de conservation et de gestion des collections
- Recherches documentaires et rédaction de fiches descriptives`,
  },
  {
    type: "Formation",
    intitule: "Baccalauréat littéraire",
    organisation: "Lycée Ababacar Sy",
    lieu: "Tivaouane",
    periode: "Oct. 2022 – juil. 2023",
  },
];

export const sections = [
  { id: "accueil", label: "Accueil" },
  { id: "a-propos", label: "À propos" },
  { id: "competences", label: "Compétences" },
  { id: "projets", label: "Réalisations" },
  { id: "services", label: "Services" },
  { id: "contact", label: "Contact" },
] as const;

export const services = [
  {
    title: "Design graphique",
    description:
      "Identités visuelles, affiches et visuels de communication pensés pour marquer les esprits.",
    icon: Palette,
  },
  {
    title: "Communication digitale",
    description:
      "Création de contenus et animation des réseaux sociaux pour renforcer votre présence en ligne.",
    icon: Share2,
  },
  {
    title: "Production audiovisuelle",
    description:
      "Prises de vue et montage vidéo pour raconter vos projets avec des images soignées.",
    icon: Camera,
  },
] as const;

export const initialPortfolioContent = {
  profil,
  seo,
  liensSociaux,
  competences,
  projets,
  experiences,
  sections,
};
