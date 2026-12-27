# Deploy Mission OS with Netlify

This is the alternative to GitHub Pages. It builds the Vite app from `v10/` and serves it as an installable PWA.

## One-time setup

1. Open https://app.netlify.com/start/deploy?repository=https://github.com/gravit225-og/Mission-Os
2. Sign in to Netlify and authorize access to the Mission-Os repository.
3. In the import screen, choose branch `v10/phase-1-foundation`.
4. Netlify should read the repository's `netlify.toml`. Confirm the base directory is `v10`, build command is `npm run build`, and publish directory is `dist` (relative to `v10`).
5. Choose Deploy.

After the first deployment, Netlify will rebuild the site whenever new commits are pushed to the selected branch.

## Install on Android

1. Open the deployed HTTPS site in Chrome.
2. Open Chrome's menu.
3. Tap **Install app** or **Add to Home screen**.
4. Confirm. Mission OS should appear alongside your other apps.

## Data and privacy

The current app stores its workspace in the browser on that device. This hosting setup publishes the app files; it does not configure a shared database or user accounts. Do not treat it as a private authenticated service yet. Different browsers/devices have separate local workspaces, and clearing browser data can remove local records. Export backups regularly from the app's data settings.

Supabase/cloud sync is not configured by this deployment.
