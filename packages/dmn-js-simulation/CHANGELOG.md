# Changelog

## [0.9.1](https://github.com/emaarco/dmn-js-simulation/compare/v0.9.0...v0.9.1) (2026-12-29)


### Bug Fixes

* bundle min-dash so the package loads without dmn-js ([#133](https://github.com/emaarco/dmn-js-simulation/issues/133)) ([72704b3](https://github.com/emaarco/dmn-js-simulation/commit/72704b3a937a5bf570aedb41c6d24e7985861b46))

## [0.9.0](https://github.com/emaarco/dmn-js-simulation/compare/v0.8.0...v0.9.0) (2026-12-07)


### Features

* let a host read and set the simulation's input values ([#123](https://github.com/emaarco/dmn-js-simulation/issues/123)) ([b97a10c](https://github.com/emaarco/dmn-js-simulation/commit/b97a10c366f746ca8dedbd125f8f596f7a6edb2a))

## [0.8.0](https://github.com/emaarco/dmn-js-simulation/compare/v0.7.0...v0.8.0) (2026-12-07)


### Features

* add compact host options and support the read-only Viewer ([#121](https://github.com/emaarco/dmn-js-simulation/issues/121)) ([0cafcef](https://github.com/emaarco/dmn-js-simulation/commit/0cafcefb7ae09b9b3cf00a04ba533b204a62c071))

## [0.7.0](https://github.com/emaarco/dmn-js-simulation/compare/v0.6.1...v0.7.0) (2026-12-04)


### Features

* simulate a DRD with a single decision ([#118](https://github.com/emaarco/dmn-js-simulation/issues/118)) ([49f2797](https://github.com/emaarco/dmn-js-simulation/commit/49f2797bb7249a50a04112dc1ec7788707c09eca))

## [0.6.1](https://github.com/emaarco/dmn-js-simulation/compare/v0.6.0...v0.6.1) (2026-12-04)


### Bug Fixes

* announce results and name the DRD inputs ([#115](https://github.com/emaarco/dmn-js-simulation/issues/115)) ([bff0e38](https://github.com/emaarco/dmn-js-simulation/commit/bff0e38bf89611a0e63bc765739bd73506c93f16))
* leave a host container empty while off and drop pending runs ([#113](https://github.com/emaarco/dmn-js-simulation/issues/113)) ([dba1957](https://github.com/emaarco/dmn-js-simulation/commit/dba195724a47a4565cd34179e263a14b5808f2f7))

## [0.6.0](https://github.com/emaarco/dmn-js-simulation/compare/v0.5.3...v0.6.0) (2026-12-04)


### Features

* derive the default theme from the dmn-js tokens ([#107](https://github.com/emaarco/dmn-js-simulation/issues/107)) ([0b53e81](https://github.com/emaarco/dmn-js-simulation/commit/0b53e81a4119e458d5a09f66d34e56e31f9a4261))
* evaluate as you type ([#111](https://github.com/emaarco/dmn-js-simulation/issues/111)) ([986e947](https://github.com/emaarco/dmn-js-simulation/commit/986e94756665b96b9ed16ed19bd6115f1e6e971f))
* render the simulation into a host container ([#110](https://github.com/emaarco/dmn-js-simulation/issues/110)) ([0f7ac53](https://github.com/emaarco/dmn-js-simulation/commit/0f7ac53ccc458e77bb37f5cace3b5f34ce17d387))
* switch the simulation on and off ([#109](https://github.com/emaarco/dmn-js-simulation/issues/109)) ([d760b3f](https://github.com/emaarco/dmn-js-simulation/commit/d760b3f4b74b529ef0f4ba41d04026a3dbc46177))

### Note on the default look

Inside dmn-js the simulation now takes its colours, radii and font from dmn-js's own bpmn-io tokens (`--bio-*`) and the host's font, so it looks different from 0.5 by default. Outside dmn-js the previous values still apply. Set any `--dmn-sim-*` variable to keep a look of your own; CSS that reads a `--dmn-sim-*` variable without setting it no longer gets a value.

## [0.5.3](https://github.com/emaarco/dmn-js-simulation/compare/v0.5.2...v0.5.3) (2026-12-02)


### Bug Fixes

* compare a DRD value that does not read as its column's type as missing ([#104](https://github.com/emaarco/dmn-js-simulation/issues/104)) ([bfee0a2](https://github.com/emaarco/dmn-js-simulation/commit/bfee0a2a716d4db640b6ef95cacdd1fada862907))

## [0.5.2](https://github.com/emaarco/dmn-js-simulation/compare/v0.5.1...v0.5.2) (2026-12-02)


### Bug Fixes

* follow DRD edits in the Simulate DRD panel ([#101](https://github.com/emaarco/dmn-js-simulation/issues/101)) ([218eee6](https://github.com/emaarco/dmn-js-simulation/commit/218eee6ccccb907e42eadc27635764cb6867834c)), closes [#98](https://github.com/emaarco/dmn-js-simulation/issues/98)
* keep Simulate DRD panel values when coming back from a decision table ([#103](https://github.com/emaarco/dmn-js-simulation/issues/103)) ([2cad950](https://github.com/emaarco/dmn-js-simulation/commit/2cad95073df64080b7b1873532ec54f11fa3caa9))
* offer each value of a multi-value string cell in the input dropdown ([#99](https://github.com/emaarco/dmn-js-simulation/issues/99)) ([d3fb534](https://github.com/emaarco/dmn-js-simulation/commit/d3fb5346d810188d3ce9c33cd48cdbb3c6e16eab))

## [0.5.1](https://github.com/emaarco/dmn-js-simulation/compare/v0.5.0...v0.5.1) (2026-12-02)


### Bug Fixes

* fill placeholders in linear time in the English fallback ([#93](https://github.com/emaarco/dmn-js-simulation/issues/93)) ([a3ccb24](https://github.com/emaarco/dmn-js-simulation/commit/a3ccb2436c70f0de84e0b8f6de654b294914294c))
* highlight rule rows in hosts without requestAnimationFrame ([#96](https://github.com/emaarco/dmn-js-simulation/issues/96)) ([06ab339](https://github.com/emaarco/dmn-js-simulation/commit/06ab339b8309548254d278cdea6182424558a970))
* publish type declarations that resolve under Node16 and for require ([#97](https://github.com/emaarco/dmn-js-simulation/issues/97)) ([e572d29](https://github.com/emaarco/dmn-js-simulation/commit/e572d29d7255ddf63b57dce60925b13fe1d3d166))
* read a DRD value by the type of the column that uses it ([#95](https://github.com/emaarco/dmn-js-simulation/issues/95)) ([a579193](https://github.com/emaarco/dmn-js-simulation/commit/a579193cd4c10abeac56ca29b108ac135afb6b17))

## [0.5.0](https://github.com/emaarco/dmn-js-simulation/compare/v0.4.1...v0.5.0) (2026-12-02)


### ⚠ BREAKING CHANGES

* `HitPolicyResult.violation` (and `EvaluationResult.violation`) is a `Message` instead of a string.

### Features

* translate the simulation's texts through dmn-js's translate service ([#90](https://github.com/emaarco/dmn-js-simulation/issues/90)) ([a0b0bdf](https://github.com/emaarco/dmn-js-simulation/commit/a0b0bdf07e7fe3d38f73f3285a4eda82c3bf33c9))

## [0.4.1](https://github.com/emaarco/dmn-js-simulation/compare/v0.4.0...v0.4.1) (2026-11-11)


### Bug Fixes

* **deps:** bump the npm-minor-patch group with 5 updates ([#79](https://github.com/emaarco/dmn-js-simulation/issues/79)) ([21f980d](https://github.com/emaarco/dmn-js-simulation/commit/21f980de6621bb3bf7028e14308c5b7f3b4d2066))

## [0.4.0](https://github.com/emaarco/dmn-js-simulation/compare/v0.3.2...v0.4.0) (2026-10-24)


### ⚠ BREAKING CHANGES

* the evaluation and reader functions are replaced by classes. parseDecisionModelFromXml(xml) -> new DmnXmlReader().readDecisionTable(xml), decisionTableToModel(bo) -> new DmnModdleReader().readDecisionTable(bo), definitionsToDecisionRequirementsDiagramModel(d) -> new DmnModdleReader().readDecisionRequirementsDiagram(d), evaluateDecision(model, values) -> new DecisionTableEvaluator(model).evaluate(values), evaluateDecisionRequirementsDiagram(model, values) -> new DecisionRequirementsDiagramEvaluator(model).evaluate(values), applyHitPolicy(model, matched, outputs) -> new HitPolicyResolver(model).resolve(matched, outputs), getModelerBridge(parent) -> ModelerBridge.forParent(parent). SimulationStore.refreshModel is merged into setModel, hydrate/clearHydrated/ isLocalRun are internal, and the SimulationSnapshot/SimulationListener types are removed (listeners take no arguments).

### Code Refactoring

* restructure library and example around classes with helpers in utils ([#67](https://github.com/emaarco/dmn-js-simulation/issues/67)) ([2bf2681](https://github.com/emaarco/dmn-js-simulation/commit/2bf2681f574c990fb43c980df399e8e7fce759bd))

## [0.3.2](https://github.com/emaarco/dmn-js-simulation/compare/v0.3.1...v0.3.2) (2026-10-05)


### Bug Fixes

* **deps:** migrate temporal handling to feelin 8 ([#57](https://github.com/emaarco/dmn-js-simulation/issues/57)) ([314e51c](https://github.com/emaarco/dmn-js-simulation/commit/314e51c3e1e761e33462bb50c711f47f2d04a5c8))

## [0.3.1](https://github.com/emaarco/dmn-js-simulation/compare/v0.3.0...v0.3.1) (2026-09-21)


### Bug Fixes

* **deps:** move bundled feelin to devDependencies ([#50](https://github.com/emaarco/dmn-js-simulation/issues/50)) ([795275b](https://github.com/emaarco/dmn-js-simulation/commit/795275b810598fe559543d534b5c63eeb08da1af))

## [0.3.0](https://github.com/emaarco/dmn-js-simulation/compare/v0.2.0...v0.3.0) (2026-09-21)


### Features

* allow empty (null) input values in simulation ([#46](https://github.com/emaarco/dmn-js-simulation/issues/46)) ([5c4d90a](https://github.com/emaarco/dmn-js-simulation/commit/5c4d90ae730b1c2879716956f3e2276159d9c705))

## [0.2.0](https://github.com/emaarco/dmn-js-simulation/compare/v0.1.0...v0.2.0) (2026-08-07)


### Features

* temporal & duration inputs, native pickers, and rule-derived bounds ([#29](https://github.com/emaarco/dmn-js-simulation/issues/29)) ([552ac30](https://github.com/emaarco/dmn-js-simulation/commit/552ac300f43b13ac65a28ee750d644b834a0181f))


### Bug Fixes

* simulation lifecycle, DRD chaining, hit-policy and format correctness ([#28](https://github.com/emaarco/dmn-js-simulation/issues/28)) ([809f7e2](https://github.com/emaarco/dmn-js-simulation/commit/809f7e2a229bbf041654761a71478e833445f3e8))

## 0.1.0 (2026-08-03)


### Features

* DMN decision simulation add-on for dmn-js ([#1](https://github.com/emaarco/dmn-simulation/issues/1)) ([a75e2ff](https://github.com/emaarco/dmn-simulation/commit/a75e2ffdd5e5a8690491ff6ccce5e068e5cea7cb))

## Changelog

All notable changes to `@emaarco/dmn-js-simulation` are documented here. This
file is maintained by [release-please](https://github.com/googleapis/release-please)
from Conventional Commit messages.
