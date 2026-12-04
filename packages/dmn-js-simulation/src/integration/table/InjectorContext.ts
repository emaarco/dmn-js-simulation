/**
 * Gives the form the injector context table-js hands its slot components, for
 * a form rendered outside the table (into a host's container).
 */
import { Component } from 'inferno'
import type { Injector } from '../dmnJsServices'

export class InjectorContext extends Component<{ injector: Injector; children?: unknown }> {
  override getChildContext(): { injector: Injector } {
    return { injector: this.props.injector }
  }

  override render(): any {
    return this.props.children
  }
}
