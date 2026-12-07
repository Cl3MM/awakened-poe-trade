// Lancer : npm test (dans renderer/), ou node --test tests/
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { lireNombre, calculerTotal, formaterTotal } from '../src/web/calculette/calcul.ts'

test('lireNombre accepte un entier et un décimal à point ou à virgule', () => {
  assert.equal(lireNombre('370'), 370)
  assert.equal(lireNombre('0.5'), 0.5)
  assert.equal(lireNombre('0,5'), 0.5)
  assert.equal(lireNombre(' 25 '), 25)
})

test('lireNombre ignore les séparateurs de milliers (espaces, virgules anglaises)', () => {
  assert.equal(lireNombre('9 250'), 9250)
  assert.equal(lireNombre('9\u202F250'), 9250)
  assert.equal(lireNombre('1,000,000'), 1000000)
  assert.equal(lireNombre('9,250.5'), 9250.5)
  assert.equal(lireNombre('9.250,5'), 9250.5)
})

test('lireNombre rend null pour une saisie vide, négative ou invalide', () => {
  for (const saisie of ['', '   ', 'abc', '12a', '-3', '1.2.3', '1,2,3.4.5', ',', '.']) {
    assert.equal(lireNombre(saisie), null, `saisie « ${saisie} »`)
  }
})

test('calculerTotal multiplie quantité et prix unitaire', () => {
  assert.deepEqual(calculerTotal('370', '25'), { exact: 9250, aPayer: 9250 })
})

test('calculerTotal arrondit au supérieur pour Faustus, qui ne prend que des unités entières', () => {
  // 37 × 0,4 divine = 14,8 : il faut donner 15 divines pour que l'ordre passe
  assert.deepEqual(calculerTotal('37', '0,4'), { exact: 14.8, aPayer: 15 })
})

test('calculerTotal neutralise les erreurs de virgule flottante avant l’arrondi', () => {
  // 3 × 0,1 vaut 0,30000000000000004 en flottant ; 10 × 0,7 vaut 7,000000000000001
  assert.deepEqual(calculerTotal('3', '0.1'), { exact: 0.3, aPayer: 1 })
  assert.deepEqual(calculerTotal('10', '0.7'), { exact: 7, aPayer: 7 })
})

test('calculerTotal rend null si un des deux champs est vide ou invalide', () => {
  assert.equal(calculerTotal('', '25'), null)
  assert.equal(calculerTotal('370', ''), null)
  assert.equal(calculerTotal('370', 'x'), null)
})

test('formaterTotal groupe les milliers et garde au plus deux décimales', () => {
  assert.equal(formaterTotal(9250), '9\u202F250')
  assert.equal(formaterTotal(14.8), '14,8')
  assert.equal(formaterTotal(1 / 3), '0,33')
  assert.equal(formaterTotal(null), '–')
})
