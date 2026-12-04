// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { TableSimulation } from '../../src/integration/table/TableSimulation'
import { ModelerBridge } from '../../src/simulation/ModelerBridge'
import { SimulationStore } from '../../src/simulation/SimulationStore'
import type { DecisionModel } from '../../src/domain/model'
import { DmnSimulation } from '../../src/integration/DmnSimulation'
import { fakeEventBus } from '../support/fakeEventBus'

/** Minimal single-input model whose decisionId matches the reflected result. */
function model(): DecisionModel {
  return {
    decisionId: 'd',
    decisionName: 'Dish',
    hitPolicy: 'FIRST',
    inputs: [{ id: 'i', label: 'Season', expression: 'Season', typeRef: 'string', options: [] }],
    outputs: [{ id: 'o', name: 'Dish', label: 'Dish', typeRef: 'string', priorityValues: [] }],
    rules: [{ id: 'r1', inputEntries: ['"Winter"'], outputEntries: ['"Roastbeef"'] }],
  }
}

function makeTable(parent: object, store: SimulationStore, container = document.createElement('div')) {
  const eventBus = fakeEventBus()
  const injector = { get: <T>(name: string) => (name === '_parent' ? (parent as unknown as T) : null) }
  const renderer = { getContainer: () => container }
  const sheet = { getRoot: () => ({ businessObject: undefined }) }
  const components = { onGetComponent: () => undefined }
  const simulation = new DmnSimulation(eventBus as never, injector as never)
  const table = new TableSimulation(
    eventBus as never,
    sheet as never,
    renderer as never,
    components as never,
    store,
    injector as never,
    simulation,
  )
  return { table, eventBus, simulation }
}

const drdResult = {
  order: ['d'],
  results: {
    d: {
      decisionId: 'd',
      value: 'Roastbeef',
      inputs: ['Winter'],
      table: { matchedRuleIndices: [1], reportedRuleIndices: [1], outputs: [{ Dish: 'Roastbeef' }] },
    },
  },
}

describe('TableSimulation lifecycle', () => {
  it('unsubscribes from the shared bridge on destroy (no listener leak)', () => {
    const parent = {} // one Manager → one shared bridge
    const bridge = ModelerBridge.forParent(parent)!

    const deadStore = new SimulationStore()
    deadStore.setModel(model())
    const { eventBus: deadBus } = makeTable(parent, deadStore)

    const liveStore = new SimulationStore()
    liveStore.setModel(model())
    makeTable(parent, liveStore)

    // Tear down the first table; the second stays alive.
    deadBus.fire('diagram.destroy')

    // A DRD run reflects to every *live* listener only.
    bridge.publish(drdResult as never)

    expect(deadStore.getResult()).toBeNull() // destroyed → listener removed
    expect(liveStore.getResult()).not.toBeNull() // alive → still reflected
  })

  it('clears a reflected result when the bridge is cleared', () => {
    const parent = {}
    const bridge = ModelerBridge.forParent(parent)!
    const store = new SimulationStore()
    store.setModel(model())
    makeTable(parent, store)

    bridge.publish(drdResult as never)
    expect(store.getResult()).not.toBeNull()

    bridge.clear()
    expect(store.getResult()).toBeNull() // sticky-result bug fixed
  })

  it('hides the rule highlight while the simulation is off and keeps the inputs', () => {
    const container = document.createElement('div')
    container.innerHTML = '<table><tbody><tr><td data-row-id="r1">1</td></tr></tbody></table>'
    const store = new SimulationStore()
    store.setModel(model())
    const { simulation } = makeTable({}, store, container)
    store.setValue(0, 'Winter')
    store.run()
    const row = container.querySelector('tr')!
    expect(row.className).toBe('dmn-sim-match')

    simulation.toggle(false)
    expect(row.className).toBe('')
    expect(store.getValues()).toEqual(['Winter'])

    simulation.toggle(true)
    expect(row.className).toBe('dmn-sim-match')
  })
})
