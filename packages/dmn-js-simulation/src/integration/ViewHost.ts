/**
 * Where a view renders its simulation UI when the host hands over a container.
 * dmn-js keeps one viewer per view type and attaches only the active one, so a
 * view offers the container only while attached; the DRD and a decision table
 * can then share one container without both showing.
 */

import type { DmnSimulationContainer, DmnSimulationViewType } from './DmnSimulation'
import type { EventBus } from './dmnJsServices'

export class ViewHost {
  private attached = false
  private readonly onAttach = (): void => this.setAttached(true)
  private readonly onDetach = (): void => this.setAttached(false)

  constructor(
    private readonly eventBus: EventBus,
    private readonly container: DmnSimulationContainer,
    private readonly viewType: DmnSimulationViewType,
    private readonly onChange: () => void,
  ) {
    eventBus.on('attach', this.onAttach)
    eventBus.on('detach', this.onDetach)
  }

  /** The host's element to render into while the view is attached; asked anew each time. */
  element(): HTMLElement | null {
    if (!this.attached) return null
    const container = typeof this.container === 'function' ? this.container(this.viewType) : this.container
    return container ?? null
  }

  dispose(): void {
    this.eventBus.off('attach', this.onAttach)
    this.eventBus.off('detach', this.onDetach)
  }

  private setAttached(attached: boolean): void {
    this.attached = attached
    this.onChange()
  }
}
