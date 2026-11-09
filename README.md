# Jinming Wang's personal website

A Vue 3 + TypeScript website built with Vite and hosted on GitHub Pages. The dark theme, English/Chinese content, publications, and five interactive demonstrations are retained. Notes and blogging are not part of this migration.

## Local development

Use Node **26.5.0** (pinned in `.nvmrc`) and npm. With nvm installed:

```sh
nvm install
nvm use
npm ci
npm run dev
```

Open the local URL printed by Vite. Opening `index.html` directly from the filesystem will not build or run the application.

```sh
npm run type-check  # Check Vue components and TypeScript modules
npm run build       # Check types and generate dist/
npm run preview     # Serve the production build locally
npx playwright install chromium  # First browser-test setup
npm test            # Test the production build (run build first)
```

Tests cover both languages, navigation, content/assets, keyboard controls, mobile layout, demo controls and cleanup, and failed asset loading/retry. On Linux, `npx playwright install --with-deps chromium` also installs required system libraries. Browser screenshots and failure traces go to the ignored `test-results/` directory.

## Editing content

- Edit the existing JSON files in `content/`. Their bilingual fields and existing keys are unchanged, and they are imported and type-checked at build time. `skills.json` remains archived content and is not a displayed chapter.
- Add publication entries to `content/publications.json`, including the English/Chinese title, metadata, abstract, DOI URL, and image path.
- Put profile and publication images in `public/content/`. For example, `public/content/TrajWeaver.png` is published as `/content/TrajWeaver.png`; its JSON image value remains `content/TrajWeaver.png`.
- Demo assets live in `public/demos/`. The urban demo uses 96 pre-rendered 350×350 WebP images under `public/demos/urban/` (32 samples × 3 modes), loading only the selected view. Labels remain bilingual and are drawn at runtime. The raw batch JSON is no longer deployed.
- To regenerate urban images, run `npm run render:urban` after installing Playwright Chromium. The renderer preserves the original coordinate mapping, line colours, and nodes, encoding WebP at quality 0.75. Its compressed source dataset is `data/batch_data.json.gz`; the browser never downloads this archive. When updating the dataset with the offline conversion script, gzip its JSON into that archive, regenerate the images, and rebuild. Normal builds use the committed images and do not need to render them again.
- Demo implementations live in `src/demos/`. The existing `demoScript` content keys map to lazy TypeScript imports in the demo host; they no longer refer to published script files.
- Shared styling is in `src/style.css`; the site UI is composed of Vue components. Use lower camelCase for functions/methods, UpperCamelCase for classes/components/types, and snake_case for variables. Existing external data keys retain their original names.

The initial language follows the existing timezone-based rule, with an English default. Manual language changes apply for the current page session. Hash URLs such as `/#publications` support direct linking, refresh, and back/forward navigation. Unknown hashes display About Me.

A demo starts when expanded and is disposed when collapsed or when leaving Demos. Reopening starts a fresh instance. Switching languages updates the active demo without resetting its state. Timers and event listeners are cleaned up, fetches are aborted, and stale image/loading callbacks are ignored. Asset errors appear inline; close and reopen the demo to retry.

## Publishing to GitHub Pages

The root website is `https://JinmingWang.github.io/`, so Vite's base path is `/`.

1. In the repository's **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source.
2. Push the reviewed migration to `main`.
3. The Pages workflow installs locked dependencies, checks types, builds, runs browser tests, and deploys **only `dist/`**. Pull requests run the same validation without deploying. The workflow can also be run manually on `main`.
4. Confirm the workflow succeeded and check the public site, its publications, and demo assets.

Edit source files, not `dist/`. The build directory and dependencies are intentionally ignored by Git. Training checkpoints, conversion scripts, and other repository files outside the public asset directory are not deployed. Do not select branch-based publishing for this Vite source tree.

The migration itself does not push commits or change remote Pages settings. To roll back after deployment, revert the migration commit and restore the previous Pages publishing source; alternatively redeploy a known-good Vue build through Actions.
