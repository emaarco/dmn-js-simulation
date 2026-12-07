/**
 * The Reset action of the form and the DRD panel: a text button, or an icon
 * button (Lucide `rotate-ccw`) named by its title for hosts with little room.
 */
import { createElement } from 'inferno-create-element'
import { Component } from 'inferno'
import type { Translate } from './utils/translate'

export type ResetButtonVariant = 'text' | 'icon'

export interface ResetButtonProps {
  variant?: ResetButtonVariant
  translate: Translate
  onReset: () => void
}

export class ResetButton extends Component<ResetButtonProps> {
  override render(): any {
    const { translate, onReset } = this.props
    const label = translate('Reset')
    if (this.props.variant !== 'icon') {
      return createElement('button', { type: 'button', className: 'dmn-sim-reset', onClick: onReset }, label)
    }
    return createElement(
      'button',
      {
        type: 'button',
        className: 'dmn-sim-reset dmn-sim-reset--icon',
        title: label,
        'aria-label': label,
        onClick: onReset,
      },
      this.renderIcon(),
    )
  }

  /** Lucide `rotate-ccw`; Inferno sets SVG props as attributes, so they keep their hyphens. */
  private renderIcon(): any {
    return createElement(
      'svg',
      {
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '2.5',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
      createElement('path', { d: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' }),
      createElement('path', { d: 'M3 3v5h5' }),
    )
  }
}
