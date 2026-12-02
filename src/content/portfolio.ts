// Contenu initial du portfolio. Étape 2 : ces données passeront dans la base Lovable Cloud.
export type IconName =
  | "pen-tool" | "image" | "figma" | "film" | "clapperboard" | "scissors"
  | "video" | "layout-dashboard" | "megaphone" | "palette" | "calendar-clock"
  | "bar-chart-3" | "target" | "kanban" | "message-square" | "list-checks"
  | "check-square" | "file-text" | "cloud" | "notebook-pen";

export interface Skill { nom: string; icone: IconName; niveau?: "Débutant" | "Intermédiaire" | "Avancé" }
export interface SkillCategory { categorie: string; competences: Skill[] }
export interface Project {
  slug: string; titre: string; contexte: string; resume: string; description: string;
  outils: string[]; imageUrl?: string; imageAlt?: string; imageFit?: "contain";
  imageWidth?: number; imageHeight?: number; demoUrl?: string; codeUrl?: string;
  imageDetailLayout?: "poster";
}
export interface Experience {
  type: "Formation" | "Expérience"; intitule: string; organisation: string; lieu: string;
  periode: string; description?: string;
}
export interface SocialLink { nom: string; url: string }

export const profil = {
  nom: "Ibrahima Ndiaye",
  initiales: "IN",
  titre: "Référent Digital",
  localisation: "Dakar, Sénégal",
  accroche:
    "Communication digitale, design graphique et production audiovisuelle : je crée des contenus qui valorisent les talents et les projets.",
  email: "ibrahimandiayedigital@gmail.com",
  whatsapp: "+221 76 322 34 36",
  photoUrl: "/ibrahima-ndiaye-portrait.jpg" as string | undefined,
  photoAlt: "Portrait d'Ibrahima Ndiaye",
  cvUrl: undefined as string | undefined,
  aPropos: [
    "Mon parcours est marqué par la curiosité, la créativité et une volonté constante d'apprendre et d'évoluer.",
    "Après l'obtention de mon **baccalauréat littéraire (L)** au lycée Ababacar Sy de Tivaouane, j'ai poursuivi mes études à Thiès, où j'ai préparé un **BTS** en Management des Produits et Services Culturels. Cette formation m'a permis de développer mon intérêt pour la culture, la valorisation des talents, la gestion de projets et la promotion des initiatives culturelles.",
    "Animé par l'envie d'élargir mes compétences et de découvrir de nouvelles perspectives professionnelles, j'ai ensuite rejoint **Sonatel Academy**, l'École du Code à Dakar, où je suis actuellement en formation de **Référent Digital**. J'y développe des compétences polyvalentes en communication digitale, création de contenu, design graphique, production audiovisuelle et gestion de projets numériques.",
    "Passionné par les nouvelles technologies et les opportunités qu'offre le numérique, je m'intéresse particulièrement à la manière dont le digital peut contribuer à valoriser les talents, renforcer la visibilité des initiatives et donner vie à des projets innovants.",
    "Curieux, créatif et motivé par l'apprentissage continu, je m'investis dans chaque projet avec rigueur, esprit d'équipe et sens de l'organisation. J'aime associer créativité, réflexion et maîtrise des outils numériques pour concevoir des contenus pertinents et des solutions adaptées aux besoins.",
    "Mon ambition est de mettre mes compétences au service de projets innovants, de contribuer à la transformation numérique et de continuer à construire un parcours professionnel riche en expériences et en opportunités.",
  ],
  parcours:
    "Après un baccalauréat L' au lycée Ababacar Sy de Tivaouane, j'ai suivi un BTS en Management des produits et services culturels à Thiès. J'ai ensuite rejoint Sonatel Academy pour me spécialiser dans le digital.",
  interets: [
    "Numérique et nouvelles technologies",
    "Design graphique",
    "Production audiovisuelle",
    "Valorisation du patrimoine culturel",
  ],
};

export const seo = {
  titre: "Ibrahima Ndiaye – Référent Digital | Portfolio",
  description:
    "Portfolio d'Ibrahima Ndiaye, Référent Digital à Dakar : design graphique, community management et production audiovisuelle.",
};

export const liensSociaux: SocialLink[] = [];

export const competences: SkillCategory[] = [
  { categorie: "Design graphique", competences: [
    { nom: "Adobe Illustrator", icone: "pen-tool" },
    { nom: "Adobe Photoshop", icone: "image" },
    { nom: "Figma", icone: "figma" },
  ] },
  { categorie: "Montage vidéo", competences: [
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
    titre: "Identité de marque TOKTOK",
    contexte: "École du code Sonatel Academy · Juin 2026",
    resume:
      "Création d'une identité visuelle complète : logo, moodboard et charte graphique, déclinée en supports pour les réseaux sociaux.",
    description: `Création d'une identité visuelle complète pour la marque TOKTOK.
- Conception du logo
- Réalisation du moodboard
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
    contexte: "École du code Sonatel Academy · Juillet 2026",
    resume:
      "Conception d'une identité visuelle et d'une charte graphique, appliquées à des affiches, flyers et visuels pour les réseaux sociaux.",
    description: `Conception d'une identité visuelle autour des Jeux Olympiques de la Jeunesse Dakar 2026.
- Choix des couleurs, des typographies et des éléments graphiques
- Élaboration d'une charte graphique
- Application sur des affiches, des flyers et des visuels pour les réseaux sociaux`,
    outils: ["Identité visuelle", "Charte graphique", "Affiches et flyers"],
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
];

export const experiences: Experience[] = [
  {
    type: "Formation",
    intitule: "Certificat professionnel de spécialisation en Référent Digital",
    organisation: "École du code Sonatel Academy", lieu: "Dakar",
    periode: "Févr. 2026 – déc. 2026",
    description: "Communication digitale, création de contenu, design graphique et production audiovisuelle.",
  },
  {
    type: "Expérience",
    intitule: "Community Manager – Designer graphique et monteur vidéo",
    organisation: "ASC DAMELS de Tivaouane (National 1)", lieu: "Tivaouane",
    periode: "Oct. 2025 – juin 2026",
    description: `Membre de la cellule de communication du club, chargé de la création de contenus visuels et audiovisuels pour renforcer sa visibilité.
- Gestion et animation des réseaux sociaux du club
- Conception d'affiches, de visuels et de supports de communication
- Montage vidéo pour valoriser les matchs, les joueurs et les actualités
- Participation à la stratégie de communication du club`,
  },
  {
    type: "Formation",
    intitule: "BTS Management des produits et services culturels",
    organisation: "Institut Supérieur d'Enseignement Professionnel de Thiès", lieu: "Thiès",
    periode: "Févr. 2024 – oct. 2025",
  },
  {
    type: "Expérience",
    intitule: "Stagiaire",
    organisation: "Musée d'Art africain Théodore Monod", lieu: "Dakar",
    periode: "Déc. 2024 – févr. 2025",
    description: `- Documentation, inventaire et numérisation des photographies d'objets culturels
- Prises de vue et mise en valeur visuelle des collections
- Initiation aux techniques de conservation et de gestion des collections
- Recherches documentaires et rédaction de fiches descriptives`,
  },
  {
    type: "Formation",
    intitule: "Baccalauréat L'",
    organisation: "Lycée Ababacar Sy", lieu: "Tivaouane",
    periode: "Oct. 2022 – juil. 2023",
  },
];

export const sections = [
  { id: "a-propos", label: "À propos" },
  { id: "competences", label: "Compétences" },
  { id: "projets", label: "Projets" },
  { id: "parcours", label: "Parcours" },
  { id: "contact", label: "Contact" },
] as const;

export function whatsappHref(num: string) {
  return `https://wa.me/${num.replace(/\D/g, "")}`;
}
