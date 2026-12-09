// Lancer : npm test (dans renderer/)
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import {
  ajouterClip, dureeValide, DUREES_CLIP, genererMotDePasse, imageSuivante, limiterVitesse, lireStockage,
  MAX_CLIPS, parserPersonnages, urlClip, type Clip
} from '../src/web/rejeu-mort/rejeu.ts'
import { delaiReessai } from '../../main/src/obs/reessai.ts'

const clip = (n: number): Clip => ({ chemin: `/v/${n}.mp4`, heure: `2026-12-07T17:${String(n).padStart(2, '0')}:00Z`, personnage: 'Coven' })

test('le dernier clip passe en tête et la liste est bornée', () => {
  let liste: Clip[] = []
  for (let n = 0; n < MAX_CLIPS + 3; n++) liste = ajouterClip(liste, clip(n))
  assert.equal(liste.length, MAX_CLIPS)
  assert.equal(liste[0].chemin, '/v/12.mp4')
  assert.equal(liste.at(-1)?.chemin, '/v/3.mp4')
})

test('un clip déjà listé n\'est pas dupliqué', () => {
  const liste = ajouterClip(ajouterClip([], clip(1)), clip(1))
  assert.equal(liste.length, 1)
})

test('stockage corrompu ou mal formé : liste vide, entrées invalides écartées', () => {
  assert.deepEqual(lireStockage('pas du json'), [])
  assert.deepEqual(lireStockage('{"a":1}'), [])
  assert.deepEqual(lireStockage(JSON.stringify([clip(1), { chemin: 3 }])), [clip(1)])
})

test('la vitesse reste entre 0,25 et 1', () => {
  assert.equal(limiterVitesse(0.1), 0.25)
  assert.equal(limiterVitesse(2), 1)
  assert.equal(limiterVitesse(0.5), 0.5)
})

test('avance et recul d\'une image (1/30 s) sans sortir de la vidéo', () => {
  assert.ok(Math.abs(imageSuivante(1, 1, 20) - (1 + 1 / 30)) < 1e-9)
  assert.ok(Math.abs(imageSuivante(1, -1, 20) - (1 - 1 / 30)) < 1e-9)
  assert.equal(imageSuivante(0, -1, 20), 0)
  assert.equal(imageSuivante(20, 1, 20), 20)
})

test('noms de personnages : virgules et retours à la ligne, espaces retirés', () => {
  assert.deepEqual(parserPersonnages(' Coven , Autre\nTroisieme,, '), ['Coven', 'Autre', 'Troisieme'])
  assert.deepEqual(parserPersonnages('  '), [])
})

test('le chemin du clip est encodé dans l\'URL de la route', () => {
  assert.equal(urlClip('/a b/c&d.mp4'), '/rejeu/clip?chemin=%2Fa%20b%2Fc%26d.mp4')
})

test('mot de passe généré : 32 caractères hexadécimaux, différent à chaque appel', () => {
  const a = genererMotDePasse()
  assert.match(a, /^[0-9a-f]{32}$/)
  assert.notEqual(a, genererMotDePasse())
})

test('durée du tampon : valeur absurde remplacée par 20 s', () => {
  assert.equal(dureeValide(30), 30)
  assert.equal(dureeValide(0), 20)
  assert.equal(dureeValide(100000), 20)
  assert.equal(dureeValide(NaN), 20)
})

test('réessai : délai qui double avec le hasard, plafonné à 30 s', () => {
  assert.equal(delaiReessai(0, 1), 1000)
  assert.equal(delaiReessai(0, 0), 500)
  assert.equal(delaiReessai(2, 1), 4000)
  assert.equal(delaiReessai(20, 1), 30000)
})

test('les durées proposées sur le widget sont toutes acceptées par les réglages', () => {
  // Une durée du widget refusée par dureeValide retomberait sur 20 s sans prévenir.
  for (const d of DUREES_CLIP) assert.equal(dureeValide(d), d)
  assert.deepEqual(DUREES_CLIP, [10, 20, 30])
})
