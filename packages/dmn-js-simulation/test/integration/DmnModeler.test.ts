// @vitest-environment jsdom
/**
 * The decision-table module in dmn-js's Modeler: an edit of the table, with
 * values entered and `evaluateOn: 'input'`, evaluates them again.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import DmnModeler from 'dmn-js/lib/Modeler'
import DmnSimulationModule, { type DmnSimulation } from '../../src'

const xml = readFileSync(resolve(process.cwd(), 'test/fixtures/hit-policies/first.dmn'), 'utf-8')

interface Modeling {
  editCell(businessObject: unknown, value: string): void
}
interface Sheet {
  getRoot(): { rows: Array<{ cells: Array<{ businessObject: unknown }> }> }
}

async function openModeler() {
  const canvas = document.body.appendChild(document.createElement('div'))
  const host = document.body.appendChild(document.createElement('div'))
  const modeler = new DmnModeler({
    container: canvas,
    common: { dmnSimulation: { container: host, layout: 'inline', evaluateOn: 'input' } },
    decisionTable: { additionalModules: [DmnSimulationModule.decisionTable] },
    drd: { additionalModules: [DmnSimulationModule.decisionRequirementsDiagram] },
  })
  await modeler.importXML(xml)
  const viewer = modeler.getActiveViewer()
  return { host, viewer, simulation: viewer.get<DmnSimulation>('dmnSimulation') }
}

describe('the decision-table module in the dmn-js Modeler', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('evaluates the entered values again after an edit of the table', async () => {
    const { host, viewer, simulation } = await openModeler()
    simulation.setValues({ in_total: '250' })
    expect(host.querySelector('.dmn-sim-result')!.textContent).toContain('10%')

    const [, secondRule] = viewer.get<Sheet>('sheet').getRoot().rows
    viewer.get<Modeling>('modeling').editCell(secondRule.cells[1].businessObject, '"12%"')

    expect(simulation.getValues()).toEqual({ in_total: '250' })
    expect(host.querySelector('.dmn-sim-result')!.textContent).toContain('12%')
  })
})
