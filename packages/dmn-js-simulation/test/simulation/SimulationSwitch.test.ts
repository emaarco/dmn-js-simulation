import { describe, expect, it, vi } from 'vitest'
import { SimulationSwitch } from '../../src/simulation/SimulationSwitch'

describe('SimulationSwitch', () => {
  it('starts in the state the first view adopts', () => {
    const simulationSwitch = new SimulationSwitch()
    simulationSwitch.adopt(false)
    simulationSwitch.adopt(true)
    expect(simulationSwitch.isActive()).toBe(false)
  })

  it('is on before any view adopts a state', () => {
    expect(new SimulationSwitch().isActive()).toBe(true)
  })

  it('notifies only when the state changes', () => {
    const simulationSwitch = new SimulationSwitch()
    simulationSwitch.adopt(true)
    const listener = vi.fn()
    simulationSwitch.subscribe(listener)

    simulationSwitch.set(true)
    expect(listener).not.toHaveBeenCalled()

    simulationSwitch.set(false)
    expect(listener).toHaveBeenCalledTimes(1)
    expect(simulationSwitch.isActive()).toBe(false)
  })

  it('keeps a state set before any view adopts one', () => {
    const simulationSwitch = new SimulationSwitch()
    simulationSwitch.set(false)
    simulationSwitch.adopt(true)
    expect(simulationSwitch.isActive()).toBe(false)
  })
})
