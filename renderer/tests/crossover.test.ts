// Lancer : npm test (dans renderer/). Teste le code de main/ : il n'a pas de dépendance à Electron.
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm, utimes } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { candidatsCrossOver, listerBouteilles, journalLePlusRecent } from '../../main/src/host-files/crossover.ts'

const BOUTEILLES = '/Users/joueur/Library/Application Support/CrossOver/Bottles'

test('chaque bouteille donne les deux emplacements du journal : standalone GGG puis Steam', () => {
  assert.deepEqual(candidatsCrossOver('/Users/joueur', ['Path of Exile']), [
    `${BOUTEILLES}/Path of Exile/drive_c/Program Files (x86)/Grinding Gear Games/Path of Exile/logs/Client.txt`,
    `${BOUTEILLES}/Path of Exile/drive_c/Program Files (x86)/Steam/steamapps/common/Path of Exile/logs/Client.txt`
  ])
})

test('plusieurs bouteilles donnent leurs candidats dans l’ordre, sans mélanger les bouteilles', () => {
  const candidats = candidatsCrossOver('/Users/joueur', ['A', 'B'])
  assert.equal(candidats.length, 4)
  assert.ok(candidats[0].includes('/Bottles/A/') && candidats[1].includes('/Bottles/A/'))
  assert.ok(candidats[2].includes('/Bottles/B/') && candidats[3].includes('/Bottles/B/'))
})

test('aucune bouteille donne aucun candidat', () => {
  assert.deepEqual(candidatsCrossOver('/Users/joueur', []), [])
})

test('listerBouteilles rend les dossiers triés et ignore les fichiers', async () => {
  const home = await mkdtemp(join(tmpdir(), 'apt-crossover-'))
  try {
    const dossier = join(home, 'Library/Application Support/CrossOver/Bottles')
    await mkdir(join(dossier, 'Zeta'), { recursive: true })
    await mkdir(join(dossier, 'Path of Exile'))
    await writeFile(join(dossier, 'notes.txt'), '')
    assert.deepEqual(await listerBouteilles(home), ['Path of Exile', 'Zeta'])
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('listerBouteilles rend une liste vide quand CrossOver n’est pas installé', async () => {
  const home = await mkdtemp(join(tmpdir(), 'apt-crossover-'))
  try {
    assert.deepEqual(await listerBouteilles(home), [])
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

// Cas réel de Clément : un vieux journal du client Mac natif (2024) reste à côté de celui
// de la bouteille, écrit chaque jour. Le refus d'ambiguïté de l'amont ne lirait alors rien.
test('journalLePlusRecent choisit le journal écrit le plus récemment et ignore les absents', async () => {
  const dossier = await mkdtemp(join(tmpdir(), 'apt-journal-'))
  try {
    const ancien = join(dossier, 'natif.txt')
    const recent = join(dossier, 'bouteille.txt')
    await writeFile(ancien, '')
    await writeFile(recent, '')
    await utimes(ancien, new Date('2024-11-20'), new Date('2024-11-20'))
    await utimes(recent, new Date('2026-12-07'), new Date('2026-12-07'))
    assert.equal(await journalLePlusRecent([ancien, join(dossier, 'absent.txt'), recent]), recent)
  } finally {
    await rm(dossier, { recursive: true, force: true })
  }
})

test('journalLePlusRecent rend null quand aucun journal n’existe', async () => {
  assert.equal(await journalLePlusRecent(['/nulle/part/Client.txt']), null)
})
