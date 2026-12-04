/** How dense the simulation UI is: a form with a result below, or one row that wraps. */
export type SimulationLayout = 'stacked' | 'inline'

export interface Placement {
  layout?: SimulationLayout
  /** Rendered into a host's container, which owns position and chrome. */
  hosted?: boolean
}

export function rootClassName(base: string, { layout, hosted }: Placement): string {
  return [base, layout === 'inline' ? 'dmn-sim--inline' : '', hosted ? 'dmn-sim--hosted' : ''].filter(Boolean).join(' ')
}
