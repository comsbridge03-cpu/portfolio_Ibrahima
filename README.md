# Where Opportunity Takes Root

en te vasant sur cette site de reference https://www.awwwards.com/inspiration/infographics-where-opportunity-takes-root

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/b53417db-b3ec-4586-8b44-71c53daca03d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm â€” [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Administration

Open `/admin` to manage learning resources, certifications, the profile badge, and maintenance mode. The page uses Supabase Auth and checks the `admin_users` allowlist; public sign-up is not provided. Database and storage access remain protected by Supabase RLS policies.

For local development, copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Configure the same two public values in the deployment environment. Never put a Supabase service-role key in browser variables.

