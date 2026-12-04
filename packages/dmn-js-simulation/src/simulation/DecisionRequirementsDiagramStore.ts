/**
 * Framework-free simulation state for a whole DRD: the graph model, the values
 * entered per InputData id and the last run. A run is published to the shared
 * `ModelerBridge` so drilled-in decision tables can reflect it. It knows
 * nothing about diagram-js or the DOM.
 */

import type { DecisionRequirementsDiagramModel, RawValue } from '../domain/model'
import type { DecisionRequirementsDiagramEvaluationResult } from '../domain/results'
import { DecisionRequirementsDiagramEvaluator } from '../domain/DecisionRequirementsDiagramEvaluator'
import { InputDebounce, type EvaluateOn } from './InputDebounce'
import type { ModelerBridge } from './ModelerBridge'
import { Observable } from './Observable'

export class DecisionRequirementsDiagramStore extends Observable {
  private model: DecisionRequirementsDiagramModel | null = null
  private values: Record<string, RawValue> = {}
  private result: DecisionRequirementsDiagramEvaluationResult | null = null
  private evaluateOn: EvaluateOn = 'run'
  private readonly inputDebounce = new InputDebounce(() => this.run())

  constructor(private readonly bridge: ModelerBridge | null) {
    super()
  }

  getModel(): DecisionRequirementsDiagramModel | null {
    return this.model
  }

  getValues(): Record<string, RawValue> {
    return this.values
  }

  getResult(): DecisionRequirementsDiagramEvaluationResult | null {
    return this.result
  }

  /** A lone decision is covered by the table simulation; only a real graph with inputs is worth simulating. */
  isSimulatable(): boolean {
    return !!this.model && this.model.decisions.length > 1 && this.model.inputData.length > 0
  }

  setModel(model: DecisionRequirementsDiagramModel | null): void {
    this.inputDebounce.cancel()
    this.model = model
    this.values = {}
    this.clearResult()
    this.notify()
  }

  /**
   * Adopt the graph after an edit in the modeler: values entered for InputData
   * that still exist are kept, so an edit does not wipe the panel. An unchanged
   * graph (a shape moved, say) is ignored, so the last run stays on the canvas.
   */
  updateModel(model: DecisionRequirementsDiagramModel | null): void {
    if (this.sameModel(model)) return
    this.inputDebounce.cancel()
    const keptIds = new Set(model?.inputData.map(input => input.id))
    this.model = model
    this.values = Object.fromEntries(Object.entries(this.values).filter(([inputId]) => keptIds.has(inputId)))
    this.clearResult()
    this.notify()
  }

  /** `'input'` runs (and publishes) by itself once the user pauses typing. */
  setEvaluateOn(evaluateOn: EvaluateOn): void {
    this.evaluateOn = evaluateOn
  }

  setValue(inputId: string, value: RawValue): void {
    this.values = { ...this.values, [inputId]: value }
    if (this.evaluateOn === 'input') this.inputDebounce.schedule()
    this.notify()
  }

  run(): void {
    if (!this.model) return
    this.result = new DecisionRequirementsDiagramEvaluator(this.model).evaluate(this.values)
    this.bridge?.publish(this.result)
    this.notify()
  }

  /** Drop a run still waiting for the input to pause, e.g. once the simulation is off or gone. */
  cancelPendingRun(): void {
    this.inputDebounce.cancel()
  }

  reset(): void {
    this.inputDebounce.cancel()
    this.values = {}
    this.clearResult()
    this.notify()
  }

  /** Decisions that produced something: a matching rule, or a non-null literal value. */
  firedDecisionIds(): string[] {
    if (!this.result) return []
    const { results } = this.result
    return this.result.order.filter(id => {
      const evaluation = results[id]
      if (!evaluation || evaluation.skipped) return false
      return evaluation.table
        ? evaluation.table.matchedRuleIndices.length > 0
        : evaluation.value !== null && evaluation.value !== undefined
    })
  }

  private clearResult(): void {
    this.result = null
    this.bridge?.clear()
  }

  private sameModel(model: DecisionRequirementsDiagramModel | null): boolean {
    return JSON.stringify(model) === JSON.stringify(this.model)
  }
}
