# Host integration

How to wire `@emaarco/dmn-js-simulation` into a dmn-js Modeler or Viewer, configure it, and drive it from your own code. For the colours and sizes see [Theming](theming.md); to evaluate DMN without a modeler see [Evaluate without a modeler](evaluate-without-a-modeler.md).

## Register the modules

The default export groups one module per dmn-js view. Register them under the matching dmn-js keys and import the stylesheet once:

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

Register only the views you need. The modules are also exported individually:

```ts
import { DmnSimulationTableModule, DmnSimulationDecisionRequirementsDiagramModule } from '@emaarco/dmn-js-simulation'
```

In the DRD view, make sure your app imports dmn-js's icon font (`dmn-js/dist/assets/dmn-font/css/dmn-embedded.css`) alongside its other stylesheets; otherwise the DRD editor palette icons render blank.

## In the read-only Viewer

The same modules work in dmn-js's read-only `dmn-js/lib/Viewer`, under the same `decisionTable` and `drd` keys and with the same options. A slide, a documentation page or any other host that only shows decisions can still simulate them:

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

## Options

Options go under `dmnSimulation`; put them in dmn-js's `common` options to reach every view:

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

With a `container`, only the view dmn-js shows renders into it, so the DRD and the tables can share one element. The add-on appends an element of its own and leaves the rest of your container alone; there the UI has no card or position of its own, your container owns them.

## The `dmnSimulation` service

Every view you registered a module for has a `dmnSimulation` service. Ask the view dmn-js shows; pass `false`, because the literal-expression and boxed-expression views (and any view without the module) have none and a strict `get` would throw there:

```ts
const simulation = modeler.getActiveViewer().get('dmnSimulation', false)
simulation?.toggle() // flip it; toggle(true) or toggle(false) to set it
simulation?.isActive()
simulation?.isAvailable() // can this view be simulated at all?
simulation?.getValues() // { [inputId]: value }
simulation?.setValues({ InputData_Age: '25' })
simulation?.run() // evaluate now, whatever evaluateOn says
modeler.getActiveViewer().on('dmnSimulation.toggle', ({ active }) => updateButton(active))
modeler.getActiveViewer().on('dmnSimulation.availability', ({ available }) => showButton(available))
```

### On, off and available

The on/off state belongs to the modeler, not to a view: switching between the DRD and a decision table keeps it, and every view announces a change as `dmnSimulation.toggle` with `{ active }`. Whether a view can be simulated belongs to the view: `isAvailable()` is always `true` in a decision table, and in the DRD once the diagram has a decision and an input data. The DRD announces a change, after an edit or an import, as `dmnSimulation.availability` with `{ available }`; on a view switch, ask the new view.

### Read and set the input values

`getValues()`, `setValues(values)` and `run()` read and set the inputs of the view and evaluate them. A host that shows the same file twice, say a decision on a slide and the same decision in a fullscreen modeler, can carry the entered values from one to the other:

```ts
const tile = tileViewer.getActiveViewer().get('dmnSimulation', false)
const fullscreen = fullscreenModeler.getActiveViewer().get('dmnSimulation', false)

fullscreen?.setValues(tile?.getValues() ?? {}) // on open
tile?.setValues(fullscreen?.getValues() ?? {}) // and back, when it closes
```

- **Keys** are the ids of the inputs in the DMN: an `<input id>` of the decision table, an `<inputData id>` of the DRD. Two dmn-js instances that import the same file share them; a table input without an id goes by `input_<column index>`.
- **`getValues()`** has an entry per input of the view, `''` for an empty one, and is `{}` before an import. The values are what the form holds: strings as typed, or the values of the DRD run a drilled-in table shows.
- **`setValues(values)`** sets the inputs it names, keeps the others and ignores ids the view does not have; it takes strings, numbers and booleans. It works like typing: with `evaluateOn: 'input'` a change evaluates right away (the table's result and rows, the DRD's badges); with `'run'` a table drops its last result and the DRD keeps its last run until Simulate or `run()`.
- **`run()`** evaluates the view's current inputs now, whatever `evaluateOn` says.
- **Each view has its own values,** so ask the service of the view that is shown (`getActiveViewer()`), after `importXML()` and after the last `open()` of a view. A DRD's values go to the DRD, a table's to that table; a DRD run still shows in the tables you drill into.
- While the simulation is off, values and results are kept and show once it is switched on again.

The table view also registers its state as the `simulationStore` service (the exported `SimulationStore`). It is the table's internal state, keyed by column index and without a DRD counterpart: use the `dmnSimulation` service instead.

## Translation

Every text the simulation shows goes through the viewer's `translate` service, so a translate module that serves the rest of dmn-js (`additionalModules`) translates the simulation too. Its keys are the English texts, for example `Simulate`, `Reset`, `Simulate DRD`, `no matching rule`, `Rule {rules}` and the hit-policy warnings. Without a translate module the texts stay English.

## Types

The types are exported: `DmnSimulation`, `DmnSimulationConfig`, `DmnSimulationContainer`, `DmnSimulationLayout`, `DmnSimulationEvaluateOn`, `DmnSimulationViewType`, `DmnSimulationResetButton`, `DmnSimulationBadgeLabel`, `DmnSimulationBadgeAlign`, `DmnSimulationValues`, `DmnSimulationToggleEvent` and `DmnSimulationAvailabilityEvent`.
