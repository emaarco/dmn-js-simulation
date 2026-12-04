/**
 * The `dmnSimulation` service: switches the simulation on and off. Every view
 * of a dmn-js modeler has one; they share their state through the
 * `ModelerBridge`, so switching between the DRD and a decision table keeps it.
 * A change is announced on each view's event bus as `dmnSimulation.toggle`.
 */

import { ModelerBridge } from '../simulation/ModelerBridge'
import { SimulationSwitch, TOGGLE_EVENT } from '../simulation/SimulationSwitch'
import type { EventBus, Injector } from './dmnJsServices'

export interface DmnSimulationConfig {
  /** Whether the simulation starts on. Default `true`. */
  active?: boolean
}

export interface DmnSimulationToggleEvent {
  active: boolean
}

export class DmnSimulation {
  static $inject = ['eventBus', 'injector', 'config.dmnSimulation']

  private readonly simulationSwitch: SimulationSwitch

  constructor(eventBus: EventBus, injector: Injector, config?: DmnSimulationConfig) {
    const bridge = ModelerBridge.forParent(injector.get('_parent', false))
    this.simulationSwitch = bridge?.simulationSwitch ?? new SimulationSwitch()
    this.simulationSwitch.adopt(config?.active ?? true)

    const announce = (): void => {
      const event: DmnSimulationToggleEvent = { active: this.isActive() }
      eventBus.fire(TOGGLE_EVENT, event)
    }
    const unsubscribe = this.simulationSwitch.subscribe(announce)
    eventBus.on('diagram.destroy', unsubscribe)
  }

  /** Switch the simulation on (`true`), off (`false`), or flip it (no argument). */
  toggle(active: boolean = !this.isActive()): void {
    this.simulationSwitch.set(active)
  }

  isActive(): boolean {
    return this.simulationSwitch.isActive()
  }
}
