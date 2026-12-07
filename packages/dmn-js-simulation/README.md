# @emaarco/dmn-js-simulation

[![npm version](https://img.shields.io/npm/v/@emaarco/dmn-js-simulation)](https://www.npmjs.com/package/@emaarco/dmn-js-simulation)
[![CI](https://github.com/emaarco/dmn-js-simulation/actions/workflows/ci.yml/badge.svg)](https://github.com/emaarco/dmn-js-simulation/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/@emaarco/dmn-js-simulation)](https://github.com/emaarco/dmn-js-simulation/blob/main/LICENSE)
[![live demo](https://img.shields.io/badge/live%20demo-GitHub%20Pages-blue)](https://emaarco.github.io/dmn-js-simulation/)

![Switching the simulation on in the Recommend Bike DRD, entering Road and 2500 and simulating marks the decision with Road Pro; drilling into the table shows rule 3 highlighted and Model = Road Pro](https://raw.githubusercontent.com/emaarco/dmn-js-simulation/main/docs/screenshots/simulation.gif)

**Test your decisions while you model them.**

A [dmn-js](https://github.com/bpmn-io/dmn-js) add-on: enter concrete inputs and see which rules match, which don't, and what the decision returns.

## Why

This add-on is to DMN what [bpmn-js-token-simulation](https://github.com/bpmn-io/bpmn-js-token-simulation) is to BPMN: you find mistakes in your decision logic while you model it, not later in process code, tests or production.

## What you get

- **Matched rules at a glance.** The reported rules light up with the result; rules the hit policy drops show dimmed.
- **Every hit policy.** All seven DMN hit policies, `COLLECT` aggregations included, with a warning when a policy is violated.
- **Whole decision graphs.** In a DRD (decision requirements diagram) you set the input data once; every decision table and literal expression is evaluated in dependency order and marked with its result.
- **Fits your app.** It runs in the dmn-js Modeler and the read-only Viewer, and you can switch it on and off, place it in your own element and theme it.

## Try it

Open the [live demo](https://emaarco.github.io/dmn-js-simulation/). The add-on also ships in [miragon/bpmn-modeler](https://miragon.github.io/bpmn-modeler/) and in [slidev-addon-diagram-js](https://github.com/emaarco/slidev-addon-diagram-js), for decisions on [Slidev](https://sli.dev/) slides.

## Install

The add-on needs `dmn-js` 18 (18.1 or newer) next to it.

```bash
npm install @emaarco/dmn-js-simulation
```

## Get started

dmn-js shows a DRD and decision tables in separate views; register the add-on's module for each and import its stylesheet:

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

The simulation is on by default: every decision table gets an input form above it, and a DRD with input data gets an input panel in its corner. The read-only `dmn-js/lib/Viewer` takes the same modules.

## Documentation

- [Host integration](https://github.com/emaarco/dmn-js-simulation/blob/main/docs/host-integration.md): options, the Viewer, translation, and the `dmnSimulation` service to switch the simulation and read or set its values from your code.
- [Theming](https://github.com/emaarco/dmn-js-simulation/blob/main/docs/theming.md): the `--dmn-sim-*` CSS variables.
- [Evaluate without a modeler](https://github.com/emaarco/dmn-js-simulation/blob/main/docs/evaluate-without-a-modeler.md): the evaluation core for tests and headless use.

## Help and feedback

- **Bugs and ideas:** [open an issue](https://github.com/emaarco/dmn-js-simulation/issues); for decision logic, attach the `.dmn` file and the inputs you simulated.

## Contributing

Contributions are welcome; [CONTRIBUTING.md](https://github.com/emaarco/dmn-js-simulation/blob/main/CONTRIBUTING.md) explains how to build, test and change the library.

## Credits

- [dmn-js](https://github.com/bpmn-io/dmn-js) by [bpmn.io](https://bpmn.io/), the DMN modeler this add-on plugs into.
- Inspired by [bpmn-js-token-simulation](https://github.com/bpmn-io/bpmn-js-token-simulation), the BPMN token simulator by [bpmn.io](https://bpmn.io/).

## License

[MIT](https://github.com/emaarco/dmn-js-simulation/blob/main/LICENSE) © Marco Schäck
