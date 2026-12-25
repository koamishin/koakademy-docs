# KoAkademy website and documentation

This repository hosts the product landing page at [koakademy.koamishin.com](https://koakademy.koamishin.com). The native Starlight documentation is built from [yukazakiri/koakademy](https://github.com/yukazakiri/koakademy/tree/master/docs) at the full commit recorded in `docs-source.json`, not copied into this repository.

## Local development

Use Git, Node.js 22.23.4 or later (compatible with the pinned source's `docs/package.json`) and npm 10 or later.

```sh
npm ci
npm run dev
```

The development server renders the marketing site. To preview the complete site including documentation and compatibility redirects:

```sh
npm run docs:test
npm run build
npm run preview
```

The build checks the canonical checkout, installs its documented lockfile, builds Starlight at the website origin, and places the result under `dist/koakademy/`. The root landing page remains separate. Build errors or missing redirect destinations fail the build rather than publishing an outdated fallback. `/koakademy/source-version.json` records the exact source commit.

## Update documentation

1. Change the native MDX in the core repository and merge its reviewed PR.
2. Run `npm run docs:sync` to compare the pinned input trees against merged core master. If the documentation, production manifest or docs checker changed, the script updates the pin.
3. Run `npm run build` and review `docs-source.json`. Commit only the pin change and any required compatibility adjustments.

The scheduled synchronization workflow builds and tests the new revision in a read-only job, then proposes pin-update PRs when the canonical inputs change. It never merges or deploys them automatically. The workflow requires repository Actions permission to open PRs; if disabled, use the same manual command. GitHub may suppress PR events created with its default workflow token; the synchronization run records the successful build and the standalone build workflow supports manual dispatch.

Legacy `/docs`, `/api` and `/dev` URLs are kept as static redirects using `legacy-docs.json`. If a canonical path changes, update that map in the same reviewed change. Retired platform-specific instructions redirect to the supported installation or development overview. Fragments are carried forward when JavaScript is enabled, but headings can change over time.

Build output is `dist/`; the hosting environment needs outbound HTTPS access to GitHub and the npm registry. Do not commit the generated site or an external source checkout.
