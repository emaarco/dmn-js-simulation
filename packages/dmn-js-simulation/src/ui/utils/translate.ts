/** dmn-js's `translate` service: an English template in, the text in the modeler's language out. */
export type Translate = (template: string, replacements?: Record<string, string>) => string

/** The English text, for a viewer without a `translate` service. */
export const untranslated: Translate = (template, replacements = {}) =>
  template.replace(/{([^{}]+)}/g, (_, key: string) => replacements[key] ?? `{${key}}`)
