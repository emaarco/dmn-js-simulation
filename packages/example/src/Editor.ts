import DmnModeler, { type View, type Viewer } from 'dmn-js/lib/Modeler'
import DmnViewer from 'dmn-js/lib/Viewer'

import 'dmn-js/dist/assets/diagram-js.css'
import 'dmn-js/dist/assets/dmn-js-shared.css'
import 'dmn-js/dist/assets/dmn-js-drd.css'
import 'dmn-js/dist/assets/dmn-js-decision-table.css'
import 'dmn-js/dist/assets/dmn-js-decision-table-controls.css'
import 'dmn-js/dist/assets/dmn-js-literal-expression.css'
import 'dmn-js/dist/assets/dmn-font/css/dmn-embedded.css'

import DmnSimulationModule, { type DmnSimulation, type DmnSimulationConfig } from '@emaarco/dmn-js-simulation'
import '@emaarco/dmn-js-simulation/assets/dmn-js-simulation.css'

export class Editor {
  readonly modeler: DmnModeler

  /**
   * `simulation` goes to every view; without a container the add-on places its UI itself.
   * `readOnly` uses dmn-js's Viewer, as a host that only shows decisions does.
   */
  constructor(simulation: DmnSimulationConfig = {}, { readOnly = false } = {}) {
    const Manager = readOnly ? DmnViewer : DmnModeler
    this.modeler = new Manager({
      container: '#canvas',
      common: { dmnSimulation: simulation },
      decisionTable: { additionalModules: [DmnSimulationModule.decisionTable] },
      drd: { additionalModules: [DmnSimulationModule.decisionRequirementsDiagram] },
    })
  }

  /** The active view's `dmnSimulation` service; every view shares its on/off state. */
  simulation(): DmnSimulation | undefined {
    // `false`: literal and boxed expression views have no simulation, and a strict `get` throws there.
    return (this.modeler.getActiveViewer()?.get('dmnSimulation', false) ?? undefined) as DmnSimulation | undefined
  }

  /** Call `listener` whenever another view becomes active, e.g. to show the shared simulation state. */
  onViewChanged(listener: () => void): void {
    this.modeler.on('views.changed', listener)
  }

  /** Serialize the current model as formatted DMN XML. */
  async saveXml(): Promise<string> {
    const { xml } = await this.modeler.saveXML({ format: true })
    return xml
  }

  /** Import DMN XML and open the DRD view by default (the table is a drill-in). */
  async importAndOpen(xml: string): Promise<void> {
    await this.modeler.importXML(xml)
    const views = this.modeler.getViews()
    const drd = views.find(v => v.type === 'drd')
    const table = views.find(v => v.type === 'decisionTable')
    if (drd) await this.modeler.open(drd)
    else if (table) await this.modeler.open(table)
  }

  /** Open a decision-table view by decision id (used by the drill-in E2E). */
  openDecisionTable(decisionId: string): void {
    const view = this.modeler.getViews().find(v => v.type === 'decisionTable' && v.element.id === decisionId)
    if (view) void this.modeler.open(view)
  }

  /**
   * Reflect the active view type on the canvas so CSS can pad the decision table
   * while the DRD stays full-bleed, and keep the DRD centered. `views.changed`
   * fires for every switch — including dmn-js's own "View DRD" button and
   * drill-down — so it never goes stale.
   */
  trackActiveView(canvas: HTMLElement): void {
    this.modeler.on<{ activeView?: View }>('views.changed', event => {
      canvas.dataset.view = event.activeView?.type ?? ''
      if (event.activeView?.type === 'drd') this.centerActiveDiagram()
    })
  }

  /** Call `listener` after every edit, in whichever view it happens. */
  onModelEdited(listener: () => void): void {
    // Each view has its own command stack, so subscribe once per viewer.
    const listenedViewers = new WeakSet<Viewer>()
    this.modeler.on('views.changed', () => {
      const viewer = this.modeler.getActiveViewer()
      if (viewer && !listenedViewers.has(viewer)) {
        listenedViewers.add(viewer)
        viewer.on('commandStack.changed', listener)
      }
    })
  }

  /**
   * Center the active DRD diagram in the viewport. dmn-js renders it at its DMNDI
   * coordinates (top-left); we fit it to the viewport but never zoom a small
   * diagram past 100 % — so it sits centered at a natural size.
   */
  private centerActiveDiagram(): void {
    requestAnimationFrame(() => {
      const canvas = this.modeler.getActiveViewer()?.get('canvas') as
        { zoom(scale?: string | number, center?: string): number } | undefined
      if (!canvas) return
      canvas.zoom('fit-viewport', 'auto')
      if (canvas.zoom() > 1) canvas.zoom(1)
    })
  }
}
