-- Portfolio content shared by the public site and the authenticated admin.
-- Apply in the Supabase SQL editor. This script does not create an admin user.
-- To authorize an existing Auth user, verify the account first, then insert its
-- UUID into public.admin_users; never grant this role from browser-controlled data.

begin;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.admin_users enable row level security;
revoke all on table public.admin_users from public, anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create table if not exists public.portfolio_content (
  id text primary key check (id = 'main'),
  content jsonb not null,
  updated_at timestamptz not null default now(),
  constraint portfolio_content_shape check (
    jsonb_typeof(content) = 'object'
    and content ?& array[
      'profil',
      'seo',
      'liensSociaux',
      'competences',
      'projets',
      'experiences',
      'sections'
    ]
    and jsonb_typeof(content -> 'profil') = 'object'
    and jsonb_typeof(content -> 'seo') = 'object'
    and jsonb_typeof(content -> 'liensSociaux') = 'array'
    and jsonb_typeof(content -> 'competences') = 'array'
    and jsonb_typeof(content -> 'projets') = 'array'
    and jsonb_typeof(content -> 'experiences') = 'array'
    and jsonb_typeof(content -> 'sections') = 'array'
  )
);

create table if not exists public.profile_status (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(btrim(label)) between 1 and 100),
  status text not null check (
    status in ('employed', 'internship', 'available', 'freelance')
  ),
  message text check (message is null or char_length(message) <= 1000),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profile_status_updated_at_idx
  on public.profile_status (updated_at desc);

create unique index if not exists profile_status_single_published_idx
  on public.profile_status (is_published)
  where is_published = true;

do $$
begin
  if not exists (
    select 1
    from pg_publication
    where pubname = 'supabase_realtime'
  ) then
    raise exception 'Supabase Realtime publication supabase_realtime is missing.';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'portfolio_content'
  ) then
    execute 'alter publication supabase_realtime add table public.portfolio_content';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'profile_status'
  ) then
    execute 'alter publication supabase_realtime add table public.profile_status';
  end if;
end;
$$;

create or replace function public.set_portfolio_content_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_portfolio_content_updated_at() from public, anon, authenticated;

drop trigger if exists portfolio_content_updated_at on public.portfolio_content;
create trigger portfolio_content_updated_at
before update on public.portfolio_content
for each row execute function public.set_portfolio_content_updated_at();

create or replace function public.set_profile_status_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_profile_status_updated_at() from public, anon, authenticated;

drop trigger if exists profile_status_updated_at on public.profile_status;
create trigger profile_status_updated_at
before update on public.profile_status
for each row execute function public.set_profile_status_updated_at();

alter table public.portfolio_content enable row level security;
revoke all on table public.portfolio_content from public, anon, authenticated;
grant select on table public.portfolio_content to anon, authenticated;
grant insert, update on table public.portfolio_content to authenticated;

alter table public.profile_status enable row level security;
revoke all on table public.profile_status from public, anon, authenticated;
grant select on table public.profile_status to anon, authenticated;
grant insert, update, delete on table public.profile_status to authenticated;

drop policy if exists portfolio_content_public_read on public.portfolio_content;
create policy portfolio_content_public_read
on public.portfolio_content
for select
to anon, authenticated
using (true);

drop policy if exists portfolio_content_admin_insert on public.portfolio_content;
create policy portfolio_content_admin_insert
on public.portfolio_content
for insert
to authenticated
with check (public.is_admin());

drop policy if exists portfolio_content_admin_update on public.portfolio_content;
create policy portfolio_content_admin_update
on public.portfolio_content
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists profile_status_public_read on public.profile_status;
create policy profile_status_public_read
on public.profile_status
for select
to anon, authenticated
using (is_published = true);

drop policy if exists profile_status_admin_all on public.profile_status;
create policy profile_status_admin_all
on public.profile_status
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

insert into public.portfolio_content (id, content)
values (
  'main',
  $portfolio_seed${"profil":{"nom":"Ibrahima Ndiaye","initiales":"IN","titre":"Référent digital","localisation":"Dakar, Sénégal","accroche":"Communication digitale, design graphique et production audiovisuelle : je crée des contenus qui valorisent les talents et les projets.","email":"ibrahimandiayedigital@gmail.com","whatsapp":"+221 76 322 34 36","photoUrl":"/ibrahima-ndiaye-portrait.jpg","photoAlt":"Portrait d'Ibrahima Ndiaye","aPropos":["Mon parcours est guidé par la curiosité, la créativité et l'envie d'apprendre.","Après mon **baccalauréat littéraire** au lycée Ababacar Sy de Tivaouane, j'ai poursuivi mes études à Thiès. J'y ai préparé un **BTS en management des produits et services culturels**. Cette formation a renforcé mon intérêt pour la culture, la valorisation des talents, la gestion de projets et la promotion des initiatives culturelles.","Pour élargir mes compétences, j'ai rejoint **Sonatel Academy**, l'École du Code à Dakar, où je suis une formation de **référent digital**. J'y développe des compétences en communication digitale, création de contenu, design graphique, production audiovisuelle et gestion de projets numériques.","Passionné par les nouvelles technologies et les possibilités offertes par le numérique, je m'intéresse à sa capacité à valoriser les talents, à renforcer la visibilité des initiatives et à faire émerger des projets innovants.","Curieux et créatif, je continue d'apprendre. Je m'investis dans chaque projet avec rigueur, esprit d'équipe et sens de l'organisation. J'associe créativité, réflexion et outils numériques pour concevoir des contenus pertinents et des solutions adaptées aux besoins.","Je souhaite mettre mes compétences au service de projets innovants, contribuer à la transformation numérique et enrichir mon parcours de nouvelles expériences."],"parcours":"Après un baccalauréat littéraire au lycée Ababacar Sy de Tivaouane, j'ai suivi un BTS en management des produits et services culturels à Thiès. J'ai ensuite rejoint Sonatel Academy pour me spécialiser dans le numérique.","interets":["Numérique et nouvelles technologies","Design graphique","Production audiovisuelle","Valorisation du patrimoine culturel"]},"seo":{"titre":"Ibrahima Ndiaye – Référent digital | Portfolio","description":"Portfolio d'Ibrahima Ndiaye, référent digital à Dakar : design graphique, gestion des réseaux sociaux et production audiovisuelle."},"liensSociaux":[],"competences":[{"categorie":"Design graphique","competences":[{"nom":"Adobe Illustrator","icone":"pen-tool"},{"nom":"Adobe Photoshop","icone":"image"},{"nom":"Figma","icone":"figma"}]},{"categorie":"Montage vidéo","competences":[{"nom":"Adobe Premiere Pro","icone":"film"},{"nom":"DaVinci Resolve","icone":"clapperboard"},{"nom":"Wondershare Filmora","icone":"scissors"},{"nom":"CapCut","icone":"video"}]},{"categorie":"Gestion des réseaux sociaux","competences":[{"nom":"Meta Business Suite","icone":"layout-dashboard"},{"nom":"Agorapulse","icone":"megaphone"},{"nom":"Canva","icone":"palette"},{"nom":"ContentStudio","icone":"calendar-clock"}]},{"categorie":"Marketing digital","competences":[{"nom":"Google Analytics","icone":"bar-chart-3"},{"nom":"Meta Ads Manager","icone":"target"}]},{"categorie":"Gestion de projet digital","competences":[{"nom":"Trello","icone":"kanban"},{"nom":"Slack","icone":"message-square"},{"nom":"Jira","icone":"list-checks"},{"nom":"ClickUp","icone":"check-square"}]},{"categorie":"Bureautique et outils collaboratifs","competences":[{"nom":"Suite Microsoft Office","icone":"file-text"},{"nom":"Google Workspace","icone":"cloud"},{"nom":"Notion","icone":"notebook-pen"}]}],"projets":[{"slug":"identite-marque-toktok","titre":"Identité de marque TOKTOK","contexte":"École du Code Sonatel Academy · juin 2026","resume":"Création d'une identité visuelle complète, avec un logo, une planche d'inspiration et une charte graphique, puis déclinaison sur des supports pour les réseaux sociaux.","description":"Création d'une identité visuelle complète pour la marque TOKTOK.\n- Conception du logo\n- Réalisation de la planche d'inspiration\n- Rédaction de la charte graphique\n- Conception de supports de communication pour les réseaux sociaux","outils":["Adobe Illustrator","Adobe Photoshop","Figma"],"imageUrl":"/projects/toktok-logo.webp","imageAlt":"Logo de la marque TOKTOK","imageFit":"contain","imageWidth":225,"imageHeight":300},{"slug":"identite-visuelle-joj-dakar-2026","titre":"Identité visuelle – JOJ Dakar 2026","contexte":"École du Code Sonatel Academy · juillet 2026","resume":"Conception d'une identité visuelle et d'une charte graphique, appliquées à des affiches, des tracts et des visuels pour les réseaux sociaux.","description":"Conception d'une identité visuelle autour des Jeux Olympiques de la Jeunesse Dakar 2026.\n- Choix des couleurs, des typographies et des éléments graphiques\n- Élaboration d'une charte graphique\n- Application sur des affiches, des tracts et des visuels pour les réseaux sociaux","outils":["Identité visuelle","Charte graphique","Affiches et tracts"],"imageUrl":"/projects/joj-dakar-2026.webp","imageAlt":"Logo du projet JOJ Dakar 2026","imageFit":"contain","imageWidth":320,"imageHeight":543},{"slug":"projet-audiovisuel","titre":"Projet audiovisuel","contexte":"École du code Sonatel Academy · Depuis septembre 2026","resume":"Cadreur et monteur vidéo : prises de vue, choix des plans, montage des séquences, effets et synchronisation audio-vidéo.","description":"Participation à un projet audiovisuel en tant que cadreur et monteur vidéo.\n- Réalisation des prises de vue et choix des plans\n- Montage des séquences et ajout d'effets\n- Synchronisation audio-vidéo\n- Contribution à la postproduction et à la finalisation du projet","outils":["Cadrage","Montage vidéo","Postproduction"],"imageUrl":"/projects/audiovisuel-affiche.webp","imageAlt":"Affiche du projet audiovisuel","imageFit":"contain","imageWidth":768,"imageHeight":960,"imageDetailLayout":"poster"}],"experiences":[{"type":"Formation","intitule":"Certificat professionnel de spécialisation en référent digital","organisation":"École du Code Sonatel Academy","lieu":"Dakar","periode":"Févr. 2026 – déc. 2026","description":"Communication digitale, création de contenu, design graphique et production audiovisuelle."},{"type":"Expérience","intitule":"Gestionnaire des réseaux sociaux, designer graphique et monteur vidéo","organisation":"ASC DAMELS de Tivaouane (National 1)","lieu":"Tivaouane","periode":"Oct. 2025 – juin 2026","description":"Membre de la cellule de communication du club, chargé de la création de contenus visuels et audiovisuels pour renforcer sa visibilité.\n- Gestion et animation des réseaux sociaux du club\n- Conception d'affiches, de visuels et de supports de communication\n- Montage vidéo pour valoriser les matchs, les joueurs et les actualités\n- Participation à la stratégie de communication du club"},{"type":"Formation","intitule":"BTS en management des produits et services culturels","organisation":"Institut Supérieur d'Enseignement Professionnel de Thiès","lieu":"Thiès","periode":"Févr. 2024 – oct. 2025"},{"type":"Expérience","intitule":"Stagiaire","organisation":"Musée d'Art africain Théodore Monod","lieu":"Dakar","periode":"Déc. 2024 – févr. 2025","description":"- Documentation, inventaire et numérisation des photographies d'objets culturels\n- Prises de vue et mise en valeur visuelle des collections\n- Initiation aux techniques de conservation et de gestion des collections\n- Recherches documentaires et rédaction de fiches descriptives"},{"type":"Formation","intitule":"Baccalauréat littéraire","organisation":"Lycée Ababacar Sy","lieu":"Tivaouane","periode":"Oct. 2022 – juil. 2023"}],"sections":[{"id":"a-propos","label":"À propos"},{"id":"competences","label":"Compétences"},{"id":"projets","label":"Projets"},{"id":"parcours","label":"Parcours"},{"id":"contact","label":"Contact"}]}$portfolio_seed$::jsonb
)
on conflict (id) do nothing;

commit;

notify pgrst, 'reload schema';
