// Lancer : npm test (dans renderer/)
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { infoMonnaie, MONNAIES } from '../src/web/calculette/monnaies.ts'

test('la calculette propose chaos, divine, exalted et annulment', () => {
  assert.deepEqual(MONNAIES.map(m => m.id), ['chaos', 'divine', 'exalted', 'annulment'])
})

test('chaque monnaie a une abréviation distincte pour le total affiché', () => {
  const courts = MONNAIES.map(m => m.court)
  assert.equal(new Set(courts).size, courts.length)
})

test('une monnaie inconnue (ancienne config) retombe sur le chaos au lieu de casser la barre', () => {
  assert.equal(infoMonnaie('vaal').id, 'chaos')
  assert.equal(infoMonnaie('').id, 'chaos')
})

test('une monnaie enregistrée est retrouvée telle quelle', () => {
  assert.equal(infoMonnaie('annulment').nom, 'Annulment')
})
