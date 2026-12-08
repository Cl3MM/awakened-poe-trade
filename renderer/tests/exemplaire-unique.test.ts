// Lancer : npm test (dans renderer/).
// Pourquoi : cliquer « Ajouter » pour rouvrir un widget en créait un nouvel exemplaire à chaque fois
// (4 rejeux de mort empilés dans la barre le 08/12/2026).
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { exemplaireARouvrir } from '../src/web/overlay/exemplaire-unique.ts'

const widget = (wmId: number, wmType: string) =>
  ({ wmId, wmType, wmTitle: '', wmWants: 'hide' as const, wmZorder: null, wmFlags: [] })

test('widget à exemplaire unique déjà présent : on rouvre celui-là au lieu d\'en créer un', () => {
  const widgets = [widget(1, 'menu'), widget(18, 'rejeu-mort')]
  assert.equal(exemplaireARouvrir(widgets, 'rejeu-mort')?.wmId, 18)
})

test('widget à exemplaire unique absent : rien à rouvrir, on le crée', () => {
  assert.equal(exemplaireARouvrir([widget(1, 'menu')], 'calculette'), undefined)
})

test('widget fait pour plusieurs exemplaires (recherche de coffre) : on en crée toujours un nouveau', () => {
  assert.equal(exemplaireARouvrir([widget(4, 'stash-search')], 'stash-search'), undefined)
})
