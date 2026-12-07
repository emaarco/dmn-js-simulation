import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import './style.css'

import type { DmnSimulationConfig } from '@emaarco/dmn-js-simulation'
import { Editor } from './Editor'
import { ExampleApp } from './ExampleApp'
import { HashAutosave } from './HashAutosave'
import { ModelHash } from './ModelHash'

// `?bar` shows how a host places the simulation: one live row in a bar of its own, with the compact options.
// `?viewer` opens the models in dmn-js's read-only Viewer instead of the Modeler.
const params = new URLSearchParams(location.search)
const simulationBar = params.has('bar') ? document.querySelector<HTMLElement>('#simulation-bar')! : null
const hostOptions: DmnSimulationConfig = simulationBar
  ? {
      container: simulationBar,
      layout: 'inline',
      evaluateOn: 'input',
      resetButton: 'icon',
      badgeLabel: 'named',
      badgeAlign: 'center',
    }
  : {}
const editor = new Editor(hostOptions, { readOnly: params.has('viewer') })
const hash = new ModelHash()

// Expose for E2E / debugging.
Object.assign(window as object, {
  __modeler: editor.modeler,
  __openDecisionTable: (decisionId: string) => editor.openDecisionTable(decisionId),
})

void new ExampleApp(editor, hash, new HashAutosave(editor, hash)).start()
