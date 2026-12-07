// Minimal ambient types for the dmn-js Viewer and Modeler (dmn-js ships no declarations).
// Only the slice the Viewer and Modeler tests use is declared.
declare module 'dmn-js/lib/Viewer' {
  export default class DmnViewer {
    constructor(options: Record<string, unknown>)
    importXML(xml: string): Promise<unknown>
    getActiveView(): { type: string } | undefined
    getActiveViewer(): { get<T = unknown>(name: string, strict?: boolean): T }
    destroy(): void
  }
}

declare module 'dmn-js/lib/Modeler' {
  export { default } from 'dmn-js/lib/Viewer'
}
