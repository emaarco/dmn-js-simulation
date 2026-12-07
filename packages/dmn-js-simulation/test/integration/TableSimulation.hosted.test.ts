// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TableSimulation } from '../../src/integration/table/TableSimulation'
import { DmnSimulation, type DmnSimulationConfig } from '../../src/integration/DmnSimulation'
import { SimulationStore } from '../../src/simulation/SimulationStore'
import type { DecisionModel } from '../../src/domain/model'
import { fakeEventBus } from '../support/fakeEventBus'

const model: DecisionModel = {
  decisionId: 'd',
  decisionName: 'Dish',
  hitPolicy: 'FIRST',
  inputs: [{ id: 'i', label: 'Season', expression: 'Season', typeRef: 'string', options: [] }],
  outputs: [{ id: 'o', name: 'Dish', label: 'Dish', typeRef: 'string', priorityValues: [] }],
  rules: [{ id: 'r1', inputEntries: ['-'], outputEntries: ['"Stew"'] }],
}

function mountTable(config: DmnSimulationConfig) {
  const eventBus = fakeEventBus()
  const store = new SimulationStore()
  store.setModel(model)
  const services: Record<string, unknown> = { _parent: {}, eventBus, simulationStore: store }
  const injector = { get: (name: string) => services[name] ?? null }
  const simulation = new DmnSimulation(eventBus as never, injector as never, config)
  services.dmnSimulation = simulation
  const slots: string[] = []
  const components = { onGetComponent: (slot: string) => slots.push(slot) }
  new TableSimulation(
    eventBus as never,
    { getRoot: () => null } as never,
    { getContainer: () => document.createElement('div') } as never,
    components as never,
    store,
    injector as never,
    simulation,
    config,
  )
  return { eventBus, store, slots, simulation }
}

function hostContainer() {
  const container = document.body.appendChild(document.createElement('div'))
  container.innerHTML = '<span class="host-own">Simulate</span>'
  return container
}

describe('TableSimulation in a host container', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('keeps the slot above the table without a container', () => {
    expect(mountTable({}).slots).toEqual(['table.before'])
  })

  it('renders the form into the container while the table is attached', () => {
    const container = hostContainer()
    const { eventBus, slots } = mountTable({ container })
    expect(slots).toEqual([])
    expect(container.querySelector('.dmn-sim')).toBeNull()

    eventBus.fire('attach')
    expect(container.querySelector('.dmn-sim.dmn-sim--hosted')).not.toBeNull()
    expect(container.querySelector('.host-own')).not.toBeNull()

    eventBus.fire('detach')
    expect(container.querySelector('.dmn-sim')).toBeNull()
    expect(container.innerHTML).toBe('<span class="host-own">Simulate</span>')
  })

  it('asks a container function for the decision table view on every attach', () => {
    const container = hostContainer()
    const pick = vi.fn(() => container)
    const { eventBus } = mountTable({ container: pick })
    eventBus.fire('attach')
    eventBus.fire('detach')
    eventBus.fire('attach')
    expect(pick.mock.calls).toEqual([['decisionTable'], ['decisionTable']])
    expect(container.querySelectorAll('.dmn-sim')).toHaveLength(1)
  })

  it('renders nothing when the container function has no element', () => {
    const { eventBus } = mountTable({ container: () => null })
    expect(() => eventBus.fire('attach')).not.toThrow()
  })

  it('lays inputs, result and reset out in one row when inline', () => {
    const container = hostContainer()
    const { eventBus, store } = mountTable({ container, layout: 'inline' })
    eventBus.fire('attach')
    store.run()
    const form = container.querySelector('.dmn-sim.dmn-sim--inline')!
    expect(form).not.toBeNull()
    const order = Array.from(form.querySelectorAll('.dmn-sim-field, .dmn-sim-run, .dmn-sim-result, .dmn-sim-reset'))
    expect(order.map(element => element.className.split(' ')[0])).toEqual([
      'dmn-sim-field',
      'dmn-sim-run',
      'dmn-sim-result',
      'dmn-sim-reset',
    ])
  })

  it('renders Reset as an icon in the container when asked', () => {
    const container = hostContainer()
    const { eventBus } = mountTable({ container, resetButton: 'icon' })
    eventBus.fire('attach')
    expect(container.querySelector('.dmn-sim .dmn-sim-reset.dmn-sim-reset--icon')).not.toBeNull()
  })

  it('removes the form when the viewer is destroyed', () => {
    const container = hostContainer()
    const { eventBus } = mountTable({ container })
    eventBus.fire('attach')
    eventBus.fire('diagram.destroy')
    expect(container.querySelector('.dmn-sim')).toBeNull()
  })

  it('evaluates as the user types when configured so', () => {
    vi.useFakeTimers()
    try {
      const { store } = mountTable({ evaluateOn: 'input' })
      store.setValue(0, 'Fall')
      vi.runAllTimers()
      expect(store.getResult()).not.toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('leaves the container as it was while the simulation is off', () => {
    const container = hostContainer()
    const original = container.innerHTML
    const { eventBus, simulation } = mountTable({ container })
    eventBus.fire('attach')

    simulation.toggle(false)
    const whileOff = container.innerHTML
    simulation.toggle(true)

    expect(whileOff).toBe(original)
    expect(container.querySelectorAll('.dmn-sim')).toHaveLength(1)
  })

  it('appends nothing when the table attaches while the simulation is off', () => {
    const container = hostContainer()
    const original = container.innerHTML
    const { eventBus } = mountTable({ container, active: false })

    eventBus.fire('attach')

    expect(container.innerHTML).toBe(original)
  })

  it.each([
    ['the viewer is destroyed', (table: ReturnType<typeof mountTable>) => table.eventBus.fire('diagram.destroy')],
    ['the simulation is switched off', (table: ReturnType<typeof mountTable>) => table.simulation.toggle(false)],
  ])('drops a pending evaluation when %s', (_, stop) => {
    vi.useFakeTimers()
    try {
      const table = mountTable({ evaluateOn: 'input' })
      table.store.setValue(0, 'Fall')
      stop(table)
      vi.runAllTimers()
      expect(table.store.getResult()).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})
