// Lancer : npm test (dans renderer/)
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import {
  ajouter, creerEchange, filtrer, lireStockage, MAX_ECHANGES, supprimer, totaux,
  type Echange, type Saisie
} from '../src/web/journal-faustus/journal.ts'

const MAINTENANT = new Date('2026-12-07T10:00:00Z')

function saisie (surcharge: Partial<Saisie> = {}): Saisie {
  return { objet: 'Orb of Fusing', quantite: '370', prix: '0,4', devise: 'chaos', sens: 'achat', ...surcharge }
}

function echange (id: string, surcharge: Partial<Saisie> = {}): Echange {
  return creerEchange(saisie(surcharge), id, MAINTENANT)!
}

test('le total est arrondi au supérieur, car Faustus n\'échange que des unités entières', () => {
  // 37 × 0,4 divine = 14,8 : il faut 15 divines pour que l'ordre passe
  const e = echange('a', { quantite: '37', prix: '0,4', devise: 'divine' })
  assert.equal(e.total, 15)
})

test('le total neutralise les erreurs de flottant avant l\'arrondi', () => {
  // 10 × 0,7 vaut 7,000000000000001 en flottant : sans correction, le total serait 8
  assert.equal(echange('a', { quantite: '10', prix: '0.7' }).total, 7)
})

test('une saisie sans objet, ou avec une quantité ou un prix invalide, n\'enregistre rien', () => {
  assert.equal(creerEchange(saisie({ objet: '  ' }), 'a', MAINTENANT), null)
  assert.equal(creerEchange(saisie({ quantite: '' }), 'a', MAINTENANT), null)
  assert.equal(creerEchange(saisie({ quantite: '0' }), 'a', MAINTENANT), null)
  assert.equal(creerEchange(saisie({ prix: '-1' }), 'a', MAINTENANT), null)
  assert.equal(creerEchange(saisie({ prix: 'abc' }), 'a', MAINTENANT), null)
})

test('un nouvel échange passe en tête, le plus récent en haut', () => {
  const liste = ajouter(ajouter([], echange('premier')), echange('second'))
  assert.deepEqual(liste.map(e => e.id), ['second', 'premier'])
})

test('au-delà de 1000 échanges, les plus anciens sont purgés', () => {
  let liste: Echange[] = []
  for (let i = 0; i < MAX_ECHANGES + 5; i++) liste = ajouter(liste, echange(`e${i}`))
  assert.equal(liste.length, MAX_ECHANGES)
  assert.equal(liste[0].id, `e${MAX_ECHANGES + 4}`)
  assert.equal(liste.at(-1)!.id, 'e5')
})

test('la recherche par objet ignore la casse', () => {
  const liste = [
    echange('a', { objet: 'Orb of Fusing' }),
    echange('b', { objet: 'Divine Orb' }),
    echange('c', { objet: 'Exalted Shard' })
  ]
  assert.deepEqual(filtrer(liste, 'ORB OF').map(e => e.id), ['a'])
  assert.deepEqual(filtrer(liste, 'orb').map(e => e.id), ['a', 'b'])
  assert.equal(filtrer(liste, '  ').length, 3)
})

test('les totaux séparent les devises et les sens, sur la liste filtrée seulement', () => {
  const liste = [
    echange('a', { quantite: '370', prix: '0,4' }), // achat chaos 148
    echange('b', { objet: 'Divine Orb', quantite: '12', prix: '180', sens: 'vente' }), // vente chaos 2160
    echange('c', { objet: 'Exalted Orb', quantite: '37', prix: '0,4', devise: 'divine' }) // achat divine 15
  ]
  assert.deepEqual(totaux(liste), {
    chaos: { achat: 148, vente: 2160 },
    divine: { achat: 15, vente: 0 }
  })
  assert.deepEqual(totaux(filtrer(liste, 'orb of')), {
    chaos: { achat: 148, vente: 0 },
    divine: { achat: 0, vente: 0 }
  })
})

test('supprimer retire une seule ligne', () => {
  const liste = [echange('a'), echange('b')]
  assert.deepEqual(supprimer(liste, 'a').map(e => e.id), ['b'])
})

test('un stockage abîmé ou absent donne un journal vide, une ligne invalide est écartée', () => {
  assert.deepEqual(lireStockage(null), [])
  assert.deepEqual(lireStockage('{pas du json'), [])
  assert.deepEqual(lireStockage('{"a":1}'), [])
  const bon = echange('a')
  assert.deepEqual(lireStockage(JSON.stringify([bon, { id: 'x' }])), [bon])
})

test('le filtre Achats ne garde que les achats, Ventes que les ventes, Tous garde tout', () => {
  const liste = [echange('a'), echange('b', { sens: 'vente' }), echange('c')]
  assert.deepEqual(filtrer(liste, '', 'achat').map(e => e.id), ['a', 'c'])
  assert.deepEqual(filtrer(liste, '', 'vente').map(e => e.id), ['b'])
  assert.equal(filtrer(liste, '', 'tous').length, 3)
})

test('le filtre de type se combine avec la recherche par objet', () => {
  const liste = [
    echange('a', { objet: 'Divine Orb' }),
    echange('b', { objet: 'Divine Orb', sens: 'vente' }),
    echange('c', { objet: 'Exalted Orb' })
  ]
  assert.deepEqual(filtrer(liste, 'divine', 'vente').map(e => e.id), ['b'])
})

test('les totaux séparent dépensé et reçu par monnaie, sans mélanger chaos et divine', () => {
  const liste = [
    echange('a', { quantite: '10', prix: '5' }),
    echange('b', { quantite: '2', prix: '3', sens: 'vente' }),
    echange('c', { quantite: '1', prix: '2', devise: 'divine' })
  ]
  const somme = totaux(liste)
  assert.deepEqual(somme.chaos, { achat: 50, vente: 6 })
  assert.deepEqual(somme.divine, { achat: 2, vente: 0 })
})
