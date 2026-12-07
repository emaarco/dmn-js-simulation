// @vitest-environment jsdom
/**
 * The DRD module wired by a real didi injector, as dmn-js does: the
 * `dmnSimulation` service reaches the DRD's inputs. diagram-js's own services
 * are stubs, since jsdom cannot lay out the DRD's SVG.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Injector } from 'didi'
import { DmnModdle } from 'dmn-moddle'
import { DmnSimulationDecisionRequirementsDiagramModule, type DmnSimulation } from '../../src'
import { ModelerBridge } from '../../src/simulation/ModelerBridge'
import { fakeEventBus } from '../support/fakeEventBus'

async function drdInjector() {
  const xml = readFileSync(resolve(process.cwd(), 'test/fixtures/chaining/discount.dmn'), 'utf-8')
  const { rootElement: definitions } = await new DmnModdle().fromXML(xml)
  const parent = { getDefinitions: () => definitions }
  const eventBus = fakeEventBus()
  const container = document.body.appendChild(document.createElement('div'))
  const diagramJs = {
    __init__: [] as string[],
    eventBus: ['value', eventBus],
    canvas: ['value', { getContainer: () => container, addMarker: () => {}, removeMarker: () => {} }],
    elementRegistry: ['value', { get: (id: string) => ({ id }), filter: () => [] }],
    overlays: ['value', { add: () => '', remove: () => {} }],
    config: ['value', { dmnSimulation: { evaluateOn: 'input' } }],
    _parent: ['value', parent],
  }
  const injector = new Injector([diagramJs, DmnSimulationDecisionRequirementsDiagramModule] as never)
  injector.init()
  eventBus.fire('import.done')
  return { simulation: injector.get('dmnSimulation') as DmnSimulation, bridge: ModelerBridge.forParent(parent)! }
}

describe('the DRD module', () => {
  it("reads and sets the DRD's InputData through the dmnSimulation service, keyed by their ids", async () => {
    const { simulation, bridge } = await drdInjector()
    expect(simulation.getValues()).toEqual({ InputData_Age: '', InputData_Amount: '' })

    simulation.setValues({ InputData_Age: '25', InputData_Amount: '150' })
    expect(simulation.getValues()).toEqual({ InputData_Age: '25', InputData_Amount: '150' })
    expect(bridge.getTableReflection('Decision_Discount')).not.toBeNull()
  })
})
