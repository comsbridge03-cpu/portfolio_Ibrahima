-- =====================================================================
-- Base de données du portfolio d’Ibrahima Ndiaye (Supabase / PostgreSQL)
-- À exécuter en une fois dans Supabase > SQL Editor.
-- Avant : désactive les inscriptions (Authentication > Providers > Email)
-- et crée UN seul utilisateur. Après : exécute l’étape finale (admin_users).
-- =====================================================================

-- ---------- 1. Administrateur et fonctions ----------
create table admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_users where user_id = auth.uid());
$$;

create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

-- ---------- 2. Tables ----------
create table profil (
  id int primary key default 1 check (id = 1),
  nom text not null check (char_length(nom) between 2 and 100),
  titre text not null check (char_length(titre) between 2 and 150),
  accroche text not null default '' check (char_length(accroche) <= 300),
  photo_url text,
  a_propos text not null default '',
  interets text[] not null default '{}',
  email text not null check (email ~* '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'),
  whatsapp text check (whatsapp ~ '^[0-9]{8,15}$'),
  cv_url text,
  updated_at timestamptz not null default now()
);

create table categories_competences (
  id uuid primary key default gen_random_uuid(),
  nom text not null unique check (char_length(nom) between 2 and 80),
  ordre int not null default 0
);

create table competences (
  id uuid primary key default gen_random_uuid(),
  categorie_id uuid not null references categories_competences(id) on delete cascade,
  nom text not null check (char_length(nom) between 2 and 80),
  niveau smallint not null check (niveau between 1 and 5),
  icone text,
  ordre int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table projets (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  titre text not null check (char_length(titre) between 2 and 150),
  description_courte text not null check (char_length(description_courte) <= 300),
  description_longue text not null default '',
  technologies text[] not null default '{}',
  lien_demo text check (lien_demo is null or lien_demo ~* '^https?://'),
  lien_code text check (lien_code is null or lien_code ~* '^https?://'),
  publie boolean not null default false,
  ordre int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table projet_images (
  id uuid primary key default gen_random_uuid(),
  projet_id uuid not null references projets(id) on delete cascade,
  url text not null,
  alt text not null check (char_length(alt) >= 3),
  est_principale boolean not null default false,
  ordre int not null default 0
);

create table experiences (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('experience','formation')),
  intitule text not null check (char_length(intitule) between 2 and 200),
  organisation text not null,
  lieu text,
  date_debut date not null,
  date_fin date,
  description text not null default '',
  ordre int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (date_fin is null or date_fin >= date_debut)
);

create table liens_sociaux (
  id uuid primary key default gen_random_uuid(),
  reseau text not null check (char_length(reseau) between 2 and 50),
  url text not null check (url ~* '^https?://'),
  ordre int not null default 0
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(nom) between 2 and 100),
  email text not null check (char_length(email) between 5 and 200),
  message text not null check (char_length(message) between 10 and 2000),
  lu boolean not null default false,
  created_at timestamptz not null default now()
);

create table apparence (
  id int primary key default 1 check (id = 1),
  couleur_accent text not null default 'sarcelle' check (couleur_accent in ('sarcelle','orange','cobalt','framboise')),
  polices text not null default 'manrope' check (polices in ('manrope','jakarta','dmsans')),
  mode_sombre text not null default 'auto' check (mode_sombre in ('auto','clair','sombre')),
  updated_at timestamptz not null default now()
);

create table seo (
  id int primary key default 1 check (id = 1),
  titre text not null,
  description text not null,
  image_url text,
  updated_at timestamptz not null default now()
);

-- Index
create index on competences (categorie_id, ordre);
create index on projets (publie, ordre);
create index on projet_images (projet_id, ordre);
create index on experiences (type, ordre);
create index on messages (created_at desc);

-- Mise à jour automatique de updated_at
do $$ declare t text; begin
  foreach t in array array['profil','competences','projets','experiences','apparence','seo'] loop
    execute format('create trigger trg_%s_updated before update on %I for each row execute function set_updated_at()', t, t);
  end loop;
end $$;

-- ---------- 3. Sécurité par ligne (RLS) ----------
-- Tables publiques en lecture, modifiables par l’admin seulement
do $$ declare t text; begin
  foreach t in array array['profil','categories_competences','competences','experiences','liens_sociaux','apparence','seo'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for select using (true)', t || '_lecture_publique', t);
    execute format('create policy %I on %I for all to authenticated using (is_admin()) with check (is_admin())', t || '_admin', t);
  end loop;
end $$;

-- Projets : un projet masqué n’est jamais visible du public
alter table projets enable row level security;
create policy projets_lecture on projets for select using (publie or is_admin());
create policy projets_admin on projets for all to authenticated using (is_admin()) with check (is_admin());

alter table projet_images enable row level security;
create policy images_lecture on projet_images for select
  using (exists (select 1 from projets p where p.id = projet_id and p.publie) or is_admin());
create policy images_admin on projet_images for all to authenticated using (is_admin()) with check (is_admin());

-- Messages : les visiteurs peuvent seulement envoyer
alter table messages enable row level security;
create policy messages_envoi on messages for insert to anon, authenticated with check (lu = false);
create policy messages_admin on messages for all to authenticated using (is_admin()) with check (is_admin());

-- admin_users : aucune policy, table invisible depuis l’API
alter table admin_users enable row level security;

-- ---------- 4. Protection contre le spam ----------
create or replace function limiter_messages() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from messages
      where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'Trop de messages envoyés. Réessaie plus tard.';
  end if;
  return new;
end;
$$;

create trigger trg_messages_limite before insert on messages
  for each row execute function limiter_messages();

-- ---------- 5. Stockage des fichiers ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('portfolio-images', 'portfolio-images', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('portfolio-cv', 'portfolio-cv', true, 5242880, array['application/pdf'])
on conflict (id) do nothing;

create policy storage_lecture on storage.objects for select
  using (bucket_id in ('portfolio-images','portfolio-cv'));
create policy storage_admin on storage.objects for all to authenticated
  using (bucket_id in ('portfolio-images','portfolio-cv') and is_admin())
  with check (bucket_id in ('portfolio-images','portfolio-cv') and is_admin());

-- ---------- 6. Données initiales (tirées du CV) ----------
-- Les niveaux de compétences sont des valeurs de départ : à corriger dans l’admin.
insert into profil (nom, titre, accroche, a_propos, interets, email, whatsapp, cv_url) values (
  'Ibrahima Ndiaye',
  'Référent digital',
  'Je crée des contenus visuels et vidéo qui donnent de la visibilité aux marques et aux clubs sportifs.',
  'Je me forme au métier de référent digital à l’École du code Sonatel Academy. Je travaille la communication digitale, le design graphique et la production audiovisuelle. Je suis aussi community manager et monteur vidéo pour l’ASC DAMELS de Tivaouane (National 1).',
  array['Design graphique','Montage vidéo','Photographie','Patrimoine culturel','Sport'],
  'ibrahimandiayedigital@gmail.com',
  '221763223436',
  'CV_Ibrahima_Ndiaye.pdf'
);

insert into apparence default values;

insert into seo (titre, description) values (
  'Ibrahima Ndiaye — Portfolio',
  'Portfolio d’Ibrahima Ndiaye, référent digital : design graphique, montage vidéo et community management.'
);

insert into categories_competences (nom, ordre) values
  ('Design graphique',1),('Montage vidéo',2),('Community management',3),
  ('Marketing digital',4),('Gestion de projet',5),('Outils collaboratifs',6);

insert into competences (categorie_id, nom, niveau, ordre)
select c.id, v.nom, v.niveau, v.ordre
from (values
  ('Design graphique','Adobe Illustrator',3,1),('Design graphique','Adobe Photoshop',3,2),('Design graphique','Figma',3,3),
  ('Montage vidéo','Adobe Premiere Pro',4,1),('Montage vidéo','Wondershare Filmora',4,2),('Montage vidéo','DaVinci Resolve',3,3),
  ('Community management','Meta Business Suite',4,1),('Community management','Canva',4,2),('Community management','Agorapulse',3,3),('Community management','ContentStudio',3,4),
  ('Marketing digital','Google Analytics',3,1),('Marketing digital','Meta Ads Manager',3,2),
  ('Gestion de projet','Trello',4,1),('Gestion de projet','Jira',3,2),('Gestion de projet','ClickUp',3,3),
  ('Outils collaboratifs','Google Workspace',4,1),('Outils collaboratifs','Notion',3,2)
) as v(cat, nom, niveau, ordre)
join categories_competences c on c.nom = v.cat;

insert into projets (slug, titre, description_courte, description_longue, technologies, publie, ordre) values
  ('toktok', 'Identité de marque TOKTOK',
   'Logo, moodboard et charte graphique complète, avec des supports pour les réseaux sociaux.',
   'Projet réalisé à l’École du code Sonatel Academy (juin 2026). Conception de l’identité visuelle de la marque, du logo à la charte graphique.',
   array['Illustrator','Photoshop','Figma'], true, 1),
  ('joj-dakar-2026', 'Charte graphique JOJ Dakar 2026',
   'Choix des couleurs, des typographies et des éléments graphiques, appliqués à des affiches et flyers.',
   'Projet réalisé à l’École du code Sonatel Academy (juillet 2026). Élaboration de la charte graphique et application sur plusieurs supports.',
   array['Charte graphique','Affiches','Réseaux sociaux'], true, 2),
  ('projet-audiovisuel', 'Projet audiovisuel',
   'Cadrage, choix des plans, montage et synchronisation audio-vidéo d’un projet de l’école.',
   'Projet audiovisuel de l’École du code Sonatel Academy (depuis septembre 2026). Rôle de cadreur et monteur vidéo, contribution à la post-production.',
   array['Cadrage','Montage vidéo','Post-production'], true, 3);

insert into experiences (type, intitule, organisation, lieu, date_debut, date_fin, description, ordre) values
  ('experience','Community manager, designer graphique et monteur vidéo','ASC DAMELS (National 1)','Tivaouane','2025-10-01','2026-06-30','Gestion des réseaux sociaux, création d’affiches et de visuels, montage vidéo des matchs et de l’actualité du club.',1),
  ('experience','Stagiaire','Musée d’Art africain Théodore Monod','Dakar','2024-12-01','2025-02-28','Inventaire et numérisation de photographies d’objets culturels, prises de vue des collections, rédaction de fiches descriptives.',2),
  ('formation','Certificat professionnel de spécialisation en référent digital','École du code Sonatel Academy','Dakar','2026-02-01','2026-12-31','',1),
  ('formation','BTS en management des produits et services culturels','Institut supérieur d’enseignement professionnel','Thiès','2024-02-01','2025-10-31','',2),
  ('formation','Baccalauréat série L','Lycée Ababacar Sy','Tivaouane','2022-10-01','2023-07-31','',3);

-- ---------- 7. À FAIRE APRÈS avoir créé ton utilisateur dans Authentication > Users ----------
-- insert into admin_users (user_id)
-- select id from auth.users where email = 'ibrahimandiayedigital@gmail.com';
