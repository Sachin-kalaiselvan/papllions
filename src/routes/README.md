# routes

file-based routing, every `.tsx` in here is a route. don't make `src/pages/`, `src/routes/_app/index.tsx` or `app/layout.tsx`, those are next/remix things. the only root layout is `src/routes/__root.tsx`.

| file | url |
| --- | --- |
| `index.tsx` | `/` |
| `about.tsx` | `/about` |
| `users/index.tsx` | `/users` |
| `users/$id.tsx` | `/users/:id` (bare `$`, no curly braces) |
| `posts/{-$category}.tsx` | `/posts/:category?` (optional) |
| `files/$.tsx` | `/files/*` (splat, read it from `_splat`, never `*`) |
| `_layout.tsx` | layout route, renders kids via `<Outlet />` |
| `__root.tsx` | app shell around every page, keep the `<Outlet />` |

`routeTree.gen.ts` is generated, don't touch it.
