# dmn-js-simulation

[![npm version](https://img.shields.io/npm/v/@emaarco/dmn-js-simulation)](https://www.npmjs.com/package/@emaarco/dmn-js-simulation)
[![license](https://img.shields.io/npm/l/@emaarco/dmn-js-simulation)](https://github.com/emaarco/dmn-js-simulation/blob/main/LICENSE)
[![live demo](https://img.shields.io/badge/live%20demo-GitHub%20Pages-blue)](https://emaarco.github.io/dmn-js-simulation/)

> Simulate DMN decision tables directly in a [dmn-js](https://github.com/bpmn-io/dmn-js) modeler — feed in concrete inputs and instantly see which rules match, which don't, and what the decision returns.

![Switching the simulation on in the Recommend Bike DRD, entering Road and 2500 and simulating marks the decision with Road Pro; drilling into the table shows rule 3 highlighted and Model = Road Pro](docs/screenshots/simulation.gif)

## The idea behind this project

`@emaarco/dmn-js-simulation` is to DMN what [`bpmn-js-token-simulation`](https://github.com/bpmn-io/bpmn-js-token-simulation) is to BPMN: it lets you validate decision logic **while you model it**, instead of discovering mistakes later in process code, tests, or production. It supports **all DMN hit policies** (`UNIQUE`, `FIRST`, `ANY`, `PRIORITY`, `COLLECT` with `SUM`/`MIN`/`MAX`/`COUNT`, `RULE ORDER`, `OUTPUT ORDER`) and **multi-decision DRD chaining**.

## Features

- **Decision-table simulation** — an input form appears above the table; run it to highlight the matched rule(s) and read off the result. Rules dropped by the hit policy (e.g. under `FIRST`/`PRIORITY`) are shown as dimmed _candidates_, so the policy's effect is visible.
- **All hit policies**, including `COLLECT` aggregations and policy-violation warnings (e.g. `UNIQUE` matched twice).
- **DRD chaining** — simulate a whole decision requirement graph, down to a single decision with its input data: set the input-data leaves once, and every decision is evaluated in dependency order. Fired decisions are highlighted and annotated with their result; drilling into a decision reflects that run's row highlights.
- **Drop-in** — installs like any dmn-js module via `additionalModules`; `dmn-js` is a peer dependency, so it drives the modeler you already use.
- **Fits your host** — switch it on and off, render it into your own container as one live row, and theme it through CSS variables that default to dmn-js's own tokens.

## Installation

```bash
npm install @emaarco/dmn-js-simulation
```

`dmn-js` (>= 17) is a peer dependency — install it if you haven't already.

## Usage

```ts
import DmnModeler from 'dmn-js/lib/Modeler'
import DmnSimulationModule from '@emaarco/dmn-js-simulation'
import '@emaarco/dmn-js-simulation/assets/dmn-js-simulation.css'

const modeler = new DmnModeler({
  container: '#canvas',
  decisionTable: { additionalModules: [DmnSimulationModule.decisionTable] },
  drd: { additionalModules: [DmnSimulationModule.decisionRequirementsDiagram] },
})

await modeler.importXML(dmnXml)
```

Register only the view(s) you need. The modules are also exported individually:

```ts
import { DmnSimulationTableModule, DmnSimulationDecisionRequirementsDiagramModule } from '@emaarco/dmn-js-simulation'
```

> **DRD view:** make sure your app imports dmn-js's icon font
> (`dmn-js/dist/assets/dmn-font/css/dmn-embedded.css`) alongside its other
> stylesheets — otherwise the DRD editor palette icons render blank.

### Translation

Every text the simulation shows goes through the viewer's `translate` service,
so a translate module that serves the rest of dmn-js (`additionalModules`)
translates the simulation too. Its keys are the English texts, for example
`Simulate`, `Reset`, `Simulate DRD`, `no matching rule`, `Rule {rules}` and the
hit-policy warnings. Without a translate module the texts stay English.

### Switch it on and off, and place it yourself

Every view registers a `dmnSimulation` service. Its options go under
`dmnSimulation`; put them in dmn-js's `common` options to reach every view:

```ts
const modeler = new DmnModeler({
  container: '#canvas',
  common: {
    dmnSimulation: {
      active: false, // start switched off
      container: bottomBar, // render into your own element
      layout: 'inline', // one row that wraps
      evaluateOn: 'input', // evaluate as the user types
    },
  },
  decisionTable: { additionalModules: [DmnSimulationModule.decisionTable] },
  drd: { additionalModules: [DmnSimulationModule.decisionRequirementsDiagram] },
})

// `false`: a literal-expression or boxed-expression view has no simulation, so `get` would throw there.
const simulation = modeler.getActiveViewer().get('dmnSimulation', false)
simulation?.toggle() // flip it; toggle(true) or toggle(false) to set it
simulation?.isActive()
simulation?.isAvailable() // can this view be simulated at all?
simulation?.getValues() // { [inputId]: value }, see "Carry values between two modelers"
simulation?.setValues({ InputData_Age: '25' })
simulation?.run() // evaluate now, whatever evaluateOn says
modeler.getActiveViewer().on('dmnSimulation.toggle', ({ active }) => updateButton(active))
modeler.getActiveViewer().on('dmnSimulation.availability', ({ available }) => showButton(available))
```

| Option        | Default     | What it does                                                                                                                                                                                               |
| ------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `active`      | `true`      | Whether the simulation starts on. While off, no form, panel, row highlight or DRD badge is shown; the entered values and the last result stay.                                                             |
| `container`   | —           | An element, or `(viewType: 'drd' \| 'decisionTable') => HTMLElement \| null`. The form and the DRD panel render there instead of above the table and in the DRD's corner; `null` leaves a view without UI. |
| `layout`      | `'stacked'` | `'inline'` puts inputs, Simulate, result and Reset in one row that wraps; the DRD panel drops its title.                                                                                                   |
| `evaluateOn`  | `'run'`     | `'input'` evaluates once the user pauses typing, after `setValues()`, and right away after an edit of the model when there was a result; it leaves out the Simulate button.                                |
| `resetButton` | `'text'`    | `'icon'` renders Reset as an icon button (`rotate-ccw`), named by its title and `aria-label`.                                                                                                              |
| `badgeLabel`  | `'value'`   | `'named'` labels a fired decision's badge in the DRD with its output name: `dish = "Steak"`, a list as `["a","b"]`. A table with more than one output, or a literal expression, goes by its variable name. |
| `badgeAlign`  | `'start'`   | `'center'` centres the badge under its decision instead of starting at its left edge.                                                                                                                      |

The on/off state belongs to the modeler, not to a view: switching between the
DRD and a decision table keeps it. Whether a view can be simulated belongs to
the view: `isAvailable()` is always `true` in a decision table, and in the DRD
once the diagram has a decision and an input data. The DRD announces a change,
after an edit or an import, as `dmnSimulation.availability`; on a view switch,
ask the new view. With a `container`, only the view dmn-js
shows renders into it, so the DRD and the tables can share one element. The
add-on appends an element of its own and leaves the rest of your container
alone; there the UI has no card or position of its own, your container owns
them. The types are exported: `DmnSimulation`, `DmnSimulationConfig`,
`DmnSimulationContainer`, `DmnSimulationLayout`, `DmnSimulationEvaluateOn`,
`DmnSimulationViewType`, `DmnSimulationResetButton`, `DmnSimulationBadgeLabel`,
`DmnSimulationBadgeAlign`, `DmnSimulationValues`, `DmnSimulationToggleEvent` and
`DmnSimulationAvailabilityEvent`.

### Carry values between two modelers

A host that shows the same file twice, say a decision on a slide and the same
decision in a fullscreen modeler, can hand the entered values from one to the
other. The `dmnSimulation` service of every view reads and sets them:

```ts
const tile = tileViewer.getActiveViewer().get('dmnSimulation', false)
const fullscreen = fullscreenModeler.getActiveViewer().get('dmnSimulation', false)

fullscreen?.setValues(tile?.getValues() ?? {}) // on open
tile?.setValues(fullscreen?.getValues() ?? {}) // and back, when it closes
```

- **Keys** are the ids of the inputs in the DMN: an `<input id>` of the
  decision table, an `<inputData id>` of the DRD. Two dmn-js instances that
  import the same file share them; a table input without an id goes by
  `input_<column index>`. `getValues()` has an entry per input of the view,
  `''` for an empty one, and is `{}` before an import.
- **Values** are what the form holds: strings as typed, or the values of the
  DRD run a drilled-in table shows. `setValues()` takes strings, numbers and
  booleans.
- **`setValues()`** sets the inputs it names and keeps the others, and ignores
  ids the view does not have. It works like typing: with `evaluateOn: 'input'` a
  change evaluates right away (the table's result and rows, the DRD's badges);
  with `'run'` a table drops its last result and the DRD keeps its last run
  until Simulate or `run()`.
- **The view:** each view has its own values, so ask the service of the view
  that is shown (`getActiveViewer()`), after `importXML()` and after the last
  `open()` of a view. A DRD's values go to the DRD, a table's to that table;
  a DRD run still shows in the tables you drill into.
- While the simulation is off, values and results are kept and show once it is
  switched on again.

The table view also registers its state as the `simulationStore` service
(the exported `SimulationStore`). It is the table's internal state, keyed by
column index and without a DRD counterpart: use the `dmnSimulation` service
above instead.

### In the read-only Viewer

The same modules work in dmn-js's read-only `dmn-js/lib/Viewer`, under the
same `decisionTable` and `drd` keys and with the same options. A slide, a
documentation page or any other host that only shows decisions can still
simulate them:

```ts
import DmnViewer from 'dmn-js/lib/Viewer'
import DmnSimulationModule from '@emaarco/dmn-js-simulation'
import '@emaarco/dmn-js-simulation/assets/dmn-js-simulation.css'

const row = document.querySelector<HTMLElement>('#simulation-row')!
const viewer = new DmnViewer({
  container: '#canvas',
  common: { dmnSimulation: { container: row, layout: 'inline', evaluateOn: 'input' } },
  decisionTable: { additionalModules: [DmnSimulationModule.decisionTable] },
  drd: { additionalModules: [DmnSimulationModule.decisionRequirementsDiagram] },
})
```

### Theming

The add-on takes its colours, radii and font from the dmn-js it runs in: unset,
every `--dmn-sim-*` variable falls back to the bpmn-io tokens dmn-js ships
(`--bio-surface`, `--bio-text`, `--bio-primary`, …), and the text inherits the
host's font. A host that switches `--bio-*` for dark mode gets a readable
simulation without overrides. To set a look of your own, set any
`--dmn-sim-*` variable, on `:root` or on a container:

```css
:root {
  --dmn-sim-accent: #0a7d4f;
  --dmn-sim-font: 'Inter', sans-serif;
}
```

The variables: `--dmn-sim-font`, `--dmn-sim-font-mono`,
`--dmn-sim-inline-font-size`, `--dmn-sim-surface`, `--dmn-sim-ink`,
`--dmn-sim-muted`, `--dmn-sim-line`, `--dmn-sim-disabled-ink`,
`--dmn-sim-output-bg`, `--dmn-sim-panel-bg`, `--dmn-sim-accent`,
`--dmn-sim-accent-ink`, `--dmn-sim-accent-soft`, `--dmn-sim-on-accent`,
`--dmn-sim-success(-soft)`, `--dmn-sim-warning(-soft)`, `--dmn-sim-danger(-soft)`,
`--dmn-sim-match-bg`, `--dmn-sim-match-accent`, `--dmn-sim-candidate-bg`,
`--dmn-sim-fired`, `--dmn-sim-space-1…3`, `--dmn-sim-radius-sm|md|lg|pill`,
`--dmn-sim-shadow-1…3`, `--dmn-sim-motion-fast` and `--dmn-sim-ease`.

Every size in the inline row follows `--dmn-sim-inline-font-size` (default
`13px`; `1em` follows your container's font size), so a compact host scales it
with that and the spacing and radius variables. A row inside a 22px island, as
on a slide, and one inside a 32px island, as in an editor:

```css
.tile-row {
  height: 22px;
  --dmn-sim-inline-font-size: 9px;
  --dmn-sim-space-2: 4px;
  --dmn-sim-space-3: 7px;
  --dmn-sim-radius-md: 4px;
}

.workspace-row {
  height: 32px;
  --dmn-sim-inline-font-size: 12.5px;
  --dmn-sim-space-2: 6px;
  --dmn-sim-space-3: 12px;
  --dmn-sim-radius-md: 6px;
}
```

Below the default size the inputs and buttons get smaller than the 24px
minimum target size; leave room around them.

### Evaluate without a modeler

The framework-free evaluation core is exported too, for tests or headless use:

```ts
import { DmnXmlReader, DecisionTableEvaluator } from '@emaarco/dmn-js-simulation'

const model = new DmnXmlReader().readDecisionTable(dmnXml)
const result = new DecisionTableEvaluator(model).evaluate(['Fall', 8])
// → { matchedRuleIndices, reportedRuleIndices, outputs, aggregation?, violation? }
```

A `violation` is a message, `{ template, replacements? }`, ready for dmn-js's
`translate(template, replacements)`; without a translator, fill the
`{placeholders}` from `replacements`.

`new DmnModdleReader().readDecisionRequirementsDiagram(definitions)` + `new DecisionRequirementsDiagramEvaluator(model).evaluate(inputValues)` do the same for a whole DRD graph.

## Where to try it

Besides the [GitHub Pages demo](https://emaarco.github.io/dmn-js-simulation/), the
add-on already ships inside other tools — so you can reach for it wherever you
happen to be working on your decisions:

- **[miragon/bpmn-modeler](https://miragon.github.io/bpmn-modeler/)** — the
  simulation is built into the modeler, ready to use right where you design your
  BPMN & DMN diagrams.
- **[emaarco/slidev-addon-diagram-js](https://github.com/emaarco/slidev-addon-diagram-js)** —
  embed live, simulatable DMN tables straight into your [Slidev](https://sli.dev/)
  presentations.

## Contributing

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) for the
monorepo layout, scripts, and how to build, test and run the example locally.

## Credits

- [dmn-js](https://github.com/bpmn-io/dmn-js) by [bpmn.io](https://bpmn.io/) — the DMN modeler this add-on plugs into.
- Inspired by [bpmn-js-token-simulation](https://github.com/bpmn-io/bpmn-js-token-simulation), the BPMN token simulator by [bpmn.io](https://bpmn.io/).

## License

[MIT](LICENSE) © Marco Schäck
