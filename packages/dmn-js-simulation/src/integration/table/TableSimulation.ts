/**
 * dmn-js decision-table integration: wires the simulation UI and row
 * highlighting into a `table-js` viewer/editor.
 *
 *  - contributes the `SimulationForm` to the `table.before` slot so the form
 *    appears above the table (idiomatic, re-render-safe insertion);
 *  - builds a `DecisionModel` from the live `dmn:DecisionTable` businessObject
 *    and pushes it into the `SimulationStore`;
 *  - lets a `RuleRowHighlighter` reflect the result on the rule rows.
 *
 * Registered as a `table-js` didi module (see `./index.ts`).
 */

import { DmnModdleReader } from '../../adapter/DmnModdleReader'
import type { ModdleElement } from '../../adapter/utils/moddle'
import type { DecisionModel } from '../../domain/model'
import type { SimulationStore } from '../../simulation/SimulationStore'
import { ModelerBridge } from '../../simulation/ModelerBridge'
import { TOGGLE_EVENT } from '../../simulation/SimulationSwitch'
import { SimulationForm, type SimulationFormProps } from '../../ui/SimulationForm'
import { createElement } from 'inferno-create-element'
import type { DmnSimulation, DmnSimulationConfig } from '../DmnSimulation'
import { InfernoMount } from '../InfernoMount'
import { ViewHost } from '../ViewHost'
import { InjectorContext } from './InjectorContext'
import type { EventBus, Injector } from '../dmnJsServices'
import { RuleRowHighlighter, type Renderer } from './RuleRowHighlighter'

interface Sheet {
  getRoot(): { businessObject?: ModdleElement } | null | undefined
}
interface Components {
  onGetComponent(type: string, callback: (context: unknown) => unknown): void
}

export class TableSimulation {
  static $inject = [
    'eventBus',
    'sheet',
    'renderer',
    'components',
    'simulationStore',
    'injector',
    'dmnSimulation',
    'config.dmnSimulation',
  ]

  private readonly reader = new DmnModdleReader()
  private readonly highlighter: RuleRowHighlighter
  /** Teardown callbacks run on `diagram.destroy` (event listeners, subscriptions). */
  private readonly disposers: Array<() => void> = []

  constructor(
    eventBus: EventBus,
    private readonly sheet: Sheet,
    renderer: Renderer,
    components: Components,
    private readonly store: SimulationStore,
    injector: Injector,
    simulation: DmnSimulation,
    config?: DmnSimulationConfig,
  ) {
    const formProps = { layout: config?.layout, evaluateOn: config?.evaluateOn, resetButton: config?.resetButton }
    store.setEvaluateOn(config?.evaluateOn ?? 'run')
    if (config?.container) this.renderIntoHost(eventBus, injector, simulation, config.container, formProps)
    else {
      // One component for the table's lifetime: a new one per render would remount the form.
      const SlotForm = (): unknown => createElement(SimulationForm, formProps)
      components.onGetComponent('table.before', () => SlotForm)
    }

    this.highlighter = new RuleRowHighlighter(renderer, store, () => simulation.isActive())
    this.disposers.push(() => this.highlighter.dispose())

    const onToggle = (): void => {
      if (!simulation.isActive()) store.cancelPendingRun()
      this.highlighter.refresh()
    }
    eventBus.on(TOGGLE_EVENT, onToggle)
    this.disposers.push(() => eventBus.off(TOGGLE_EVENT, onToggle))

    // Build the model once the table has rendered, and refresh it whenever an
    // edit changes its structure; a re-render drops the row highlight, so restore it.
    const onImport = (): void => {
      this.store.setModel(this.readModel())
      this.highlighter.applyAfterRender()
    }
    const onEdit = (): void => {
      this.store.updateModel(this.readModel())
      this.highlighter.applyAfterRender()
    }
    eventBus.on('import.render.complete', onImport)
    eventBus.on('elements.changed', onEdit)
    this.disposers.push(() => {
      eventBus.off('import.render.complete', onImport)
      eventBus.off('elements.changed', onEdit)
    })

    // The bridge outlives this viewer (one per parent Manager), so we MUST
    // disconnect on destroy or every reimport leaks a listener pinning this viewer.
    const bridge = ModelerBridge.forParent(injector.get('_parent', false))
    if (bridge) this.disposers.push(this.store.connectBridge(bridge))

    eventBus.on('diagram.destroy', () => this.destroy())
  }

  /**
   * Render the form into the host's container while this table is the attached
   * view and the simulation is on; otherwise the container stays as the host left it.
   */
  private renderIntoHost(
    eventBus: EventBus,
    injector: Injector,
    simulation: DmnSimulation,
    container: NonNullable<DmnSimulationConfig['container']>,
    formProps: SimulationFormProps,
  ): void {
    const form = new InfernoMount()
    const sync = (): void => {
      const parent = simulation.isActive() ? viewHost.element() : null
      if (!parent) return form.unmount()
      form.mount(
        parent,
        createElement(InjectorContext, { injector }, createElement(SimulationForm, { ...formProps, hosted: true })),
      )
    }
    const viewHost = new ViewHost(eventBus, container, 'decisionTable', () => {
      form.unmount()
      sync()
    })
    eventBus.on(TOGGLE_EVENT, sync)
    this.disposers.push(() => {
      eventBus.off(TOGGLE_EVENT, sync)
      viewHost.dispose()
      form.unmount()
    })
  }

  private destroy(): void {
    this.store.cancelPendingRun()
    for (const dispose of this.disposers.splice(0)) dispose()
  }

  private readModel(): DecisionModel | null {
    const businessObject = this.sheet.getRoot()?.businessObject
    const isDecisionTable = businessObject?.$type === 'dmn:DecisionTable'
    return isDecisionTable ? this.reader.readDecisionTable(businessObject) : null
  }
}
