// @vitest-environment jsdom
import { afterEach, describe, it, expect, vi } from 'vitest'
import { createElement } from 'inferno-create-element'
import { render } from 'inferno'
import { ResetButton, type ResetButtonVariant } from '../../src/ui/ResetButton'

const translate = (template: string): string => `«${template}»`

function mountButton(variant?: ResetButtonVariant, onReset = () => {}): HTMLButtonElement {
  const container = document.body.appendChild(document.createElement('div'))
  render(createElement(ResetButton, { variant, translate, onReset }), container)
  return container.querySelector('button')!
}

describe('ResetButton', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('is a text button by default', () => {
    const button = mountButton()
    expect([button.className, button.textContent, button.title]).toEqual(['dmn-sim-reset', '«Reset»', ''])
  })

  it('renders an icon named by its translated title', () => {
    const button = mountButton('icon')
    expect(button.className).toBe('dmn-sim-reset dmn-sim-reset--icon')
    expect([button.title, button.getAttribute('aria-label'), button.textContent]).toEqual(['«Reset»', '«Reset»', ''])
  })

  it('draws the Lucide rotate-ccw icon in the current colour, hidden from screen readers', () => {
    const svg = mountButton('icon').querySelector('svg')!
    expect(svg.namespaceURI).toBe('http://www.w3.org/2000/svg')
    expect(['stroke', 'stroke-width', 'fill', 'aria-hidden', 'focusable'].map(name => svg.getAttribute(name))).toEqual([
      'currentColor',
      '2.5',
      'none',
      'true',
      'false',
    ])
    expect(Array.from(svg.querySelectorAll('path'), path => path.getAttribute('d'))).toEqual([
      'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8',
      'M3 3v5h5',
    ])
  })

  it.each([['text'], ['icon']] as const)('resets on click (%s)', variant => {
    const onReset = vi.fn()
    mountButton(variant, onReset).click()
    expect(onReset).toHaveBeenCalledOnce()
  })
})
