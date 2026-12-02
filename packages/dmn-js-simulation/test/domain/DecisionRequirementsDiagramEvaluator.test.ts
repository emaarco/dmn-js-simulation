import { describe, it, expect } from 'vitest'
import { DecisionRequirementsDiagramEvaluator } from '../../src/domain/DecisionRequirementsDiagramEvaluator'
import type { DecisionRequirementsDiagramModel } from '../../src/domain/model'

/** Two literal-expression decisions: B depends on A depends on Age. */
function linearModel(): DecisionRequirementsDiagramModel {
  return {
    inputData: [{ id: 'InputData_Age', name: 'Age', label: 'Age', typeRef: 'integer' }],
    decisions: [
      // Declared out of order on purpose to exercise the topological sort.
      {
        id: 'B',
        name: 'B',
        variableName: 'B',
        requiredDecisionIds: ['A'],
        requiredInputIds: [],
        logic: { kind: 'literalExpression', expression: 'A + 1' },
      },
      {
        id: 'A',
        name: 'A',
        variableName: 'A',
        requiredDecisionIds: [],
        requiredInputIds: ['InputData_Age'],
        logic: { kind: 'literalExpression', expression: 'Age * 2' },
      },
    ],
  }
}

describe('DecisionRequirementsDiagramEvaluator', () => {
  it('evaluates decisions in dependency order and threads results downstream', () => {
    const result = new DecisionRequirementsDiagramEvaluator(linearModel()).evaluate({ InputData_Age: 10 })
    expect(result.order).toEqual(['A', 'B'])
    expect(result.results.A.value).toBe(20) // Age * 2
    expect(result.results.B.value).toBe(21) // A + 1
  })

  it('coerces raw string input values by their typeRef', () => {
    const result = new DecisionRequirementsDiagramEvaluator(linearModel()).evaluate({ InputData_Age: '5' })
    expect(result.results.A.value).toBe(10)
    expect(result.results.B.value).toBe(11)
  })

  it('passes an empty input data as null into a dependent decision table', () => {
    const model: DecisionRequirementsDiagramModel = {
      inputData: [{ id: 'InputData_Age', name: 'Age', label: 'Age', typeRef: 'integer' }],
      decisions: [
        {
          id: 'Group',
          name: 'Group',
          variableName: 'Group',
          requiredDecisionIds: [],
          requiredInputIds: ['InputData_Age'],
          logic: {
            kind: 'decisionTable',
            model: {
              decisionId: 'Group',
              decisionName: 'Group',
              hitPolicy: 'FIRST',
              inputs: [{ id: 'i', label: 'Age', expression: 'Age', typeRef: 'integer', options: [] }],
              outputs: [{ id: 'o', name: 'Group', label: 'Group', typeRef: 'string', priorityValues: [] }],
              rules: [
                { id: 'r1', inputEntries: ['>= 18'], outputEntries: ['"adult"'] },
                { id: 'r2', inputEntries: ['null'], outputEntries: ['"unknown"'] },
              ],
            },
          },
        },
      ],
    }
    const result = new DecisionRequirementsDiagramEvaluator(model).evaluate({ InputData_Age: '' })
    expect(result.results.Group.skipped).toBeUndefined()
    expect(result.results.Group.table?.matchedRuleIndices).toEqual([1])
    expect(result.results.Group.value).toBe('unknown')
  })

  it('marks decisions in a cycle as skipped instead of looping', () => {
    const cyclic: DecisionRequirementsDiagramModel = {
      inputData: [],
      decisions: [
        {
          id: 'X',
          name: 'X',
          variableName: 'X',
          requiredDecisionIds: ['Y'],
          requiredInputIds: [],
          logic: { kind: 'literalExpression', expression: 'Y' },
        },
        {
          id: 'Y',
          name: 'Y',
          variableName: 'Y',
          requiredDecisionIds: ['X'],
          requiredInputIds: [],
          logic: { kind: 'literalExpression', expression: 'X' },
        },
      ],
    }
    const result = new DecisionRequirementsDiagramEvaluator(cyclic).evaluate({})
    expect(result.order).toEqual([])
    expect(result.results.X.skipped).toBe(true)
    expect(result.results.Y.skipped).toBe(true)
  })

  it('propagates skip to a decision that requires a decision with no logic', () => {
    const model: DecisionRequirementsDiagramModel = {
      inputData: [],
      decisions: [
        // A has no decision logic — it is skipped and never binds `A`.
        {
          id: 'A',
          name: 'A',
          variableName: 'A',
          requiredDecisionIds: [],
          requiredInputIds: [],
          logic: { kind: 'none' },
        },
        // B requires A, so it must be skipped too rather than evaluate `A + 1`
        // against a missing (null) `A`.
        {
          id: 'B',
          name: 'B',
          variableName: 'B',
          requiredDecisionIds: ['A'],
          requiredInputIds: [],
          logic: { kind: 'literalExpression', expression: 'A + 1' },
        },
      ],
    }
    const result = new DecisionRequirementsDiagramEvaluator(model).evaluate({})
    expect(result.results.A.skipped).toBe(true)
    expect(result.results.B.skipped).toBe(true)
    expect(result.results.B.value).toBeNull()
  })

  it('ignores requirements that point outside the graph', () => {
    const model: DecisionRequirementsDiagramModel = {
      inputData: [],
      decisions: [
        {
          id: 'A',
          name: 'A',
          variableName: 'A',
          requiredDecisionIds: ['External'],
          requiredInputIds: [],
          logic: { kind: 'literalExpression', expression: '1 + 1' },
        },
      ],
    }
    const result = new DecisionRequirementsDiagramEvaluator(model).evaluate({})
    expect(result.order).toEqual(['A'])
    expect(result.results.A.value).toBe(2)
  })
  it('feeds an upstream context into a downstream table without stringifying it', () => {
    const model: DecisionRequirementsDiagramModel = {
      inputData: [],
      decisions: [
        {
          id: 'Customer',
          name: 'Customer',
          variableName: 'Customer',
          requiredDecisionIds: [],
          requiredInputIds: [],
          logic: { kind: 'literalExpression', expression: '{ tier: "gold" }' },
        },
        {
          id: 'Tier',
          name: 'Tier',
          variableName: 'Tier',
          requiredDecisionIds: ['Customer'],
          requiredInputIds: [],
          logic: {
            kind: 'decisionTable',
            model: {
              decisionId: 'Tier',
              decisionName: 'Tier',
              hitPolicy: 'FIRST',
              inputs: [{ id: 'i', label: 'Customer', expression: 'Customer', typeRef: 'string', options: [] }],
              outputs: [{ id: 'o', name: 'Tier', label: 'Tier', typeRef: 'string', priorityValues: [] }],
              rules: [{ id: 'r', inputEntries: ['-'], outputEntries: ['Customer.tier'] }],
            },
          },
        },
      ],
    }
    const result = new DecisionRequirementsDiagramEvaluator(model).evaluate({})
    expect(result.results.Tier.value).toBe('gold')
  })

  it('reads an untyped input data by the type of the column that uses it', () => {
    const model = ageGroupModel('Any')
    const result = new DecisionRequirementsDiagramEvaluator(model).evaluate({ InputData_Age: '25' })
    expect(result.results.Group.value).toBe('adult')
    expect(result.results.Group.inputs).toEqual(['25'])
  })

  it('compares an input data that does not read as the column type as missing, and reports it as entered', () => {
    const model = ageGroupModel('Any')
    const result = new DecisionRequirementsDiagramEvaluator(model).evaluate({ InputData_Age: 'abc' })
    expect(result.results.Group.value).toBe('minor')
    expect(result.results.Group.inputs).toEqual(['abc'])
  })

  it('reports a column whose expression yields nothing as null', () => {
    const model = ageGroupModel('integer')
    const result = new DecisionRequirementsDiagramEvaluator(model).evaluate({})
    expect(result.results.Group.inputs).toEqual([null])
  })
})

/** One table reading the input data `Age`, typed `inputDataTypeRef`, through an integer column. */
function ageGroupModel(inputDataTypeRef: string): DecisionRequirementsDiagramModel {
  return {
    inputData: [{ id: 'InputData_Age', name: 'Age', label: 'Age', typeRef: inputDataTypeRef }],
    decisions: [
      {
        id: 'Group',
        name: 'Group',
        variableName: 'Group',
        requiredDecisionIds: [],
        requiredInputIds: ['InputData_Age'],
        logic: {
          kind: 'decisionTable',
          model: {
            decisionId: 'Group',
            decisionName: 'Group',
            hitPolicy: 'FIRST',
            inputs: [{ id: 'i', label: 'Age', expression: 'Age', typeRef: 'integer', options: [] }],
            outputs: [{ id: 'o', name: 'Group', label: 'Group', typeRef: 'string', priorityValues: [] }],
            rules: [
              { id: 'r1', inputEntries: ['>= 18'], outputEntries: ['"adult"'] },
              { id: 'r2', inputEntries: ['-'], outputEntries: ['"minor"'] },
            ],
          },
        },
      },
    ],
  }
}
