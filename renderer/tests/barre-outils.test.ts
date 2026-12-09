// Lancer : npm test (dans renderer/)
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { basculerRetire, lireTitre, outilsDeLaBarre } from '../src/web/overlay/barre-outils.ts'

const w = (wmId: number, wmFlags: string[] = []) => ({ wmId, wmFlags })

test('la barre ignore les widgets que le menu écarte (menu, réglages, cadres de prix)', () => {
  const widgets = [w(1, ['menu::skip']), w(2), w(3, ['invisible-on-blur'])]
  assert.deepEqual(outilsDeLaBarre(widgets, []).map(x => x.wmId), [2, 3])
})

test('un outil retiré de la barre disparaît de la barre mais le widget reste dans la liste', () => {
  const widgets = [w(2), w(3)]
  assert.deepEqual(outilsDeLaBarre(widgets, [2]).map(x => x.wmId), [3])
  assert.equal(widgets.length, 2)
})

test('cocher puis décocher un outil rend la liste de départ', () => {
  const retires = basculerRetire([], 5)
  assert.deepEqual(retires, [5])
  assert.deepEqual(basculerRetire(retires, 5), [])
})

test('basculerRetire ne modifie pas la liste reçue (elle vient de la config)', () => {
  const depart = [1]
  basculerRetire(depart, 2)
  assert.deepEqual(depart, [1])
})

test('le titre « {icon=fa-x} Nom » donne l\'icône et le nom', () => {
  assert.deepEqual(lireTitre('{icon=fa-calculator} Calculette', 7), { icone: 'fa-calculator', nom: 'Calculette' })
})

test('un titre sans icône reste un nom ; un titre vide retombe sur #id', () => {
  assert.deepEqual(lireTitre('Map rolling', 7), { icone: undefined, nom: 'Map rolling' })
  assert.deepEqual(lireTitre('', 7), { icone: undefined, nom: '#7' })
})

test('une icône sans nom n\'affiche que l\'icône', () => {
  assert.deepEqual(lireTitre('{icon=fa-video}', 7), { icone: 'fa-video', nom: undefined })
})
