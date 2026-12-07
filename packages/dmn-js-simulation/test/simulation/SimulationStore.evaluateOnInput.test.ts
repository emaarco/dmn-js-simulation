import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SimulationStore } from '../../src/simulation/SimulationStore'
import { ModelerBridge } from '../../src/simulation/ModelerBridge'
import type { DecisionModel } from '../../src/domain/model'

function model(): DecisionModel {
  return {
    decisionId: 'd',
    decisionName: 'Dish',
    hitPolicy: 'FIRST',
    inputs: [{ id: 'i', label: 'Season', expression: 'Season', typeRef: 'string', options: ['Fall', 'Winter'] }],
    outputs: [{ id: 'o', name: 'Dish', label: 'Dish', typeRef: 'string', priorityValues: [] }],
    rules: [
      { id: 'r1', inputEntries: ['"Fall"'], outputEntries: ['"Spareribs"'] },
      { id: 'r2', inputEntries: ['"Winter"'], outputEntries: ['"Roastbeef"'] },
    ],
  }
}

/** The same table with the Winter rule's dish edited. */
function edited(): DecisionModel {
  const table = model()
  return { ...table, rules: [table.rules[0], { ...table.rules[1], outputEntries: ['"Stew"'] }] }
}

function inputStore(): SimulationStore {
  const store = new SimulationStore()
  store.setEvaluateOn('input')
  store.setModel(model())
  return store
}

describe('SimulationStore evaluating as you type', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('evaluates once the input pauses', () => {
    const store = inputStore()
    store.setValue(0, 'Winter')
    expect(store.getResult()).toBeNull()

    vi.runAllTimers()
    expect(store.getResult()?.outputs).toEqual([{ Dish: 'Roastbeef' }])
  })

  it('evaluates once for a burst of inputs, with the last value', () => {
    const store = inputStore()
    const listener = vi.fn()
    store.subscribe(listener)
    store.setValue(0, 'W')
    store.setValue(0, 'Wi')
    store.setValue(0, 'Fall')
    listener.mockClear()

    vi.runAllTimers()
    expect(listener).toHaveBeenCalledTimes(1)
    expect(store.getResult()?.outputs).toEqual([{ Dish: 'Spareribs' }])
  })

  it('keeps the last result while the input pauses', () => {
    const store = inputStore()
    store.setValue(0, 'Winter')
    vi.runAllTimers()
    store.setValue(0, 'Fall')
    expect(store.getResult()?.outputs).toEqual([{ Dish: 'Roastbeef' }])
  })

  it('drops a pending evaluation on reset', () => {
    const store = inputStore()
    store.setValue(0, 'Winter')
    store.reset()
    vi.runAllTimers()
    expect(store.getResult()).toBeNull()
  })

  it('does not evaluate a DRD run it reflects, so it keeps following the DRD', () => {
    const bridge = new ModelerBridge()
    const store = inputStore()
    store.connectBridge(bridge)
    const reflected = { matchedRuleIndices: [0], reportedRuleIndices: [0], outputs: [{ Dish: 'Spareribs' }] }
    bridge.publish({
      order: ['d'],
      results: { d: { decisionId: 'd', value: 'Spareribs', inputs: ['Fall'], table: reflected } },
    } as never)
    vi.runAllTimers()
    expect(store.getResult()).toBe(reflected)

    const next = { matchedRuleIndices: [1], reportedRuleIndices: [1], outputs: [{ Dish: 'Roastbeef' }] }
    bridge.publish({
      order: ['d'],
      results: { d: { decisionId: 'd', value: 'Roastbeef', inputs: ['Winter'], table: next } },
    } as never)
    expect(store.getResult()).toBe(next)
  })

  it('still drops the result on input when evaluating on run', () => {
    const store = new SimulationStore()
    store.setModel(model())
    store.setValue(0, 'Winter')
    store.run()
    store.setValue(0, 'Fall')
    vi.runAllTimers()
    expect(store.getResult()).toBeNull()
  })

  it('drops a pending evaluation when another table is adopted', () => {
    const store = inputStore()
    store.setValue(0, 'Winter')
    store.setModel({ ...model(), decisionId: 'other' })
    vi.runAllTimers()
    expect(store.getResult()).toBeNull()
  })

  it('evaluates the kept values again right away when the table is edited', () => {
    const store = inputStore()
    store.setValue(0, 'Winter')
    vi.runAllTimers()

    store.updateModel(edited())
    expect(store.getValues()).toEqual(['Winter'])
    expect(store.getResult()?.outputs).toEqual([{ Dish: 'Stew' }])
  })

  it('evaluates right away when the table is edited while the input pauses', () => {
    const store = inputStore()
    const listener = vi.fn()
    store.subscribe(listener)
    store.setValue(0, 'Winter')
    store.updateModel(edited())
    expect(store.getResult()?.outputs).toEqual([{ Dish: 'Stew' }])

    listener.mockClear()
    vi.runAllTimers()
    expect(listener).not.toHaveBeenCalled()
  })

  it('does not evaluate after an edit while nothing was evaluated', () => {
    const store = inputStore()
    store.updateModel(edited())
    expect(store.getResult()).toBeNull()
  })

  it('does not evaluate by itself when the table is opened again', () => {
    const store = inputStore()
    store.setValue(0, 'Winter')
    vi.runAllTimers()
    store.setModel(edited())
    expect(store.getValues()).toEqual(['Winter'])
    expect(store.getResult()).toBeNull()
  })

  it('evaluates an edited table itself instead of the DRD run it reflected, and follows the next DRD run', () => {
    const bridge = new ModelerBridge()
    const store = inputStore()
    store.connectBridge(bridge)
    const reflected = { matchedRuleIndices: [1], reportedRuleIndices: [1], outputs: [{ Dish: 'Roastbeef' }] }
    bridge.publish({
      order: ['d'],
      results: { d: { decisionId: 'd', value: 'Roastbeef', inputs: ['Winter'], table: reflected } },
    } as never)

    store.updateModel(edited())
    expect(store.getValues()).toEqual(['Winter'])
    expect(store.getResult()?.outputs).toEqual([{ Dish: 'Stew' }])

    const next = { matchedRuleIndices: [0], reportedRuleIndices: [0], outputs: [{ Dish: 'Spareribs' }] }
    bridge.publish({
      order: ['d'],
      results: { d: { decisionId: 'd', value: 'Spareribs', inputs: ['Fall'], table: next } },
    } as never)
    expect(store.getValues()).toEqual(['Fall'])
    expect(store.getResult()).toBe(next)
  })

  it('evaluates an edit of the decision id too', () => {
    const store = inputStore()
    store.setValue(0, 'Winter')
    vi.runAllTimers()
    store.updateModel({ ...edited(), decisionId: 'renamed' })
    expect(store.getResult()?.outputs).toEqual([{ Dish: 'Stew' }])
  })

  it('still drops the result after an edit when evaluating on run', () => {
    const store = new SimulationStore()
    store.setModel(model())
    store.setValue(0, 'Winter')
    store.run()
    store.updateModel(edited())
    vi.runAllTimers()
    expect(store.getValues()).toEqual(['Winter'])
    expect(store.getResult()).toBeNull()
  })

  it('drops a pending evaluation on request', () => {
    const store = inputStore()
    store.setValue(0, 'Winter')
    store.cancelPendingRun()
    vi.runAllTimers()
    expect(store.getResult()).toBeNull()
  })
})
