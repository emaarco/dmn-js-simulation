# Contributing

Thanks for your interest in `@emaarco/dmn-js-simulation`! Contributions of all
kinds are welcome — bug reports, feature ideas, docs, and code.

## Getting started

```bash
git clone https://github.com/emaarco/dmn-js-simulation.git
cd dmn-js-simulation
npm install
npm test
```

The repository is an npm-workspaces monorepo:

- `packages/dmn-js-simulation` — the published library
- `packages/example` — an example dmn-js modeler
- `docs/` — the reference for hosts (options, service API, theming, the
  evaluation core). The two READMEs (root and `packages/dmn-js-simulation`, the
  npm page) stay short and link here; the npm README uses absolute GitHub URLs,
  because the package ships only `dist/`.

## Scripts

```bash
npm test              # unit tests (Vitest)
npm run typecheck     # tsc --noEmit
npm run lint          # ESLint
npm run lint:deps     # dependency-cruiser architecture check
npm run build         # build the library (Rollup → ESM + CJS + d.ts + CSS)
npm run dev           # run the example modeler (Vite)
npm run test:e2e      # Playwright E2E against the example app
```

## Ground rules

- **Conventional Commits.** Commit messages and PR titles follow
  [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`,
  `docs:`, `refactor:`, `test:`, `chore:`). Releases and the changelog are
  generated from them via release-please.
- **Keep the layering intact.** The library is split into `domain/` (pure
  evaluation, no dmn-js/DOM), `adapter/`, `simulation/`, `ui/` and
  `integration/`. Imports only ever point "down"; `npm run lint:deps`
  (dependency-cruiser) enforces this in CI.
- **Classes first, helpers in `utils/`.** Each layer builds on classes (one per
  file, named like the file); stateless helper functions live in that layer's
  `utils/` folder and import nothing but other utils and the domain data types.
  `npm run lint` rejects top-level functions outside `utils/` and
  `lint:deps` keeps `utils/` a leaf.
- **Add tests.** Evaluation logic and hit policies are covered by Vitest unit
  tests; please extend them for any behavior change.

## Betas

To try a change in a real project before it is released, publish a beta: run the
**Release** workflow manually on the branch and give a `beta_version` such as
`0.4.0-beta.0` (the version the change will be released as, plus `-beta.N`). It
lands on npm under the `beta` dist-tag with provenance. Nothing is committed,
tagged or released, and `latest` stays where it is. A published version can never
be overwritten or reused, so the next one is `-beta.1`. Tick `dry_run` as well to
rehearse the publish. Install it with
`npm i @emaarco/dmn-js-simulation@0.4.0-beta.0`.

## Before opening a PR

```bash
npm run typecheck
npm run lint
npm run lint:deps
npm test
npm run build
```

All of these run in CI on Node 22 and 24 (Node 22 also runs the Playwright E2E suite).

## Reporting bugs / requesting features

Use the GitHub issue templates. For decision-logic bugs, attaching the `.dmn`
file and the inputs you simulated is the fastest path to a fix.
