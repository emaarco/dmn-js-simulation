/** An Inferno tree rendered into an element of its own, appended to a parent the host or canvas owns. */

import { render } from 'inferno'

export class InfernoMount {
  private host?: HTMLElement

  isMounted(): boolean {
    return !!this.host
  }

  mount(parent: HTMLElement, tree: unknown): void {
    if (this.host) return
    this.host = parent.appendChild(document.createElement('div'))
    render(tree as never, this.host)
  }

  unmount(): void {
    if (!this.host) return
    render(null, this.host)
    this.host.remove()
    this.host = undefined
  }
}
