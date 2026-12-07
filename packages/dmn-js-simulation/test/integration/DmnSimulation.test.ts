import { describe, expect, it, vi } from 'vitest'
import { DmnSimulation } from '../../src/integration/DmnSimulation'
import type { SimulationInputs } from '../../src/simulation/SimulationInputs'
import { fakeEventBus } from '../support/fakeEventBus'

function view(parent: object | null, config?: { active?: boolean }, inputs: SimulationInputs | null = null) {
  const eventBus = fakeEventBus()
  const fired: unknown[] = []
  eventBus.on('dmnSimulation.toggle', event => fired.push(event))
  const services: Record<string, unknown> = { _parent: parent, dmnSimulationInputs: inputs }
  const injector = { get: (name: string) => services[name] ?? null }
  const simulation = new DmnSimulation(eventBus as never, injector as never, config)
  return { simulation, eventBus, fired }
}

describe('DmnSimulation', () => {
  it('is on by default', () => {
    expect(view({}).simulation.isActive()).toBe(true)
  })

  it('starts off when configured so', () => {
    expect(view({}, { active: false }).simulation.isActive()).toBe(false)
  })

  it('flips on toggle and announces the new state', () => {
    const { simulation, fired } = view({})
    simulation.toggle()
    expect(simulation.isActive()).toBe(false)
    simulation.toggle(true)
    expect(simulation.isActive()).toBe(true)
    expect(fired).toEqual([{ active: false }, { active: true }])
  })

  it('announces nothing when the state does not change', () => {
    const { simulation, fired } = view({})
    simulation.toggle(true)
    expect(fired).toEqual([])
  })

  it('shares the state between the views of one modeler', () => {
    const parent = {}
    const drd = view(parent, { active: false })
    const table = view(parent)
    expect(table.simulation.isActive()).toBe(false)

    drd.simulation.toggle()
    expect(table.simulation.isActive()).toBe(true)
    expect(table.fired).toEqual([{ active: true }])
  })

  it('is available by default, as every decision table is', () => {
    expect(view({}).simulation.isAvailable()).toBe(true)
  })

  it('follows the availability its view announces', () => {
    const { simulation, eventBus } = view({})
    eventBus.fire('dmnSimulation.availability', { available: false })
    expect(simulation.isAvailable()).toBe(false)
    eventBus.fire('dmnSimulation.availability', { available: true })
    expect(simulation.isAvailable()).toBe(true)
  })

  it('works in a viewer without a modeler', () => {
    const { simulation } = view(null, { active: false })
    simulation.toggle()
    expect(simulation.isActive()).toBe(true)
  })

  it("reads, sets and runs the view's inputs", () => {
    const inputs = { getValuesById: vi.fn(() => ({ season: 'Winter' })), setValuesById: vi.fn(), run: vi.fn() }
    const { simulation } = view({}, undefined, inputs)
    expect(simulation.getValues()).toEqual({ season: 'Winter' })
    simulation.setValues({ season: 'Fall' })
    expect(inputs.setValuesById).toHaveBeenCalledWith({ season: 'Fall' })
    simulation.run()
    expect(inputs.run).toHaveBeenCalledOnce()
  })

  it('has no values and ignores them in a view without inputs', () => {
    const { simulation } = view({})
    expect(simulation.getValues()).toEqual({})
    expect(() => {
      simulation.setValues({ season: 'Fall' })
      simulation.run()
    }).not.toThrow()
  })

  it('stops announcing once its viewer is destroyed', () => {
    const parent = {}
    const destroyed = view(parent)
    const other = view(parent)
    destroyed.eventBus.fire('diagram.destroy')
    other.simulation.toggle()
    expect(destroyed.fired).toEqual([])
  })
})
