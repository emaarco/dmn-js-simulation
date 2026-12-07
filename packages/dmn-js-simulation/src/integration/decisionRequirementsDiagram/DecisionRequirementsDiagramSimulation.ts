/**
 * dmn-js DRD (diagram-js) integration: simulate a whole decision requirement
 * graph. Mounts the input panel for the DRD's InputData leaves and lets
 * `DecisionResultOverlays` mark the decisions that fired. The per-decision
 * results are published to the shared `ModelerBridge` so drilling into a
 * decision table reflects the run. While the simulation is off, neither the
 * panel nor the last run is shown; the entered values stay.
 *
 * Registered as a diagram-js didi module (see `./index.ts`).
 */

import { createElement } from 'inferno-create-element'
import { DmnModdleReader } from '../../adapter/DmnModdleReader'
import type { ModdleElement } from '../../adapter/utils/moddle'
import type { DecisionRequirementsDiagramModel } from '../../domain/model'
import { DecisionRequirementsDiagramStore } from '../../simulation/DecisionRequirementsDiagramStore'
import { ModelerBridge } from '../../simulation/ModelerBridge'
import type { SimulationInputs } from '../../simulation/SimulationInputs'
import { DecisionRequirementsDiagramPanel } from '../../ui/DecisionRequirementsDiagramPanel'
import type { Translate } from '../../ui/utils/translate'
import { TOGGLE_EVENT } from '../../simulation/SimulationSwitch'
import {
  AVAILABILITY_EVENT,
  type DmnSimulation,
  type DmnSimulationAvailabilityEvent,
  type DmnSimulationConfig,
} from '../DmnSimulation'
import { InfernoMount } from '../InfernoMount'
import { ViewHost } from '../ViewHost'
import type { EventBus, Injector } from '../dmnJsServices'
import { DecisionResultOverlays, type Canvas, type ElementRegistry, type Overlays } from './DecisionResultOverlays'

interface DmnJsParent {
  getDefinitions?: () => ModdleElement
}

export class DecisionRequirementsDiagramSimulation {
  static $inject = [
    'eventBus',
    'canvas',
    'elementRegistry',
    'overlays',
    'injector',
    'dmnSimulation',
    'config.dmnSimulation',
  ]

  private readonly reader = new DmnModdleReader()
  private readonly store: DecisionRequirementsDiagramStore
  /** The DRD's inputs, for the `dmnSimulation` service. */
  readonly inputs: SimulationInputs
  private readonly parent: DmnJsParent | null
  private readonly translate: Translate | undefined
  private readonly panel = new InfernoMount()
  private readonly viewHost: ViewHost | null
  private lastImportedDefinitions?: ModdleElement

  constructor(
    private readonly eventBus: EventBus,
    private readonly canvas: Canvas,
    elementRegistry: ElementRegistry,
    overlays: Overlays,
    injector: Injector,
    private readonly simulation: DmnSimulation,
    private readonly config?: DmnSimulationConfig,
  ) {
    // Without a host container the panel floats in the canvas corner, which is there whether attached or not.
    this.viewHost = config?.container
      ? new ViewHost(eventBus, config.container, 'drd', () => {
          this.unmountPanel()
          this.syncPanel()
        })
      : null
    this.parent = injector.get('_parent', false)
    this.translate = injector.get<Translate>('translate', false) ?? undefined
    this.store = new DecisionRequirementsDiagramStore(ModelerBridge.forParent(this.parent))
    this.inputs = this.store
    this.store.setEvaluateOn(config?.evaluateOn ?? 'run')
    this.syncAvailability()
    const resultOverlays = new DecisionResultOverlays(canvas, elementRegistry, overlays, {
      label: config?.badgeLabel,
      align: config?.badgeAlign,
    })
    const drawLastRun = (): void => {
      if (simulation.isActive()) resultOverlays.show(this.store)
      else resultOverlays.hide()
    }
    const unsubscribe = this.store.subscribe(drawLastRun)
    const onToggle = (): void => {
      if (!simulation.isActive()) this.store.cancelPendingRun()
      drawLastRun()
      this.syncPanel()
    }

    // dmn-js imports the same definitions again when the user comes back from a decision table.
    const onImportDone = (): void => {
      const definitions = this.parent?.getDefinitions?.()
      const isSameFile = !!definitions && definitions === this.lastImportedDefinitions
      if (isSameFile) this.store.updateModel(this.readModel(definitions))
      else this.store.setModel(this.readModel(definitions))
      this.lastImportedDefinitions = definitions
      drawLastRun()
      this.syncAvailability()
      this.syncPanel()
    }
    const onElementsChanged = (): void => {
      this.store.updateModel(this.readModel(this.parent?.getDefinitions?.()))
      this.syncAvailability()
      this.syncPanel()
    }
    eventBus.on('import.done', onImportDone)
    eventBus.on('elements.changed', onElementsChanged)
    eventBus.on(TOGGLE_EVENT, onToggle)
    eventBus.on('diagram.destroy', () => {
      eventBus.off('import.done', onImportDone)
      eventBus.off('elements.changed', onElementsChanged)
      eventBus.off(TOGGLE_EVENT, onToggle)
      this.store.setModel(null)
      unsubscribe()
      this.viewHost?.dispose()
      this.unmountPanel()
    })
  }

  private readModel(definitions: ModdleElement | undefined): DecisionRequirementsDiagramModel | null {
    return definitions ? this.reader.readDecisionRequirementsDiagram(definitions) : null
  }

  private syncAvailability(): void {
    const available = this.store.isSimulatable()
    if (available === this.simulation.isAvailable()) return
    const event: DmnSimulationAvailabilityEvent = { available }
    this.eventBus.fire(AVAILABILITY_EVENT, event)
  }

  private syncPanel(): void {
    if (this.simulation.isActive() && this.store.isSimulatable()) this.mountPanel()
    else this.unmountPanel()
  }

  private mountPanel(): void {
    if (this.panel.isMounted()) return
    const parent = this.viewHost ? this.viewHost.element() : this.canvas.getContainer()
    if (!parent) return
    this.panel.mount(
      parent,
      createElement(DecisionRequirementsDiagramPanel, {
        store: this.store,
        translate: this.translate,
        layout: this.config?.layout,
        evaluateOn: this.config?.evaluateOn,
        resetButton: this.config?.resetButton,
        hosted: !!this.viewHost,
      }),
    )
  }

  private unmountPanel(): void {
    this.panel.unmount()
  }
}
