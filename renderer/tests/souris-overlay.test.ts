// Lancer : npm test (dans renderer/). Teste le code de main/src/windowing : il n'a pas de dépendance à Electron.
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { optionsSouris } from '../../main/src/windowing/sourisOverlay.ts'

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
