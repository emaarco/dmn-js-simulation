/**
 * The `dmnSimulation` service: switches the simulation on and off. Every view
 * of a dmn-js modeler has one; they share their state through the
 * `ModelerBridge`, so switching between the DRD and a decision table keeps it.
 * A change is announced on each view's event bus as `dmnSimulation.toggle`.
 * Whether the view's model can be simulated at all is the view's own state,
 * announced as `dmnSimulation.availability`.
 */

import { ModelerBridge } from '../simulation/ModelerBridge'
import { SimulationSwitch, TOGGLE_EVENT } from '../simulation/SimulationSwitch'
import type { SimulationLayout } from '../ui/utils/layout'
import type { ResetButtonVariant } from '../ui/ResetButton'
import type { EvaluateOn } from '../simulation/InputDebounce'
import type { InputValues, SimulationInputs } from '../simulation/SimulationInputs'
import type { EventBus, Injector } from './dmnJsServices'

export type DmnSimulationViewType = 'drd' | 'decisionTable'

export type DmnSimulationLayout = SimulationLayout

export type DmnSimulationEvaluateOn = EvaluateOn

export type DmnSimulationResetButton = ResetButtonVariant

/** What a fired decision's badge in the DRD shows: its value, or its output name and value (`dish = "Steak"`). */
export type DmnSimulationBadgeLabel = 'value' | 'named'

/** Where the badge sits under its decision: at the left edge, or centred. */
export type DmnSimulationBadgeAlign = 'start' | 'center'

/**
 * A view's input values, keyed by the input's id in the DMN: the `<input>` of a
 * decision table, the `<inputData>` of a DRD. Values are what the form holds:
 * strings as typed (`''` = empty), or the values of a reflected DRD run.
 */
export type DmnSimulationValues = InputValues

/** An element, or one per view type; `null` leaves that view without simulation UI. */
export type DmnSimulationContainer = HTMLElement | ((viewType: DmnSimulationViewType) => HTMLElement | null | undefined)

export interface DmnSimulationConfig {
  /** Whether the simulation starts on. Default `true`. */
  active?: boolean
  /** Render the UI into this host element instead of above the table and in the DRD's corner. */
  container?: DmnSimulationContainer
  /** `'inline'` puts inputs, result and actions in one row that wraps. Default `'stacked'`. */
  layout?: DmnSimulationLayout
  /** `'input'` evaluates once the user pauses typing and drops the Simulate button. Default `'run'`. */
  evaluateOn?: DmnSimulationEvaluateOn
  /** `'icon'` renders Reset as an icon button, named by its title. Default `'text'`. */
  resetButton?: DmnSimulationResetButton
  /** `'named'` labels a DRD badge with the decision's output name: `dish = "Steak"`. Default `'value'`. */
  badgeLabel?: DmnSimulationBadgeLabel
  /** `'center'` centres a DRD badge under its decision. Default `'start'` (its left edge). */
  badgeAlign?: DmnSimulationBadgeAlign
}

export interface DmnSimulationToggleEvent {
  active: boolean
}

/** The event a view's event bus fires when `isAvailable()` changes, with `{ available }`. */
export const AVAILABILITY_EVENT = 'dmnSimulation.availability'

export interface DmnSimulationAvailabilityEvent {
  available: boolean
}

export class DmnSimulation {
  static $inject = ['eventBus', 'injector', 'config.dmnSimulation']

  private readonly simulationSwitch: SimulationSwitch
  private available = true

  constructor(
    eventBus: EventBus,
    private readonly injector: Injector,
    config?: DmnSimulationConfig,
  ) {
    const bridge = ModelerBridge.forParent(injector.get('_parent', false))
    this.simulationSwitch = bridge?.simulationSwitch ?? new SimulationSwitch()
    this.simulationSwitch.adopt(config?.active ?? true)

    const announce = (): void => {
      const event: DmnSimulationToggleEvent = { active: this.isActive() }
      eventBus.fire(TOGGLE_EVENT, event)
    }
    const unsubscribe = this.simulationSwitch.subscribe(announce)
    eventBus.on('diagram.destroy', unsubscribe)
    eventBus.on(AVAILABILITY_EVENT, event => {
      this.available = (event as DmnSimulationAvailabilityEvent).available
    })
  }

  /** Switch the simulation on (`true`), off (`false`), or flip it (no argument). */
  toggle(active: boolean = !this.isActive()): void {
    this.simulationSwitch.set(active)
  }

  isActive(): boolean {
    return this.simulationSwitch.isActive()
  }

  /** Whether this view's model can be simulated: a decision table always, a DRD once it has a decision and an InputData. */
  isAvailable(): boolean {
    return this.available
  }

  /** This view's input values, one entry per input of its decision table or DRD; `{}` before an import. */
  getValues(): DmnSimulationValues {
    return this.inputs()?.getValuesById() ?? {}
  }

  /**
   * Set the inputs `values` names and keep the others; ids this view does not
   * have are ignored. Like typing: on `evaluateOn: 'input'` a change evaluates
   * right away, on `'run'` it waits for the Simulate button or `run()`.
   */
  setValues(values: DmnSimulationValues): void {
    this.inputs()?.setValuesById(values)
  }

  /** Evaluate this view's current inputs now, whatever `evaluateOn` says. */
  run(): void {
    this.inputs()?.run()
  }

  /** Looked up on use: the view's integration, which provides it, depends on this service. */
  private inputs(): SimulationInputs | null {
    return this.injector.get<SimulationInputs>('dmnSimulationInputs', false)
  }
}
