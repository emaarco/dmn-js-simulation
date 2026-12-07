import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { DmnModdle } from 'dmn-moddle'
import { DmnModdleReader } from '../../src/adapter/DmnModdleReader'
import type { ModdleElement } from '../../src/adapter/utils/moddle'
import { DecisionRequirementsDiagramStore } from '../../src/simulation/DecisionRequirementsDiagramStore'
import { ModelerBridge } from '../../src/simulation/ModelerBridge'
import type { DecisionRequirementsDiagramModel } from '../../src/domain/model'

async function discountModel(): Promise<DecisionRequirementsDiagramModel> {
  const xml = readFileSync(resolve(process.cwd(), 'test/fixtures/chaining/discount.dmn'), 'utf-8')
  const { rootElement } = await new DmnModdle().fromXML(xml)
  return new DmnModdleReader().readDecisionRequirementsDiagram(rootElement as ModdleElement)
}

function singleDecisionModel(): DecisionRequirementsDiagramModel {
  return {
    inputData: [{ id: 'In', name: 'In', label: 'In', typeRef: 'integer' }],
    decisions: [
      {
        id: 'A',
        name: 'A',
        variableName: 'A',
        requiredDecisionIds: [],
        requiredInputIds: ['In'],
        logic: { kind: 'literalExpression', expression: 'In' },
      },
    ],
  }
}

describe('DecisionRequirementsDiagramStore', () => {
  it('is simulatable once the graph has a decision and some input data', async () => {
    const store = new DecisionRequirementsDiagramStore(null)
    expect(store.isSimulatable()).toBe(false)
    store.setModel({ ...singleDecisionModel(), inputData: [] })
    expect(store.isSimulatable()).toBe(false)
    store.setModel({ ...singleDecisionModel(), decisions: [] })
    expect(store.isSimulatable()).toBe(false)
    store.setModel(singleDecisionModel())
    expect(store.isSimulatable()).toBe(true)
    store.setModel(await discountModel())
    expect(store.isSimulatable()).toBe(true)
  })

  it('evaluates a lone decision on run', () => {
    const store = new DecisionRequirementsDiagramStore(null)
    store.setModel(singleDecisionModel())
    store.setValue('In', '7')
    store.run()
    expect(store.firedDecisionIds()).toEqual(['A'])
    expect(store.getResult()?.results.A.value).toBe(7)
  })

  it('reports every decision that fired on run', async () => {
    const store = new DecisionRequirementsDiagramStore(null)
    store.setModel(await discountModel())
    store.setValue('InputData_Age', '25')
    store.setValue('InputData_Amount', '150')
    store.run()
    expect(store.firedDecisionIds()).toEqual(['Decision_Level', 'Decision_Discount'])
    expect(store.getResult()?.results.Decision_Discount.value).toBe(5)
  })

  it('does not report a decision table without a matching rule as fired', async () => {
    const store = new DecisionRequirementsDiagramStore(null)
    store.setModel(await discountModel())
    store.run()
    expect(store.firedDecisionIds()).not.toContain('Decision_Level')
  })

  it('publishes a run to the bridge and clears it on reset', async () => {
    const bridge = new ModelerBridge()
    const store = new DecisionRequirementsDiagramStore(bridge)
    store.setModel(await discountModel())
    store.setValue('InputData_Age', '40')
    store.setValue('InputData_Amount', '150')
    store.run()
    expect(bridge.getTableReflection('Decision_Discount')?.inputs).toEqual(['senior', 150])

    store.reset()
    expect(bridge.getTableReflection('Decision_Discount')).toBeNull()
    expect(store.getValues()).toEqual({})
    expect(store.firedDecisionIds()).toEqual([])
  })

  it('drops the result and the bridge reflection when the model changes', async () => {
    const bridge = new ModelerBridge()
    const store = new DecisionRequirementsDiagramStore(bridge)
    store.setModel(await discountModel())
    store.run()
    store.setModel(await discountModel())
    expect(store.getResult()).toBeNull()
    expect(bridge.getTableReflection('Decision_Level')).toBeNull()
  })

  it('keeps the run when an edit leaves the graph unchanged', async () => {
    const bridge = new ModelerBridge()
    const store = new DecisionRequirementsDiagramStore(bridge)
    store.setModel(await discountModel())
    store.setValue('InputData_Age', '25')
    store.setValue('InputData_Amount', '150')
    store.run()
    store.updateModel(await discountModel())
    expect(store.firedDecisionIds()).toEqual(['Decision_Level', 'Decision_Discount'])
    expect(bridge.getTableReflection('Decision_Discount')).not.toBeNull()
  })

  it('keeps the values of InputData that survive an edit and drops those of deleted ones', async () => {
    const store = new DecisionRequirementsDiagramStore(null)
    const model = await discountModel()
    store.setModel(model)
    store.setValue('InputData_Age', '25')
    store.setValue('InputData_Amount', '150')
    store.updateModel({ ...model, inputData: model.inputData.filter(input => input.id !== 'InputData_Amount') })
    expect(store.getValues()).toEqual({ InputData_Age: '25' })
  })

  it('notifies subscribers on every change', async () => {
    const store = new DecisionRequirementsDiagramStore(null)
    const listener = vi.fn()
    store.subscribe(listener)
    store.setModel(await discountModel())
    store.setValue('InputData_Age', '25')
    store.run()
    expect(listener).toHaveBeenCalledTimes(3)
  })

  describe('evaluating as you type', () => {
    it('runs and publishes once the input pauses', async () => {
      vi.useFakeTimers()
      try {
        const bridge = new ModelerBridge()
        const store = new DecisionRequirementsDiagramStore(bridge)
        store.setEvaluateOn('input')
        store.setModel(await discountModel())
        store.setValue('InputData_Age', '25')
        store.setValue('InputData_Amount', '150')
        expect(store.getResult()).toBeNull()

        vi.runAllTimers()
        expect(store.firedDecisionIds()).toEqual(['Decision_Level', 'Decision_Discount'])
        expect(bridge.getTableReflection('Decision_Discount')).not.toBeNull()
      } finally {
        vi.useRealTimers()
      }
    })

    it('drops a pending run on reset', async () => {
      vi.useFakeTimers()
      try {
        const store = new DecisionRequirementsDiagramStore(null)
        store.setEvaluateOn('input')
        store.setModel(await discountModel())
        store.setValue('InputData_Age', '25')
        store.reset()
        vi.runAllTimers()
        expect(store.getResult()).toBeNull()
      } finally {
        vi.useRealTimers()
      }
    })

    it.each([
      [
        'another file is opened',
        (store: DecisionRequirementsDiagramStore, model: DecisionRequirementsDiagramModel) => store.setModel(model),
      ],
      ['asked to', (store: DecisionRequirementsDiagramStore) => store.cancelPendingRun()],
    ])('drops a pending run when %s', async (_, stop) => {
      vi.useFakeTimers()
      try {
        const store = new DecisionRequirementsDiagramStore(null)
        store.setEvaluateOn('input')
        const model = await discountModel()
        store.setModel(model)
        store.setValue('InputData_Age', '25')
        stop(store, model)
        vi.runAllTimers()
        expect(store.getResult()).toBeNull()
      } finally {
        vi.useRealTimers()
      }
    })

    it('runs the kept values again right away when the graph is edited, and publishes the run', () => {
      const bridge = new ModelerBridge()
      const store = new DecisionRequirementsDiagramStore(bridge)
      store.setEvaluateOn('input')
      store.setModel(singleDecisionModel())
      store.setValue('In', '7')
      store.run()

      const listener = vi.fn()
      bridge.subscribe(listener)
      store.updateModel(renamed(singleDecisionModel()))
      expect(store.getResult()?.results.A.value).toBe(7)
      expect(store.firedDecisionIds()).toEqual(['A'])
      expect(listener).toHaveBeenCalled()
    })

    it('runs right away when the graph is edited while the input pauses', () => {
      vi.useFakeTimers()
      try {
        const store = new DecisionRequirementsDiagramStore(null)
        store.setEvaluateOn('input')
        store.setModel(singleDecisionModel())
        store.setValue('In', '7')
        store.updateModel(renamed(singleDecisionModel()))
        expect(store.getResult()?.results.A.value).toBe(7)
      } finally {
        vi.useRealTimers()
      }
    })

    it('does not run after an edit while nothing was evaluated', () => {
      const store = new DecisionRequirementsDiagramStore(null)
      store.setEvaluateOn('input')
      store.setModel(singleDecisionModel())
      store.updateModel(renamed(singleDecisionModel()))
      expect(store.getResult()).toBeNull()
    })
  })

  it('drops the last run after an edit when evaluating on run', () => {
    const store = new DecisionRequirementsDiagramStore(null)
    store.setModel(singleDecisionModel())
    store.setValue('In', '7')
    store.run()
    store.updateModel(renamed(singleDecisionModel()))
    expect(store.getResult()).toBeNull()
    expect(store.getValues()).toEqual({ In: '7' })
  })

  describe('values by id', () => {
    it('lists every InputData, empty ones as an empty string', async () => {
      const store = new DecisionRequirementsDiagramStore(null)
      expect(store.getValuesById()).toEqual({})
      store.setModel(await discountModel())
      store.setValue('InputData_Age', '25')
      expect(store.getValuesById()).toEqual({ InputData_Age: '25', InputData_Amount: '' })
    })

    it('sets the given InputData, keeps the others and ignores unknown ids', async () => {
      const store = new DecisionRequirementsDiagramStore(null)
      store.setModel(await discountModel())
      store.setValue('InputData_Age', '25')
      store.setValuesById({ InputData_Amount: '150', Unknown: 'x' })
      expect(store.getValuesById()).toEqual({ InputData_Age: '25', InputData_Amount: '150' })
    })

    it('runs right away and publishes on input', async () => {
      const bridge = new ModelerBridge()
      const store = new DecisionRequirementsDiagramStore(bridge)
      store.setEvaluateOn('input')
      store.setModel(await discountModel())
      store.setValuesById({ InputData_Age: '25', InputData_Amount: '150' })
      expect(store.firedDecisionIds()).toEqual(['Decision_Level', 'Decision_Discount'])
      expect(bridge.getTableReflection('Decision_Discount')).not.toBeNull()
    })

    it('keeps the last run until the next one when evaluating on run', () => {
      const store = new DecisionRequirementsDiagramStore(null)
      store.setModel(singleDecisionModel())
      store.setValue('In', '7')
      store.run()
      store.setValuesById({ In: '8' })
      expect(store.getResult()?.results.A.value).toBe(7)
      store.run()
      expect(store.getResult()?.results.A.value).toBe(8)
    })

    it('does nothing when no value changes', () => {
      const store = new DecisionRequirementsDiagramStore(null)
      store.setEvaluateOn('input')
      store.setModel(singleDecisionModel())
      const listener = vi.fn()
      store.subscribe(listener)
      store.setValuesById({ In: '' })
      expect(listener).not.toHaveBeenCalled()
      expect(store.getResult()).toBeNull()
    })
  })
})

/** The same graph with its decision renamed: an edit that changes the model but keeps every input. */
function renamed(model: DecisionRequirementsDiagramModel): DecisionRequirementsDiagramModel {
  return { ...model, decisions: model.decisions.map(decision => ({ ...decision, name: `${decision.name} (edited)` })) }
}
