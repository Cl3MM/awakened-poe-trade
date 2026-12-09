// Lancer : npm test (dans renderer/)
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { decalerAncre } from '../src/web/overlay/deplacement.ts'

test('glisser de 10 % de la largeur décale l\'ancre de 10 points, quelle que soit la taille de l\'écran', () => {
  assert.deepEqual(decalerAncre({ x: 50, y: 20 }, 192, 0, 1920, 1080), { x: 60, y: 20 })
  assert.deepEqual(decalerAncre({ x: 50, y: 20 }, 128, 0, 1280, 720), { x: 60, y: 20 })
})

test('glisser vers le haut ou la gauche diminue x et y', () => {
  assert.deepEqual(decalerAncre({ x: 50, y: 50 }, -192, -108, 1920, 1080), { x: 40, y: 40 })
})

test('la fenêtre ne sort jamais de l\'écran : l\'ancre reste entre 0 et 100', () => {
  assert.deepEqual(decalerAncre({ x: 95, y: 5 }, 1000, -1000, 1920, 1080), { x: 100, y: 0 })
})

test('une fenêtre d\'écran de taille nulle laisse l\'ancre en place', () => {
  assert.deepEqual(decalerAncre({ x: 30, y: 40 }, 50, 50, 0, 0), { x: 30, y: 40 })
})
