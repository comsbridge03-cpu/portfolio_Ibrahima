// Contenu initial du portfolio. Ã‰tape 2 : ces donnÃ©es passeront dans la base Lovable Cloud.
export type IconName =
  | "pen-tool" | "image" | "figma" | "film" | "clapperboard" | "scissors"
  | "video" | "layout-dashboard" | "megaphone" | "palette" | "calendar-clock"
  | "bar-chart-3" | "target" | "kanban" | "message-square" | "list-checks"
  | "check-square" | "file-text" | "cloud" | "notebook-pen";

export interface Skill { nom: string; icone: IconName; niveau?: "DÃ©butant" | "IntermÃ©diaire" | "AvancÃ©" }
export interface SkillCategory { categorie: string; competences: Skill[] }
export interface Project {
  slug: string; titre: string; contexte: string; resume: string; description: string;
  outils: string[]; imageUrl?: string; imageAlt?: string; imageFit?: "contain";
  imageWidth?: number; imageHeight?: number; demoUrl?: string; codeUrl?: string;
  imageDetailLayout?: "poster";
}
export interface Experience {
  type: "Formation" | "ExpÃ©rience"; intitule: string; organisation: string; lieu: string;
  periode: string; description?: string;
}
export interface SocialLink { nom: string; url: string }

export const profil = {
  nom: "Ibrahima Ndiaye",
  initiales: "IN",
  titre: "RÃ©fÃ©rent Digital",
  localisation: "Dakar, SÃ©nÃ©gal",
  accroche:
    "Communication digitale, design graphique et production audiovisuelle : je crÃ©e des contenus qui valorisent les talents et les projets.",
  email: "ibrahimandiayedigital@gmail.com",
  whatsapp: "+221 76 322 34 36",
  photoUrl: "/ibrahima-ndiaye-portrait.jpg" as string | undefined,
  photoAlt: "Portrait d'Ibrahima Ndiaye",
  cvUrl: undefined as string | undefined,
  aPropos: [
    "Mon parcours est marquÃ© par la curiositÃ©, la crÃ©ativitÃ© et une volontÃ© constante d'apprendre et d'Ã©voluer.",
    "AprÃ¨s l'obtention de mon **baccalaurÃ©at littÃ©raire (L)** au lycÃ©e Ababacar Sy de Tivaouane, j'ai poursuivi mes Ã©tudes Ã  ThiÃ¨s, oÃ¹ j'ai prÃ©parÃ© un **BTS** en Management des Produits et Services Culturels. Cette formation m'a permis de dÃ©velopper mon intÃ©rÃªt pour la culture, la valorisation des talents, la gestion de projets et la promotion des initiatives culturelles.",
    "AnimÃ© par l'envie d'Ã©largir mes compÃ©tences et de dÃ©couvrir de nouvelles perspectives professionnelles, j'ai ensuite rejoint **Sonatel Academy**, l'Ã‰cole du Code Ã  Dakar, oÃ¹ je suis actuellement en formation de **RÃ©fÃ©rent Digital**. J'y dÃ©veloppe des compÃ©tences polyvalentes en communication digitale, crÃ©ation de contenu, design graphique, production audiovisuelle et gestion de projets numÃ©riques.",
    "PassionnÃ© par les nouvelles technologies et les opportunitÃ©s qu'offre le numÃ©rique, je m'intÃ©resse particuliÃ¨rement Ã  la maniÃ¨re dont le digital peut contribuer Ã  valoriser les talents, renforcer la visibilitÃ© des initiatives et donner vie Ã  des projets innovants.",
    "Curieux, crÃ©atif et motivÃ© par l'apprentissage continu, je m'investis dans chaque projet avec rigueur, esprit d'Ã©quipe et sens de l'organisation. J'aime associer crÃ©ativitÃ©, rÃ©flexion et maÃ®trise des outils numÃ©riques pour concevoir des contenus pertinents et des solutions adaptÃ©es aux besoins.",
    "Mon ambition est de mettre mes compÃ©tences au service de projets innovants, de contribuer Ã  la transformation numÃ©rique et de continuer Ã  construire un parcours professionnel riche en expÃ©riences et en opportunitÃ©s.",
  ],
  parcours:
    "AprÃ¨s un baccalaurÃ©at L' au lycÃ©e Ababacar Sy de Tivaouane, j'ai suivi un BTS en Management des produits et services culturels Ã  ThiÃ¨s. J'ai ensuite rejoint Sonatel Academy pour me spÃ©cialiser dans le digital.",
  interets: [
    "NumÃ©rique et nouvelles technologies",
    "Design graphique",
    "Production audiovisuelle",
    "Valorisation du patrimoine culturel",
  ],
};

export const seo = {
  titre: "Ibrahima Ndiaye â€“ RÃ©fÃ©rent Digital | Portfolio",
  description:
    "Portfolio d'Ibrahima Ndiaye, RÃ©fÃ©rent Digital Ã  Dakar : design graphique, community management et production audiovisuelle.",
};

export const liensSociaux: SocialLink[] = [];

export const competences: SkillCategory[] = [
  { categorie: "Design graphique", competences: [
    { nom: "Adobe Illustrator", icone: "pen-tool" },
    { nom: "Adobe Photoshop", icone: "image" },
    { nom: "Figma", icone: "figma" },
  ] },
  { categorie: "Montage vidÃ©o", competences: [
    { nom: "Adobe Premiere Pro", icone: "film" },
    { nom: "DaVinci Resolve", icone: "clapperboard" },
    { nom: "Wondershare Filmora", icone: "scissors" },
    { nom: "CapCut", icone: "video" },
  ] },
  { categorie: "Community management", competences: [
    { nom: "Meta Business Suite", icone: "layout-dashboard" },
    { nom: "Agorapulse", icone: "megaphone" },
    { nom: "Canva", icone: "palette" },
    { nom: "ContentStudio", icone: "calendar-clock" },
  ] },
  { categorie: "Marketing digital", competences: [
    { nom: "Google Analytics", icone: "bar-chart-3" },
    { nom: "Meta Ads Manager", icone: "target" },
  ] },
  { categorie: "Gestion de projet digital", competences: [
    { nom: "Trello", icone: "kanban" },
    { nom: "Slack", icone: "message-square" },
    { nom: "Jira", icone: "list-checks" },
    { nom: "ClickUp", icone: "check-square" },
  ] },
  { categorie: "Bureautique et outils collaboratifs", competences: [
    { nom: "Suite Microsoft Office", icone: "file-text" },
    { nom: "Google Workspace", icone: "cloud" },
    { nom: "Notion", icone: "notebook-pen" },
  ] },
];

export const projets: Project[] = [
  {
    slug: "identite-marque-toktok",
    titre: "IdentitÃ© de marque TOKTOK",
    contexte: "Ã‰cole du code Sonatel Academy Â· Juin 2026",
    resume:
      "CrÃ©ation d'une identitÃ© visuelle complÃ¨te : logo, moodboard et charte graphique, dÃ©clinÃ©e en supports pour les rÃ©seaux sociaux.",
    description: `CrÃ©ation d'une identitÃ© visuelle complÃ¨te pour la marque TOKTOK.
- Conception du logo
- RÃ©alisation du moodboard
- RÃ©daction de la charte graphique
- Conception de supports de communication pour les rÃ©seaux sociaux`,
    outils: ["Adobe Illustrator", "Adobe Photoshop", "Figma"],
    imageUrl: "/projects/toktok-logo.webp",
    imageAlt: "Logo de la marque TOKTOK",
    imageFit: "contain",
    imageWidth: 225,
    imageHeight: 300,
  },
  {
    slug: "identite-visuelle-joj-dakar-2026",
    titre: "IdentitÃ© visuelle â€“ JOJ Dakar 2026",
    contexte: "Ã‰cole du code Sonatel Academy Â· Juillet 2026",
    resume:
      "Conception d'une identitÃ© visuelle et d'une charte graphique, appliquÃ©es Ã  des affiches, flyers et visuels pour les rÃ©seaux sociaux.",
    description: `Conception d'une identitÃ© visuelle autour des Jeux Olympiques de la Jeunesse Dakar 2026.
- Choix des couleurs, des typographies et des Ã©lÃ©ments graphiques
- Ã‰laboration d'une charte graphique
- Application sur des affiches, des flyers et des visuels pour les rÃ©seaux sociaux`,
    outils: ["IdentitÃ© visuelle", "Charte graphique", "Affiches et flyers"],
    imageUrl: "/projects/joj-dakar-2026.webp",
    imageAlt: "Logo du projet JOJ Dakar 2026",
    imageFit: "contain",
    imageWidth: 320,
    imageHeight: 543,
  },
  {
    slug: "projet-audiovisuel",
    titre: "Projet audiovisuel",
    contexte: "Ã‰cole du code Sonatel Academy Â· Depuis septembre 2026",
    resume:
      "Cadreur et monteur vidÃ©o : prises de vue, choix des plans, montage des sÃ©quences, effets et synchronisation audio-vidÃ©o.",
    description: `Participation Ã  un projet audiovisuel en tant que cadreur et monteur vidÃ©o.
- RÃ©alisation des prises de vue et choix des plans
- Montage des sÃ©quences et ajout d'effets
- Synchronisation audio-vidÃ©o
- Contribution Ã  la postproduction et Ã  la finalisation du projet`,
    outils: ["Cadrage", "Montage vidÃ©o", "Postproduction"],
    imageUrl: "/projects/audiovisuel-affiche.webp",
    imageAlt: "Affiche du projet audiovisuel",
    imageFit: "contain",
    imageWidth: 768,
    imageHeight: 960,
    imageDetailLayout: "poster",
  },
];

export const experiences: Experience[] = [
  {
    type: "Formation",
    intitule: "Certificat professionnel de spÃ©cialisation en RÃ©fÃ©rent Digital",
    organisation: "Ã‰cole du code Sonatel Academy", lieu: "Dakar",
    periode: "FÃ©vr. 2026 â€“ dÃ©c. 2026",
    description: "Communication digitale, crÃ©ation de contenu, design graphique et production audiovisuelle.",
  },
  {
    type: "ExpÃ©rience",
    intitule: "Community Manager â€“ Designer graphique et monteur vidÃ©o",
    organisation: "ASC DAMELS de Tivaouane (National 1)", lieu: "Tivaouane",
    periode: "Oct. 2025 â€“ juin 2026",
    description: `Membre de la cellule de communication du club, chargÃ© de la crÃ©ation de contenus visuels et audiovisuels pour renforcer sa visibilitÃ©.
- Gestion et animation des rÃ©seaux sociaux du club
- Conception d'affiches, de visuels et de supports de communication
- Montage vidÃ©o pour valoriser les matchs, les joueurs et les actualitÃ©s
- Participation Ã  la stratÃ©gie de communication du club`,
  },
  {
    type: "Formation",
    intitule: "BTS Management des produits et services culturels",
    organisation: "Institut SupÃ©rieur d'Enseignement Professionnel de ThiÃ¨s", lieu: "ThiÃ¨s",
    periode: "FÃ©vr. 2024 â€“ oct. 2025",
  },
  {
    type: "ExpÃ©rience",
    intitule: "Stagiaire",
    organisation: "MusÃ©e d'Art africain ThÃ©odore Monod", lieu: "Dakar",
    periode: "DÃ©c. 2024 â€“ fÃ©vr. 2025",
    description: `- Documentation, inventaire et numÃ©risation des photographies d'objets culturels
- Prises de vue et mise en valeur visuelle des collections
- Initiation aux techniques de conservation et de gestion des collections
- Recherches documentaires et rÃ©daction de fiches descriptives`,
  },
  {
    type: "Formation",
    intitule: "BaccalaurÃ©at L'",
    organisation: "LycÃ©e Ababacar Sy", lieu: "Tivaouane",
    periode: "Oct. 2022 â€“ juil. 2023",
  },
];

export const sections = [
  { id: "a-propos", label: "Ã€ propos" },
  { id: "competences", label: "CompÃ©tences" },
  { id: "projets", label: "Projets" },
  { id: "parcours", label: "Parcours" },
  { id: "certifications", label: "Certifications" },
  { id: "contact", label: "Contact" },
] as const;

export function whatsappHref(num: string) {
  return `https://wa.me/${num.replace(/\D/g, "")}`;
}

