/**
 * Whether the simulation is on, shared by every view of one dmn-js modeler.
 * The first view to adopt a start state (its `dmnSimulation.active` option)
 * decides it; later views find the state already set.
 */

import { Observable } from './Observable'

/** The event each view's event bus fires when the switch changes, with `{ active }`. */
export const TOGGLE_EVENT = 'dmnSimulation.toggle'

export class SimulationSwitch extends Observable {
  private active: boolean | undefined

  adopt(initial: boolean): void {
    this.active ??= initial
  }

  isActive(): boolean {
    return this.active ?? true
  }

  set(active: boolean): void {
    if (this.active === active) return
    const changed = this.isActive() !== active
    this.active = active
    if (changed) this.notify()
  }
}
