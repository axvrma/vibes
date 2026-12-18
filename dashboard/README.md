# Vibes dashboard

An Angular 22 workspace for managing your private video collection, libraries, categories, tags, users, and analytics. The interface supports desktop, tablet, and phone layouts, persistent light/dark appearance, and installation as a progressive web app.

## Development

Use Node **22.22.3+ (22.x)** or **24.15+ (24.x)** for the dashboard.

```sh
npm ci
npm start
```

Open `http://localhost:4200/`. The development server proxies `/api` to the backend at `http://localhost:3000`. Create an administrator using the backend's documented setup. Dashboard screens use your API's data; no demonstration data or credentials are included in the application.

## Validation

```sh
npm test -- --watch=false --browsers=ChromeHeadless
npm run build
npm run build -- --base-href /dashboard/
```

Chrome must be installed for the headless tests. See [dashboard review and browser validation](../docs/DASHBOARD-REWORK.md) for the changes, tested workflows, and limitations.

## Production and PWA

The Docker stack builds with `--base-href /dashboard/` and serves the output from `dist/dashboard/browser`. Angular's routes, manifest, font stylesheet, and service worker resolve relative to this deployment prefix. The existing internal `/dashboard` routes are preserved.

Use **HTTPS** outside localhost. Service workers are enabled only in production builds, so `ng serve` is for interface development, not offline testing. Use a static server with SPA fallback for the production output, and keep `/api` routed to your backend.

- Chrome and Edge expose an install action when eligible. Vibes also shows an install button when the browser supplies its installation prompt.
- On iPhone/iPad, use Safari → Share → Add to Home Screen. Settings includes these instructions.
- The service worker precaches the interface, route bundles, local font, branding, and install icons. After an initial online visit, the interface can reopen without the server.
- Authentication, private media, and collection changes require the server. API responses, access tokens, and media tickets are **not** added to service-worker data caches. A protected-page reload without the server returns to the cached sign-in screen.
- Updates show a reload notice. Vibes never automatically reloads an open form to apply an update.

For an offline check, load the production application online, wait for the service worker to become active, then disable the network in browser DevTools and reload. Restore the network after testing. The worker's diagnostic page is `<deployment-prefix>/ngsw/state`.

The manifest includes opaque Vibes icons and separate maskable icons with safe padding. `node ../scripts/generate-brand.mjs` regenerates them along with the other platform assets (requires the website's dependencies).
