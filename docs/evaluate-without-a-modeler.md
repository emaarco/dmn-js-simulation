# Evaluate without a modeler

The framework-free evaluation core is exported too, for tests or headless use. It needs no dmn-js, but `inferno` has to be installed: the package imports it on load, and as an optional peer dependency npm does not install it for you.

```bash
npm i @emaarco/dmn-js-simulation inferno@5
```

`DmnXmlReader` parses with `DOMParser`, so outside a browser it needs a DOM such as jsdom.

## A decision table

```ts
import { DmnXmlReader, DecisionTableEvaluator } from '@emaarco/dmn-js-simulation'

const model = new DmnXmlReader().readDecisionTable(dmnXml) // the first decision table, or pass its decision id
const result = new DecisionTableEvaluator(model).evaluate(['Fall', 8])
// → { matchedRuleIndices, reportedRuleIndices, outputs, aggregation?, violation? }
```

A `violation` is a message, `{ template, replacements? }`, ready for dmn-js's `translate(template, replacements)`; without a translator, fill the `{placeholders}` from `replacements`.

## A whole DRD

`new DmnModdleReader().readDecisionRequirementsDiagram(definitions)` + `new DecisionRequirementsDiagramEvaluator(model).evaluate(inputValues)` do the same for a whole decision requirement graph, with `inputValues` keyed by `<inputData id>`. Decision tables and literal expressions are evaluated; other decision logic is skipped.
