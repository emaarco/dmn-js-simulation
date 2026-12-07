// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import {
  DecisionResultOverlays,
  type BadgeOptions,
} from '../../src/integration/decisionRequirementsDiagram/DecisionResultOverlays'
import { DecisionRequirementsDiagramStore } from '../../src/simulation/DecisionRequirementsDiagramStore'
import type { DecisionModel, DecisionRequirementsDiagramModel } from '../../src/domain/model'

function table(outputs: string[], hitPolicy: DecisionModel['hitPolicy'], rules: string[][]): DecisionModel {
  return {
    decisionId: 'table',
    decisionName: 'table',
    hitPolicy,
    inputs: [{ id: 'in', label: 'Season', expression: 'season', typeRef: 'string', options: [] }],
    // '' stands for an output the DMN leaves unnamed: the reader then names it after its position.
    outputs: outputs.map((declaredName, index) => ({
      id: `out${index}`,
      name: declaredName || `Output ${index + 1}`,
      label: declaredName || `Output ${index + 1}`,
      ...(declaredName ? { declaredName } : {}),
      typeRef: 'string',
      priorityValues: [],
    })),
    rules: rules.map((outputEntries, index) => ({ id: `r${index}`, inputEntries: ['-'], outputEntries })),
  }
}

/** Dish (one output), Beverages (COLLECT), Menu (two outputs), Bike (one unnamed output) and Greeting (a literal expression), all fired. */
const model: DecisionRequirementsDiagramModel = {
  inputData: [{ id: 'Season', name: 'season', label: 'Season', typeRef: 'string' }],
  decisions: [
    {
      id: 'Dish',
      name: 'Dish',
      variableName: 'Dish',
      requiredDecisionIds: [],
      requiredInputIds: ['Season'],
      logic: { kind: 'decisionTable', model: table(['desiredDish'], 'UNIQUE', [['"Steak"']]) },
    },
    {
      id: 'Beverages',
      name: 'Beverages',
      variableName: 'Beverages',
      requiredDecisionIds: [],
      requiredInputIds: ['Season'],
      logic: { kind: 'decisionTable', model: table(['beverages'], 'COLLECT', [['"Water"'], ['"Juice"']]) },
    },
    {
      id: 'Menu',
      name: 'Menu',
      variableName: 'menu',
      requiredDecisionIds: [],
      requiredInputIds: ['Season'],
      logic: { kind: 'decisionTable', model: table(['starter', 'main'], 'UNIQUE', [['"Soup"', '"Stew"']]) },
    },
    {
      id: 'Bike',
      name: 'Bike',
      variableName: 'bike',
      requiredDecisionIds: [],
      requiredInputIds: ['Season'],
      logic: { kind: 'decisionTable', model: table([''], 'UNIQUE', [['"Gravel"']]) },
    },
    {
      id: 'Greeting',
      name: 'Greeting',
      variableName: 'greeting',
      requiredDecisionIds: [],
      requiredInputIds: ['Season'],
      logic: { kind: 'literalExpression', expression: '"Hello " + season' },
    },
  ],
}

function draw(badge?: BadgeOptions) {
  const store = new DecisionRequirementsDiagramStore(null)
  store.setModel(model)
  store.setValue('Season', 'Fall')
  store.run()
  const added: Array<{ id: string; position: { bottom: number; left: number }; html: HTMLElement }> = []
  const canvas = { getContainer: () => document.body, addMarker: () => {}, removeMarker: () => {} }
  const elementRegistry = { get: (id: string) => ({ id, width: 100 }), filter: () => [] }
  const overlays = {
    add: (element: { id: string }, _type: string, overlay: { position: any; html: HTMLElement }) =>
      String(added.push({ id: element.id, ...overlay })),
    remove: () => {},
  }
  new DecisionResultOverlays(canvas, elementRegistry, overlays, badge).show(store)
  return added
}

const texts = (added: ReturnType<typeof draw>) => added.map(({ id, html }) => [id, html.textContent])

describe('DecisionResultOverlays', () => {
  it('shows the value at the left edge by default', () => {
    const added = draw()
    expect(texts(added)).toEqual([
      ['Dish', 'Steak'],
      ['Beverages', '["Water","Juice"]'],
      ['Menu', '{"starter":"Soup","main":"Stew"}'],
      ['Bike', 'Gravel'],
      ['Greeting', 'Hello Fall'],
    ])
    expect(added.map(({ position, html }) => [position, html.className])).toEqual(
      added.map(() => [{ bottom: -6, left: 0 }, 'dmn-sim-badge']),
    )
  })

  it("names a badge by the table's single named output, else by the decision's variable", () => {
    expect(texts(draw({ label: 'named' }))).toEqual([
      ['Dish', 'desiredDish = "Steak"'],
      ['Beverages', 'beverages = ["Water","Juice"]'],
      ['Menu', 'menu = {"starter":"Soup","main":"Stew"}'],
      ['Bike', 'bike = "Gravel"'],
      ['Greeting', 'greeting = "Hello Fall"'],
    ])
  })

  it('centres a badge under its decision', () => {
    const [dish] = draw({ align: 'center' })
    expect(dish.position).toEqual({ bottom: -6, left: 50 })
    expect(dish.html.className).toBe('dmn-sim-badge dmn-sim-badge--center')
  })
})
