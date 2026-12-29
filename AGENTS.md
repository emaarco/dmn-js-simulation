# AGENTS.md

A dmn-js add-on that simulates DMN decisions while you model them. `packages/dmn-js-simulation` is the published library, `packages/example` the demo app.

Read `CONTRIBUTING.md` before you change code: it holds the layering, the class and `utils/` rules and the scripts.

- **Verify gate:** `npm run typecheck && npm run lint && npm run knip && npm run lint:deps && npm test && npm run build`
- **UI changes:** also run `npm run test:e2e`.
- **Changes to exports, types or the package manifest:** after the build, also run `npm run test:distro -w @emaarco/dmn-js-simulation` and `npm run test:types -w @emaarco/dmn-js-simulation`. They check the package as npm users get it.
- **Hosts depend on** the options, the `dmnSimulation` service and the `--dmn-sim-*` CSS variables. Update `docs/` together with them.
