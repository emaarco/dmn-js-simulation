import type { RawValue } from '../domain/model'

/** Input values keyed by the input's id in the DMN: a decision table's `<input>`, a DRD's `<inputData>`. */
export type InputValues = Readonly<Record<string, RawValue>>

/** What the `dmnSimulation` service needs from a view's store to read and set its inputs and evaluate. */
export interface SimulationInputs {
  getValuesById(): InputValues
  setValuesById(values: InputValues): void
  run(): void
}
