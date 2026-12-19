# Jinming Wang's personal website

A bilingual Vue 3 + TypeScript portfolio built with Vite for GitHub Pages. The header switches between English and Chinese and offers five themes. Code is the default. Retro terminal, Neon pop, Paper and Pixel arcade change the type, colour palette and illustration. The browser remembers the theme in `jw-theme` when local storage is available.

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

- Edit bilingual JSON in `content/`. The build checks it against `src/types.ts`. The homepage reads the greeting, role, affiliation, paragraphs and research topics from `about.json`. Education and work entries in `experiences.json` use `institution | dates` in each language. `skills.json` remains archived.
- Add publication entries to `content/publications.json`, including the English/Chinese title, metadata, abstract, DOI URL, and image path.
- Put profile and publication images in `public/content/`. For example, `public/content/TrajWeaver.png` is published as `/content/TrajWeaver.png`; its JSON image value remains `content/TrajWeaver.png`.
- Demo assets live in `public/demos/`. The urban demo uses 96 pre-rendered 350×350 WebP images under `public/demos/urban/` (32 samples × 3 modes), loading only the selected view. Labels remain bilingual and are drawn at runtime. The raw batch JSON is no longer deployed.
- To regenerate urban images, run `npm run render:urban` after installing Playwright Chromium. The renderer preserves the original coordinate mapping, line colours, and nodes, encoding WebP at quality 0.75. Its compressed source dataset is `data/batch_data.json.gz`; the browser never downloads this archive. When updating the dataset with the offline conversion script, gzip its JSON into that archive, regenerate the images, and rebuild. Normal builds use the committed images and do not need to render them again.
- Each entry in `content/demos.json` supplies a stable URL id, topic, title, instructions and explanation. The `demoScript` key maps to a lazy import in `src/components/DemoHost.vue`. Gallery illustrations live in `DemoArt.vue`. The homepage selects three by id in `AboutMe.vue`.
- Theme tokens are in `src/themes.css`, shared controls and navigation in `src/style.css`, and chapter styles in `src/components/`. Fonts and icons ship with the site. See `public/THIRD_PARTY_NOTICES.txt`. Use lower camelCase for functions/methods, UpperCamelCase for classes/components/types, and snake_case for variables.

The initial language follows the existing timezone-based rule, with an English default. Manual language changes apply for the current page session. Hash URLs such as `/#publications` support direct linking, refresh, and back/forward navigation. Unknown hashes display About Me.

## Interactive demos

The gallery at `/#demos` loads only the selected experiment. Previous and next switch demos. Escape returns to the gallery. Switching languages or themes preserves the running experiment. Leaving a demo disposes its timers, animation frames, event listeners and pending requests. Reopen it to start fresh or retry after an asset error.

- `/#demos/classification` fits a logistic regression boundary to the editable samples. The displayed score is the number classified correctly on the training set.
- `/#demos/diffusion` mixes RGB values, two spiral arms of 2D points, a waveform or a synthetic urban trajectory with Gaussian noise. Each example keeps a fixed noise draw. Switching examples pauses at the same timestep. Only RGB mode acts on pixels. The other modes perturb amplitudes or coordinates before rendering. Press and hold to compare with the clean data. Both playback directions use the known source and noise, without a learned denoiser.
- `/#demos/urban` compares traces, walks and graphs. The 2× lens magnifies the displayed sample.
- `/#demos/mnist` draws continuous paths, normalizes their bounds and centres the ink in a 28 × 28 input. The preview shows the pixels sent to the local CNN.
- `/#demos/flight` trains a continuous thrust controller from scratch in the browser. The beacon changes speed along an ellipse and follows a second figure-eight route. Every 30 simulation ticks the cross-entropy method evaluates 24 policies on both routes with randomized starting phases. The top four guide the next batch, with their influence growing as training progresses. Tracking is the percentage of time inside the beacon radius on two fixed eight-second evaluation flights, independent of the selected preview route and manual inputs. Scores typically settle around 20 seconds. All 44 batches finish after 22 seconds at 60 simulation ticks per second in a foreground tab. The probe keeps flying with the final policy.
- `/#demos/forest` replays the recorded fire across 1,250 trees. Drag the stacked area chart or choose a playback speed.

### Reproduce the MNIST model

The committed weights suffice for builds and tests. To retrain locally, use PyTorch 2.5 on CPU and the uncompressed MNIST IDX files. The training script reads only the 60,000 training examples. Evaluation uses the exported model and the site's TypeScript inference code on the 10,000 test images.

```sh
python scripts/mnist-train.py /path/to/MNIST/raw public/demos/model.json
node scripts/mnist-evaluate.mjs /path/to/MNIST/raw
```

On the standard test images the previous MLP scored 9,465/10,000 and the shipped CNN scored 9,937/10,000. Browser drawing accuracy depends on the strokes and preprocessing. The separate Playwright checks in `tests/mnist.spec.ts` replay sparse, off-centre and multi-stroke examples.

## Publishing to GitHub Pages

The root website is `https://JinmingWang.github.io/`, so Vite's base path is `/`.

1. In the repository's **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source.
2. Push the reviewed migration to `main`.
3. The Pages workflow installs locked dependencies, checks types, builds, runs browser tests, and deploys **only `dist/`**. Pull requests run the same validation without deploying. The workflow can also be run manually on `main`.
4. Confirm the workflow succeeded and check the public site, its publications, and demo assets.

Edit source files, not `dist/`. The build directory and dependencies are intentionally ignored by Git. Training checkpoints, conversion scripts, and other repository files outside the public asset directory are not deployed. Do not select branch-based publishing for this Vite source tree.

The migration itself does not push commits or change remote Pages settings. To roll back after deployment, revert the migration commit and restore the previous Pages publishing source; alternatively redeploy a known-good Vue build through Actions.
