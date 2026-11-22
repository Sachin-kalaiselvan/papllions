# papllions

site for papillon interiors (interior design studio, bengaluru).

tanstack start (SSR) on react 19, tanstack router, tailwind v4, shadcn, framer motion. nitro does the server bundling.

```bash
npm install
npm run dev
npm run build     # vercel build output -> .vercel/output
npm run preview
npm run test      # vitest
```

want a plain node server instead of vercel?

```bash
NITRO_PRESET=node-server npm run build
node .output/server/index.mjs
```

lives on vercel. nitro's `vercel` preset writes `.vercel/output` and vercel just picks it up, nothing to configure. push to the default branch = deploy, PRs get preview urls.
