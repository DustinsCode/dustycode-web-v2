# dustycode.dev

My personal website! Built with [Astro](https://astro.build) and [Bun](https://bun.com/)

## Structure

Bun workspace monorepo:

- `apps/web` — the Astro site (deployed to Netlify)
- `apps/cms` — Payload CMS (deployed to Netlify, see `apps/cms/README.md`)
- `packages/*` — shared packages

```sh
bun install       # install all workspaces
bun run dev:web   # run the site
bun run build:web # build the site
bun run dev:cms   # run the CMS at http://localhost:3000/admin
```
