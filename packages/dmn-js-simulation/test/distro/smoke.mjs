/**
 * Distro smoke test: import the *built* bundle (both ESM and CJS) and assert the
 * public API is present. Guards against a broken build / exports map even when
 * the source tests are green. Also asserts that the bundles import only declared
 * packages: inside this repo an undeclared one resolves through hoisting, for npm
 * users it does not. Run after `npm run build`.
 */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { createRequire, isBuiltin } from 'node:module'
import { parseAst } from 'rollup/parseAst'

const require = createRequire(import.meta.url)

const distUrl = new URL('../../dist/', import.meta.url)
const { dependencies, peerDependencies } = require('../../package.json')
const declaredPackages = new Set(Object.keys({ ...dependencies, ...peerDependencies }))

function importedSpecifiers(node) {
  if (node === null || typeof node !== 'object') return []
  const isRequire = node.type === 'CallExpression' && node.callee.name === 'require'
  const source = isRequire ? node.arguments[0] : node.source
  const nested = Object.values(node).flatMap(importedSpecifiers)
  return typeof source?.value === 'string' ? [source.value, ...nested] : nested
}

function packageName(specifier) {
  return specifier.split('/', specifier.startsWith('@') ? 2 : 1).join('/')
}

const bundles = readdirSync(distUrl).filter(file => /\.[cm]?js$/.test(file))

const undeclaredImports = bundles.flatMap(bundle =>
  importedSpecifiers(parseAst(readFileSync(new URL(bundle, distUrl), 'utf8')))
    .filter(specifier => !specifier.startsWith('.') && !isBuiltin(specifier))
    .map(packageName)
    .filter(name => !declaredPackages.has(name))
    .map(name => `dist/${bundle} imports "${name}"`),
)
assert.equal(undeclaredImports.join('\n'), '', 'bundles import packages in neither dependencies nor peerDependencies')

const expected = [
  'DecisionTableEvaluator',
  'DecisionRequirementsDiagramEvaluator',
  'HitPolicyResolver',
  'DmnXmlReader',
  'DmnModdleReader',
  'SimulationStore',
  'ModelerBridge',
  'coerceValue',
  'evaluateUnaryTest',
  'evaluateExpression',
  'isNumericType',
]

const esm = await import('../../dist/index.js')
const cjs = require('../../dist/index.cjs')

for (const name of expected) {
  assert.equal(typeof esm[name], 'function', `ESM bundle is missing export "${name}"`)
  assert.equal(typeof cjs[name], 'function', `CJS bundle is missing export "${name}"`)
}

// The default export exposes the dmn-js modules with the expected didi shape.
for (const [label, mod] of [
  ['ESM', esm.default],
  ['CJS', cjs.default],
]) {
  assert.ok(mod && mod.decisionTable, `${label} default export is missing .decisionTable module`)
  assert.ok(mod.decisionRequirementsDiagram, `${label} default export is missing .decisionRequirementsDiagram module`)
  const table = mod.decisionTable
  assert.ok(Array.isArray(table.__init__), `${label} decisionTable module has no __init__`)
  assert.ok(Array.isArray(table.dmnSimulationTable), `${label} decisionTable module has no service entry`)
  assert.ok(
    Array.isArray(mod.decisionRequirementsDiagram.dmnSimulationDecisionRequirementsDiagram),
    `${label} decisionRequirementsDiagram module has no service entry`,
  )
  for (const [view, viewModule] of [
    ['decisionTable', table],
    ['decisionRequirementsDiagram', mod.decisionRequirementsDiagram],
  ]) {
    const [kind, Service] = viewModule.dmnSimulation ?? []
    assert.equal(kind, 'type', `${label} ${view} module has no dmnSimulation service`)
    for (const member of ['toggle', 'isActive', 'isAvailable']) {
      assert.equal(
        typeof Service.prototype[member],
        'function',
        `${label} ${view} dmnSimulation service lacks ${member}`,
      )
    }
  }
}

console.log(
  `distro smoke ok — only declared imports, core + store + didi modules + dmnSimulation service present in ESM + CJS`,
)
