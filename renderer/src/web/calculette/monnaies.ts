// Monnaies proposées par la calculette : données pures, testées avec `node --test`.

export type Monnaie = 'chaos' | 'divine' | 'exalted' | 'annulment'

export interface InfoMonnaie {
  id: Monnaie
  nom: string
  // Abréviation affichée derrière le total.
  court: string
  // Picto dessiné en SVG (cercle extérieur, cœur, symbole).
  bord: string
  coeur: string
  encre: string
  trace: string
}

export const MONNAIES: InfoMonnaie[] = [
  { id: 'chaos', nom: 'Chaos', court: 'c', bord: '#c8902e', coeur: '#e7b54a', encre: '#7a4e12', trace: 'M12 6.5a5.5 5.5 0 1 0 5.5 5.5M12 9a3 3 0 1 0 3 3' },
  { id: 'divine', nom: 'Divine', court: 'd', bord: '#8fb4e0', coeur: '#e9f1fb', encre: '#4c7fc0', trace: 'M12 6v12M6 12h12M8.5 8.5l7 7M15.5 8.5l-7 7' },
  { id: 'exalted', nom: 'Exalted', court: 'ex', bord: '#9aa6b8', coeur: '#d9dfe8', encre: '#4e5a6c', trace: 'M8 15l4-6 4 6M9.5 12.5h5' },
  { id: 'annulment', nom: 'Annulment', court: 'annul', bord: '#b9c4d4', coeur: '#f3f6fa', encre: '#6b7a90', trace: 'M8 16L16 8M9 9a4 4 0 0 1 6 0' }
]

// Une valeur inconnue (ancienne config, saisie abîmée) retombe sur le chaos.
export function infoMonnaie (id: string): InfoMonnaie {
  return MONNAIES.find(m => m.id === id) ?? MONNAIES[0]
}
