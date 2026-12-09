// Lancer : npm test (dans renderer/)
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { ajouterRecherche, libelle, supprimerRecherche, type Recherche } from '../src/web/stash-search/recherches.ts'

const r = (id: number, name = '', text = 'x'): Recherche => ({ id, name, text, hotkey: null })

test('une recherche ajoutée prend un identifiant que personne n\'a, même après une suppression', () => {
  const liste = [r(1), r(3)]
  assert.equal(ajouterRecherche(liste).at(-1)!.id, 4)
})

test('ajouter à une liste vide donne l\'identifiant 1, avec un nom à modifier et un texte vide', () => {
  const [nouvelle] = ajouterRecherche([])
  assert.deepEqual(nouvelle, { id: 1, name: 'Nouvelle recherche', text: '', hotkey: null })
})

test('ajouter ne modifie pas la liste reçue (elle vient de la config)', () => {
  const liste = [r(1)]
  ajouterRecherche(liste)
  assert.equal(liste.length, 1)
})

test('supprimer retire seulement la recherche demandée, et garde les raccourcis des autres', () => {
  const liste = [{ ...r(1), hotkey: 'F2' }, r(2), r(3)]
  const reste = supprimerRecherche(liste, 2)
  assert.deepEqual(reste.map(x => x.id), [1, 3])
  assert.equal(reste[0].hotkey, 'F2')
})

test('le libellé est le nom choisi, ou le texte cherché quand le nom est vide ou blanc', () => {
  assert.equal(libelle(r(1, 'Cartes', '"Pack Size: +3"')), 'Cartes')
  assert.equal(libelle(r(1, '  ', 'Currency')), 'Currency')
})
