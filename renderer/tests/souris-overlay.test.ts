// Lancer : npm test (dans renderer/). Teste le code de main/src/windowing : il n'a pas de dépendance à Electron.
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { optionsSouris, pointDansZone } from '../../main/src/windowing/sourisOverlay.ts'

const JEU = { jeuActif: true, overlayInteractif: false, survolWidgetEpingle: false }

test('jeu actif, souris hors de la calculette : les clics passent au jeu', () => {
  assert.deepEqual(optionsSouris(JEU), { ignorer: true, transmettre: true })
})

test('jeu actif, souris sur la calculette épinglée : l\'overlay prend le clic', () => {
  assert.equal(optionsSouris({ ...JEU, survolWidgetEpingle: true }).ignorer, false)
})

test('overlay interactif : il prend toujours la souris, survol ou non', () => {
  const interactif = { ...JEU, jeuActif: false, overlayInteractif: true }
  assert.equal(optionsSouris(interactif).ignorer, false)
  assert.equal(optionsSouris({ ...interactif, survolWidgetEpingle: true }).ignorer, false)
})

test('jeu inactif et overlay non interactif : un survol resté en mémoire ne vole pas la souris', () => {
  const rien = { jeuActif: false, overlayInteractif: false, survolWidgetEpingle: true }
  assert.equal(optionsSouris(rien).ignorer, true)
})

test('le transmis (forward) n\'est actif que quand l\'overlay ignore les clics', () => {
  assert.equal(optionsSouris(JEU).transmettre, true)
  assert.equal(optionsSouris({ ...JEU, survolWidgetEpingle: true }).transmettre, false)
})

const CALCULETTE = { x: 100, y: 20, largeur: 300, hauteur: 30 }

test('curseur sur la calculette épinglée : survol détecté, bords compris côté haut-gauche', () => {
  assert.equal(pointDansZone({ x: 250, y: 35 }, CALCULETTE), true)
  assert.equal(pointDansZone({ x: 100, y: 20 }, CALCULETTE), true)
})

test('curseur juste à côté de la calculette : pas de survol, le clic reste au jeu', () => {
  assert.equal(pointDansZone({ x: 400, y: 35 }, CALCULETTE), false)
  assert.equal(pointDansZone({ x: 250, y: 50 }, CALCULETTE), false)
  assert.equal(pointDansZone({ x: 99, y: 35 }, CALCULETTE), false)
})

test('calculette non épinglée ou masquée (zone absente) : jamais de survol', () => {
  assert.equal(pointDansZone({ x: 250, y: 35 }, null), false)
})
