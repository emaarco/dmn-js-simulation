import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/** The stylesheet without comments, its whitespace collapsed so formatting does not matter. */
const css = readFileSync(new URL('../../src/styles/dmn-js-simulation.css', import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/\(\s+/g, '(')
  .replace(/\s+\)/g, ')')

interface Rule {
  selector: string
  body: string
}

/** Top-level rules plus the rules nested in at-rule blocks, flattened. */
function rules(source: string): Rule[] {
  const found: Rule[] = []
  const pattern = /([^{}]+)\{([^{}]*)\}/g
  for (const match of source.matchAll(pattern)) {
    found.push({ selector: match[1].trim().replace(/^@[^{]*\{\s*/, ''), body: match[2] })
  }
  return found
}

const TOKEN_LAYER =
  ':where(.bio-theme-parent, .dmn-sim, .dmn-sim-decision-requirements-diagram-panel, .dmn-sim-badge, tr.dmn-sim-match, tr.dmn-sim-candidate, .djs-element.dmn-sim-fired)'
const all = rules(css)
const tokenLayer = all.find(rule => rule.selector === TOKEN_LAYER)
const styleRules = all.filter(rule => rule !== tokenLayer)
const COLOUR_LITERAL = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(/i

describe('the default theme', () => {
  it('computes its tokens below dmn-js, where the --bio-* tokens live', () => {
    expect(tokenLayer).toBeDefined()
    expect(all.some(rule => rule.selector === ':root')).toBe(false)
  })

  it('lets each public --dmn-sim-* variable override its token', () => {
    const declarations = [...tokenLayer!.body.matchAll(/--_dmn-sim-([a-z0-9-]+)\s*:\s*([^;]+);/g)]
    expect(declarations.length).toBeGreaterThan(20)
    for (const [, name, value] of declarations) {
      expect(value.trim().startsWith(`var(--dmn-sim-${name}`), name).toBe(true)
    }
  })

  it('derives the defaults from the dmn-js tokens', () => {
    for (const [name, bio] of [
      ['surface', 'surface'],
      ['ink', 'text'],
      ['muted', 'text-subtle'],
      ['line', 'border'],
      ['accent', 'primary'],
      ['accent-ink', 'primary-hover'],
      ['on-accent', 'text-on-primary'],
      ['danger', 'danger-text'],
      ['disabled-ink', 'text-subtlest'],
    ]) {
      expect(tokenLayer!.body, name).toMatch(
        new RegExp(`--_dmn-sim-${name}:\\s*var\\(--dmn-sim-${name},\\s*var\\(--bio-${bio},`),
      )
    }
  })

  it('offers variables for the colours that used to be fixed', () => {
    for (const name of ['disabled-ink', 'output-bg', 'panel-bg']) {
      expect(tokenLayer!.body).toContain(`--_dmn-sim-${name}:`)
    }
  })

  it('takes every colour in its rules from a token', () => {
    for (const rule of styleRules) {
      expect(rule.body, rule.selector).not.toMatch(COLOUR_LITERAL)
      expect(rule.body, rule.selector).not.toMatch(/var\(--(dmn-sim|bio)-/)
    }
  })

  it('inherits the host font unless a font is set', () => {
    expect(tokenLayer!.body).toMatch(/--_dmn-sim-font:\s*var\(--dmn-sim-font\);/)
  })
})

describe('the inline layout', () => {
  it.each(['.dmn-sim--inline .dmn-sim-input', '.dmn-sim--inline .dmn-sim-run, .dmn-sim--inline .dmn-sim-reset'])(
    'keeps %s at least 24px tall, the minimum target size',
    selector => {
      expect(all.find(rule => rule.selector === selector)?.body).toMatch(/min-height: 24px/)
    },
  )
})
