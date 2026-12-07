// Lancer : npm test (dans renderer/). Teste le code de main/ : il n'a pas de dépendance à Electron.
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { candidatsCrossOver, listerBouteilles } from '../../main/src/host-files/crossover.ts'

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
