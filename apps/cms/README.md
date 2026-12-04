# cms

Payload CMS (Next.js) backed by Postgres, with media stored in Cloudflare R2.

## Local development

1. `cp .env.example .env` and fill in values. `DATABASE_URL` must point at a
   local Postgres. The default URL matches this Docker container:

   ```sh
   docker run -d --name cms-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=cms \
     -p 5432:5432 -v cms-pg:/var/lib/postgresql/data postgres:17
   ```

   Do not point local dev at the production database: dev uses schema push,
   which conflicts with production migrations.
2. From the repo root: `bun install`, then `bun run dev:cms`.
3. Open http://localhost:3000/admin and create the first user.

## Schema changes

After changing collections/fields, from this folder:

```sh
bun run migrate:create <name>   # writes src/migrations/*
bun run generate:types          # updates src/payload-types.ts (used by apps/web)
```

Commit the migration. Netlify runs `payload migrate` before each production build
(deploy previews skip it).

## Deploying (Netlify)

- Package directory: `apps/cms`, Base directory: empty (config in `netlify.toml`).
- Env vars: `PAYLOAD_SECRET`, `PAYLOAD_PUBLIC_SERVER_URL`, `WEB_ORIGINS`, `R2_*`.
  The database URL comes from Netlify Database (`NETLIFY_DB_URL`) or
  `DATABASE_URL` if you set it.

## R2 bucket setup

1. Create a bucket (Standard storage class: the free tier doesn't cover
   Infrequent Access).
2. Make it public via a custom domain. The `r2.dev` URL is rate-limited and
   meant for development only.
3. Create an R2 API token scoped to the bucket with Object Read & Write and
   copy the keys into `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY`.
4. Add this CORS policy (bucket → Settings → CORS). Without it, uploads from
   the admin fail because the browser sends files straight to R2:

```json
[
  {
    "AllowedOrigins": ["http://localhost:3000", "https://admin.dustycode.dev"],
    "AllowedMethods": ["GET", "PUT"],
    "AllowedHeaders": ["content-type", "if-none-match"],
    "MaxAgeSeconds": 3600
  }
]
```
