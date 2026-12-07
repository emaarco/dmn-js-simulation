/**
 * Framework-free simulation state for a single decision table: the current model,
 * the input values the user has entered, and the last evaluation result. The UI
 * subscribes to re-render, and the dmn-js integration subscribes to drive row
 * highlighting. It knows nothing about dmn-js or the DOM.
 */

import type { DecisionModel, RawValue } from '../domain/model'
import type { EvaluationResult } from '../domain/results'
import { DecisionTableEvaluator } from '../domain/DecisionTableEvaluator'
import { InputDebounce, type EvaluateOn } from './InputDebounce'
import type { ModelerBridge } from './ModelerBridge'
import { Observable } from './Observable'
import type { InputValues, SimulationInputs } from './SimulationInputs'
import { changesAnyValue } from './utils/changedValues'

export class SimulationStore extends Observable implements SimulationInputs {
  /** No dependencies; declared so didi never parses them from the source, which a class-field transform rewrites. */
  static readonly $inject: readonly string[] = []

  private model: DecisionModel | null = null
  private values: RawValue[] = []
  private result: EvaluationResult | null = null
  /** Whether `result` came from a local `run()` vs a reflected DRD run. */
  private resultIsLocal = false
  private bridge: ModelerBridge | null = null
  private evaluateOn: EvaluateOn = 'run'
  private readonly inputDebounce = new InputDebounce(() => this.run())

  getModel(): DecisionModel | null {
    return this.model
  }

  getValues(): RawValue[] {
    return this.values
  }

  getResult(): EvaluationResult | null {
    return this.result
  }

  /**
   * Adopt a (re)built decision table, e.g. when the table is opened: entered
   * values are kept for inputs that still exist, the result is dropped, and a
   * DRD run is reflected. An unchanged model is ignored.
   */
  setModel(model: DecisionModel | null): void {
    if (this.isUnchanged(model)) return
    this.adopt(model)
    this.notify()
    this.reflectBridge()
  }

  /**
   * Adopt the table after an edit in it. Like `setModel`, but on `'input'` the
   * kept values are evaluated against the edited table right away when they had
   * a result or were about to be evaluated, so the result follows the edit. A
   * table that showed a DRD run keeps following the DRD's next run.
   */
  updateModel(model: DecisionModel | null): void {
    if (this.isUnchanged(model)) return
    const typed = this.inputDebounce.isPending()
    const reevaluate = this.evaluateOn === 'input' && (this.result !== null || typed)
    const followsDrd = !this.resultIsLocal && !typed
    this.adopt(model)
    if (reevaluate && model) {
      this.evaluate(!followsDrd)
      return
    }
    this.notify()
    this.reflectBridge()
  }

  /**
   * Follow a DRD run published on the bridge: the decision's reflected inputs
   * and result are shown until the user runs the table locally. Returns a
   * disconnect function.
   */
  connectBridge(bridge: ModelerBridge): () => void {
    this.bridge = bridge
    const unsubscribe = bridge.subscribe(() => this.reflectBridge())
    this.reflectBridge()
    return () => {
      unsubscribe()
      this.bridge = null
    }
  }

  /**
   * `'input'` evaluates by itself once the user pauses typing. Only user input
   * does: a reflected DRD run is shown as it is, so the table keeps following
   * the DRD until the user types into it.
   */
  setEvaluateOn(evaluateOn: EvaluateOn): void {
    this.evaluateOn = evaluateOn
  }

  /**
   * Set one input value. On `'run'` the change invalidates the previous run; on
   * `'input'` the previous result stays until the new one is evaluated.
   */
  setValue(index: number, value: RawValue): void {
    if (index < 0 || index >= this.values.length) return
    this.values = this.values.map((v, i) => (i === index ? value : v))
    if (this.evaluateOn === 'input') this.inputDebounce.schedule()
    else this.clearResult()
    this.notify()
  }

  /** The input values keyed by the id of the table's `<input>`; an empty input is `''`. */
  getValuesById(): InputValues {
    const inputs = this.model?.inputs ?? []
    return Object.fromEntries(inputs.map((input, i) => [input.id, this.values[i] ?? '']))
  }

  /**
   * Set the inputs `values` names by id and keep the others; ids that are no
   * input of the table are ignored. A change evaluates right away on
   * `'input'` and invalidates the previous run on `'run'`, as typing does.
   */
  setValuesById(values: InputValues): void {
    const inputs = this.model?.inputs ?? []
    const known = Object.fromEntries(Object.entries(values).filter(([id]) => inputs.some(input => input.id === id)))
    if (!changesAnyValue(this.getValuesById(), known)) return
    this.inputDebounce.cancel()
    this.values = inputs.map((input, i) =>
      Object.prototype.hasOwnProperty.call(known, input.id) ? known[input.id] : this.values[i],
    )
    if (this.evaluateOn === 'input') {
      this.run()
      return
    }
    this.clearResult()
    this.notify()
  }

  /** Evaluate the table against the current inputs (empty ones as `null`) and store the result. */
  run(): EvaluationResult | null {
    return this.evaluate(true)
  }

  /** `isLocal: false` keeps a table that showed a DRD run open to the DRD's next run. */
  private evaluate(isLocal: boolean): EvaluationResult | null {
    if (!this.model) return null
    this.result = new DecisionTableEvaluator(this.model).evaluate(this.values)
    this.resultIsLocal = isLocal
    this.notify()
    return this.result
  }

  /** Drop an evaluation still waiting for the input to pause, e.g. once the simulation is off or gone. */
  cancelPendingRun(): void {
    this.inputDebounce.cancel()
  }

  /** Clear inputs and result (keeps the model). */
  reset(): void {
    this.inputDebounce.cancel()
    this.values = this.values.map(() => '')
    this.clearResult()
    this.notify()
  }

  private reflectBridge(): void {
    const decisionId = this.model?.decisionId
    if (!this.bridge || !decisionId || this.resultIsLocal) return
    const reflection = this.bridge.getTableReflection(decisionId)
    if (!reflection) this.dropReflectedResult()
    else if (this.result !== reflection.result) this.reflect(reflection.inputs, reflection.result)
  }

  /**
   * Show a result computed by a DRD run for the decision the user drilled into:
   * seed the inputs that produced it and the result, without a local run.
   * Ignored on an input-arity mismatch.
   */
  private reflect(values: RawValue[], result: EvaluationResult): void {
    if (!this.model || values.length !== this.model.inputs.length) return
    this.values = [...values]
    this.result = result
    this.resultIsLocal = false
    this.notify()
  }

  /**
   * Drop a reflected DRD result when that run is cleared, so a drilled-in table
   * stops showing the stale outcome. The reflected input values are kept so the
   * user can re-run from here.
   */
  private dropReflectedResult(): void {
    if (this.result === null) return
    this.result = null
    this.notify()
  }

  private clearResult(): void {
    this.result = null
    this.resultIsLocal = false
  }

  /**
   * Values the user already entered are kept for inputs that still exist
   * (matched by id), so a live edit does not wipe the form; the previous result
   * is dropped because rules or outputs may have changed.
   */
  private adopt(model: DecisionModel | null): void {
    this.inputDebounce.cancel()
    const previous = this.model
    const previousValues = this.values
    this.model = model
    this.values = (model?.inputs ?? []).map(input => {
      const previousIndex = previous ? previous.inputs.findIndex(p => p.id === input.id) : -1
      return previousIndex >= 0 ? (previousValues[previousIndex] ?? '') : ''
    })
    this.clearResult()
  }

  private isUnchanged(model: DecisionModel | null): boolean {
    return !!model && !!this.model && JSON.stringify(model) === JSON.stringify(this.model)
  }
}
