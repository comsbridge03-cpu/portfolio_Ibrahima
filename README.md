# Where Opportunity Takes Root

en te vasant sur cette site de reference https://www.awwwards.com/inspiration/infographics-where-opportunity-takes-root

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/b53417db-b3ec-4586-8b44-71c53daca03d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Espace d'administration

- Connexion : `/admin/login`
- Tableau de bord privé : `/admin`
- Tableau de gestion du contenu public : `/admin/content` (session Supabase et rôle Admin requis)
- Réinitialisation du mot de passe : `/admin/reset-password`
- `/admin` et `/admin/content` nécessitent une session Supabase et un compte présent dans `admin_users`, aussi bien en développement qu’en production. Sans session Admin, l’application redirige vers `/admin/login`.

Le site public et le tableau de gestion lisent/écrivent le même document `portfolio_content` dans Supabase. Dans `/admin/content`, utilisez les onglets Profil & SEO, Projets, Parcours, Compétences, Réseaux sociaux et Menu du site pour ajouter, modifier ou supprimer les données avec les formulaires. Chaque action est enregistrée dans Supabase; les pages publiques abonnées à Supabase Realtime se mettent alors à jour. La page `/admin/profile-status` gère le badge professionnel; cochez sa publication pour l’afficher sous le titre professionnel dans le hero public. Sans connexion Realtime, un avertissement demande de recharger. Les écritures Supabase sont réservées aux sessions authentifiées dont l’utilisateur figure dans `admin_users`; la clé `service_role` n’est jamais utilisée côté client.

Configurez `VITE_SUPABASE_URL` et une clé publique (`VITE_SUPABASE_PUBLISHABLE_KEY` ou `VITE_SUPABASE_ANON_KEY`) dans l’environnement local et dans les environnements de build Vercel. Appliquez `supabase/schema.sql` depuis l’éditeur SQL du projet Supabase. Le script crée `portfolio_content` et `profile_status`, configure leurs politiques RLS (lecture publique limitée aux statuts publiés, écritures réservées aux Admins), insère le contenu initial du dépôt uniquement si la ligne `main` n’existe pas, et ne crée ni ne promeut un compte administrateur.

Après l’application du SQL, connectez-vous avec un compte Auth déjà autorisé dans `admin_users` et ouvrez `/admin/content`. Si aucun document n’existe, utilisez le bouton d’initialisation pour créer la ligne à partir du contenu actuel du projet. Tant qu’aucun document n’existe, le site public affiche explicitement une erreur au lieu de retomber sur le contenu local.

Dans Supabase Auth, désactivez les inscriptions publiques. Après avoir vérifié l’utilisateur existant dans Authentication → Users, autorisez son UUID depuis l’éditeur SQL Supabase, par exemple :

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = '<EMAIL_DU_COMPTE_EXISTANT>'
on conflict (user_id) do nothing;
```

Remplacez le placeholder uniquement par l’adresse d’un compte réellement vérifié. N’accordez jamais le rôle à partir d’une valeur envoyée par le navigateur. Ajoutez également l’URL `/admin/reset-password` aux URL de redirection autorisées pour la réinitialisation.

Depuis `/admin`, gérez les ressources pédagogiques, les certifications, le badge de profil et le mode maintenance. Pour le développement local, copiez `.env.example` vers `.env`, puis renseignez `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`. Configurez ces mêmes valeurs publiques dans l’environnement de déploiement. Les accès à la base et au stockage restent protégés par les politiques RLS de Supabase; ne placez jamais de clé `service_role` dans les variables du navigateur.
