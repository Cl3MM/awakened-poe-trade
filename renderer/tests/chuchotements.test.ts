// Lancer : npm test (dans renderer/)
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import {
  extraireHorodatage, libelleHeure, creerChuchotement, ajouter, ordonner, basculerEpingle,
  supprimer, viderNonEpingles, lireStockage, purger, MAX_NON_EPINGLES, type Chuchotement
} from '../src/web/chuchotements/historique.ts'

function chuchotement (id: string, epingle = false): Chuchotement {
  return { id, horodatage: '', acheteur: `acheteur-${id}`, objet: 'Chaos Orb', prix: { montant: 1, devise: 'divine' }, epingle }
}

const LIGNE = '2026/12/07 16:50:12 1234567 abc [INFO Client 123] @From Acheteur: Hi, I would like to buy your Tabula Rasa Simple Robe listed for 10 chaos in Settlers (stash tab "~price 10 chaos"; position: left 3, top 5)'

test('extraireHorodatage lit le préfixe de la ligne du journal', () => {
  assert.equal(extraireHorodatage(LIGNE), '2026/12/07 16:50:12')
  assert.equal(extraireHorodatage('pas de préfixe'), '')
  assert.equal(extraireHorodatage('26/12/07 16:50:12 x'), '')
})

test('libelleHeure montre l’heure seule le jour même, avec la date sinon', () => {
  const maintenant = new Date(2026, 11, 7, 18, 0, 0)
  assert.equal(libelleHeure('2026/12/07 16:50:12', maintenant), '16:50:12')
  assert.equal(libelleHeure('2026/12/06 23:59:01', maintenant), '06/12 23:59')
  assert.equal(libelleHeure('2025/12/07 16:50:12', maintenant), '07/12 16:50')
  assert.equal(libelleHeure('', maintenant), '')
})

test('creerChuchotement reprend acheteur, objet, prix, onglet et position', () => {
  const entree = {
    charName: 'Acheteur',
    trade: {
      item: { name: 'Tabula Rasa Simple Robe' },
      price: { name: 'chaos', amount: 10 },
      tab: { name: '~price 10 chaos', left: 3, top: 5 }
    }
  }
  assert.deepEqual(creerChuchotement(LIGNE, entree, 'a1'), {
    id: 'a1',
    horodatage: '2026/12/07 16:50:12',
    acheteur: 'Acheteur',
    objet: 'Tabula Rasa Simple Robe',
    quantite: undefined,
    prix: { montant: 10, devise: 'chaos' },
    onglet: { nom: '~price 10 chaos', gauche: 3, haut: 5 },
    epingle: false
  })
})

test('creerChuchotement garde la quantité d’un achat en lot, sans onglet', () => {
  const entree = {
    charName: 'Acheteur',
    trade: { item: { name: 'Citadel Map (T17)', amount: 3 }, price: { name: 'Chaos Orb', amount: 30 } }
  }
  const c = creerChuchotement(LIGNE, entree, 'b1')!
  assert.equal(c.quantite, 3)
  assert.equal(c.onglet, undefined)
})

test('creerChuchotement ignore tout ce qui n’est pas une demande d’achat', () => {
  assert.equal(creerChuchotement(LIGNE, undefined, 'x'), null)
  assert.equal(creerChuchotement(LIGNE, { charName: 'Ami' }, 'x'), null)
})

test('ajouter met le plus récent en tête', () => {
  const liste = ajouter(ajouter([], chuchotement('1')), chuchotement('2'))
  assert.deepEqual(liste.map(c => c.id), ['2', '1'])
})

test('le plafond purge les plus anciens non épinglés, jamais les épinglés', () => {
  let liste: Chuchotement[] = [chuchotement('ancien-epingle', true)]
  for (let i = 0; i < MAX_NON_EPINGLES + 50; i++) liste = ajouter(liste, chuchotement(`n${i}`))
  const nonEpingles = liste.filter(c => !c.epingle)
  assert.equal(nonEpingles.length, MAX_NON_EPINGLES)
  assert.equal(nonEpingles[0].id, `n${MAX_NON_EPINGLES + 49}`)
  assert.equal(nonEpingles.at(-1)!.id, 'n50', 'les 50 plus anciens sont partis')
  assert.ok(liste.some(c => c.id === 'ancien-epingle'), 'l’épinglé, le plus ancien de tous, reste')
})

test('les épinglés ne comptent pas dans les 200 : 3 épinglés + 200 autres tiennent tous', () => {
  const liste = [
    ...Array.from({ length: 200 }, (_, i) => chuchotement(`n${i}`)),
    ...['e1', 'e2', 'e3'].map(id => chuchotement(id, true))
  ]
  assert.equal(purger(liste).length, 203)
})

test('ordonner place les épinglés en haut, chacun du plus récent au plus ancien', () => {
  const liste = [chuchotement('4'), chuchotement('3', true), chuchotement('2'), chuchotement('1', true)]
  assert.deepEqual(ordonner(liste).map(c => c.id), ['3', '1', '4', '2'])
})

test('basculerEpingle épingle puis désépingle sans toucher les autres lignes', () => {
  const liste = [chuchotement('2'), chuchotement('1')]
  const epingle = basculerEpingle(liste, '1')
  assert.deepEqual(epingle.map(c => c.epingle), [false, true])
  assert.deepEqual(basculerEpingle(epingle, '1').map(c => c.epingle), [false, false])
})

test('supprimer retire une seule ligne, même épinglée', () => {
  const liste = [chuchotement('3'), chuchotement('2', true), chuchotement('1')]
  assert.deepEqual(supprimer(liste, '2').map(c => c.id), ['3', '1'])
})

test('viderNonEpingles garde exactement les épinglés', () => {
  const liste = [chuchotement('3'), chuchotement('2', true), chuchotement('1')]
  assert.deepEqual(viderNonEpingles(liste).map(c => c.id), ['2'])
})

test('lireStockage relit ce qui a été écrit et se remet d’un contenu abîmé', () => {
  const liste = [chuchotement('2', true), chuchotement('1')]
  assert.deepEqual(lireStockage(JSON.stringify(liste)), liste)
  assert.deepEqual(lireStockage(null), [])
  assert.deepEqual(lireStockage('{pas du json'), [])
  assert.deepEqual(lireStockage('{"a":1}'), [])
  assert.deepEqual(lireStockage(JSON.stringify([{ id: 1 }, chuchotement('ok')])).map(c => c.id), ['ok'])
})
