/**
 * Draws a DRD run on the canvas: every decision that fired gets a marker and a
 * badge overlay showing its result value, optionally named and centred.
 */

import type { ModdleElement } from '../../adapter/utils/moddle'
import type { DecisionRequirementsDiagramDecision } from '../../domain/model'
import type { DecisionRequirementsDiagramStore } from '../../simulation/DecisionRequirementsDiagramStore'
import { formatLiteral, formatValue } from '../../ui/utils/formatValue'
import type { DmnSimulationBadgeAlign, DmnSimulationBadgeLabel } from '../DmnSimulation'

export interface Canvas {
  getContainer(): HTMLElement
  addMarker(element: string | object, marker: string): void
  removeMarker(element: string | object, marker: string): void
}
export interface DiagramElement {
  id: string
  width?: number
  businessObject?: ModdleElement
}
export interface ElementRegistry {
  get(id: string): DiagramElement | undefined
  filter(fn: (element: DiagramElement) => boolean): DiagramElement[]
}
export interface Overlays {
  add(element: string | object, type: string, overlay: unknown): string
  remove(filter: string | { type?: string }): void
}

export interface BadgeOptions {
  label?: DmnSimulationBadgeLabel
  align?: DmnSimulationBadgeAlign
}

const FIRED_MARKER = 'dmn-sim-fired'
const OVERLAY_TYPE = 'dmn-sim-decision-requirements-diagram'
const BADGE_OFFSET = -6

export class DecisionResultOverlays {
  private markedIds: string[] = []

  constructor(
    private readonly canvas: Canvas,
    private readonly elementRegistry: ElementRegistry,
    private readonly overlays: Overlays,
    private readonly badge: BadgeOptions = {},
  ) {}

  show(store: DecisionRequirementsDiagramStore): void {
    this.hide()
    const result = store.getResult()
    if (!result) return
    const decisions = new Map(store.getModel()?.decisions.map(decision => [decision.id, decision]))
    for (const decisionId of store.firedDecisionIds()) {
      const element = this.findDecisionElement(decisionId)
      if (!element) continue
      this.canvas.addMarker(element, FIRED_MARKER)
      this.markedIds.push(element.id)
      const badge = document.createElement('div')
      badge.className = 'dmn-sim-badge'
      badge.textContent = this.badgeText(result.results[decisionId].value, decisions.get(decisionId))
      const centred = this.badge.align === 'center'
      if (centred) badge.classList.add('dmn-sim-badge--center')
      const left = centred ? (element.width ?? 0) / 2 : 0
      this.overlays.add(element, OVERLAY_TYPE, { position: { bottom: BADGE_OFFSET, left }, html: badge })
    }
  }

  hide(): void {
    for (const id of this.markedIds) {
      const element = this.elementRegistry.get(id)
      if (element) this.canvas.removeMarker(element, FIRED_MARKER)
    }
    this.markedIds = []
    this.overlays.remove({ type: OVERLAY_TYPE })
  }

  private badgeText(value: unknown, decision: DecisionRequirementsDiagramDecision | undefined): string {
    if (this.badge.label !== 'named' || !decision) return formatValue(value)
    return `${this.outputName(decision)} = ${formatLiteral(value)}`
  }

  /** The name the result goes by: a decision table's single named output, else the decision's variable. */
  private outputName(decision: DecisionRequirementsDiagramDecision): string {
    const { logic } = decision
    const singleOutput =
      logic.kind === 'decisionTable' && logic.model.outputs.length === 1 ? logic.model.outputs[0] : null
    return singleOutput?.declaredName || decision.variableName
  }

  private findDecisionElement(decisionId: string): DiagramElement | undefined {
    return (
      this.elementRegistry.get(decisionId) ?? this.elementRegistry.filter(el => el.businessObject?.id === decisionId)[0]
    )
  }
}
