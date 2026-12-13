import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  isOrchestraLanguage,
  readOrchestraLanguage,
  saveOrchestraLanguage
} from '../source/overlay/src/renderer/src/components/orchestra/plugin-frame/orchestra-plugin-language.ts'

const catalogs = (locale) => JSON.parse(readFileSync(
  new URL(`../source/overlay/config/scripts/orchestra-plugin/orchestra-${locale}.json`, import.meta.url),
  'utf8'
))

function leaves(tree, prefix = '') {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key
    return typeof value === 'string' ? [[path, value]] : leaves(value, path)
  })
}

test('embedded Orchestra catalogs have the same keys and interpolation parameters', () => {
  const ru = new Map(leaves(catalogs('ru')))
  const zh = new Map(leaves(catalogs('zh')))
  assert.deepEqual([...ru.keys()].sort(), [...zh.keys()].sort())
  for (const [key, value] of ru) {
    assert.ok(value.trim(), key)
    const tokens = (text) => (text.match(/\{\{\w+\}\}/g) ?? []).sort()
    assert.deepEqual(tokens(value), tokens(zh.get(key)), key)
  }
})

test('English is saved, and missing or inaccessible storage resolves to Russian', (t) => {
  let saved = null
  const key = 'orchestra.interfaceLanguage'
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  })
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem(name) { assert.equal(name, key); return saved },
      setItem(name, value) { assert.equal(name, key); saved = value }
    }
  })
  assert.equal(readOrchestraLanguage(), 'ru')
  assert.equal(saveOrchestraLanguage('en'), true)
  assert.equal(readOrchestraLanguage(), 'en')
  assert.equal(isOrchestraLanguage('en-US'), false)
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new Error('opaque origin') }
  })
  assert.equal(readOrchestraLanguage(), 'ru')
  assert.equal(saveOrchestraLanguage('en'), false)
})
