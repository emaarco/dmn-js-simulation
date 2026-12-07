import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SimulationStore } from '../../src/simulation/SimulationStore'
import type { DecisionModel } from '../../src/domain/model'

function model(): DecisionModel {
  return {
    decisionId: 'd',
    decisionName: 'Dish',
    hitPolicy: 'FIRST',
    inputs: [
      { id: 'season', label: 'Season', expression: 'Season', typeRef: 'string', options: ['Fall', 'Winter'] },
      { id: 'guests', label: 'Guests', expression: 'Guests', typeRef: 'integer', options: [] },
    ],
    outputs: [{ id: 'o', name: 'Dish', label: 'Dish', typeRef: 'string', priorityValues: [] }],
    rules: [
      { id: 'r1', inputEntries: ['"Fall"', '-'], outputEntries: ['"Spareribs"'] },
      { id: 'r2', inputEntries: ['"Winter"', '<= 8'], outputEntries: ['"Roastbeef"'] },
      { id: 'r3', inputEntries: ['"Winter"', '> 8'], outputEntries: ['"Stew"'] },
    ],
  }
}

function store(evaluateOn: 'run' | 'input' = 'run'): SimulationStore {
  const simulationStore = new SimulationStore()
  simulationStore.setEvaluateOn(evaluateOn)
  simulationStore.setModel(model())
  return simulationStore
}

describe('SimulationStore values by input id', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('lists every input of the table by its id, empty ones as an empty string', () => {
    expect(new SimulationStore().getValuesById()).toEqual({})
    const simulationStore = store()
    simulationStore.setValue(0, 'Winter')
    expect(simulationStore.getValuesById()).toEqual({ season: 'Winter', guests: '' })
  })

  it('sets the given inputs, keeps the others and ignores unknown ids', () => {
    const simulationStore = store()
    simulationStore.setValue(0, 'Winter')
    simulationStore.setValuesById({ guests: '10', unknown: 'x' })
    expect(simulationStore.getValues()).toEqual(['Winter', '10'])
  })

  it('evaluates right away on input', () => {
    const simulationStore = store('input')
    simulationStore.setValuesById({ season: 'Winter', guests: 10 })
    expect(simulationStore.getResult()?.outputs).toEqual([{ Dish: 'Stew' }])
  })

  it('cancels an evaluation still waiting for the input to pause', () => {
    const simulationStore = store('input')
    simulationStore.setValue(0, 'Fall')
    simulationStore.setValuesById({ season: 'Winter', guests: '4' })
    const listener = vi.fn()
    simulationStore.subscribe(listener)
    vi.runAllTimers()
    expect(listener).not.toHaveBeenCalled()
    expect(simulationStore.getResult()?.outputs).toEqual([{ Dish: 'Roastbeef' }])
  })

  it('drops the previous run when evaluating on run, and evaluates on run()', () => {
    const simulationStore = store()
    simulationStore.setValue(0, 'Winter')
    simulationStore.run()
    simulationStore.setValuesById({ guests: '10' })
    expect(simulationStore.getResult()).toBeNull()
    simulationStore.run()
    expect(simulationStore.getResult()?.outputs).toEqual([{ Dish: 'Stew' }])
  })

  it('does nothing when no value changes', () => {
    const simulationStore = store('input')
    const listener = vi.fn()
    simulationStore.subscribe(listener)
    simulationStore.setValuesById({ season: '', guests: undefined })
    expect(listener).not.toHaveBeenCalled()
    expect(simulationStore.getResult()).toBeNull()
  })

  it('does nothing before a table is adopted', () => {
    const simulationStore = new SimulationStore()
    simulationStore.setEvaluateOn('input')
    simulationStore.setValuesById({ season: 'Winter' })
    expect(simulationStore.getValues()).toEqual([])
    expect(simulationStore.getResult()).toBeNull()
  })
})
