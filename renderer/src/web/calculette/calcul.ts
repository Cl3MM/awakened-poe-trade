// Calcul pur de la calculette : aucune dépendance, pour être testé avec `node --test`.

export interface Total {
  exact: number
  // Faustus n'échange que des unités entières : on arrondit au supérieur
  // pour que l'ordre soit toujours couvert.
  aPayer: number
}

const ESPACES = /[\s\u00A0\u202F_]/g

// Accepte « 370 », « 0,5 », « 0.5 », « 9 250 », « 1,000,000 », « 9,250.5 », « 9.250,5 ».
// Une seule virgule ou un seul point seul : séparateur décimal.
// Rend null pour une saisie vide, négative ou mal formée.
export function lireNombre (saisie: string): number | null {
  const texte = saisie.replace(ESPACES, '')
  if (!/^\d[\d.,]*$/.test(texte) && !/^[.,]\d+$/.test(texte)) return null

  const normalise = normaliserSeparateurs(texte)
  if (normalise === null) return null

  const nombre = Number(normalise)
  return Number.isFinite(nombre) ? nombre : null
}

// Rend le nombre écrit avec un point décimal et sans séparateur de milliers.
function normaliserSeparateurs (texte: string): string | null {
  const dernierPoint = texte.lastIndexOf('.')
  const derniereVirgule = texte.lastIndexOf(',')

  if (dernierPoint >= 0 && derniereVirgule >= 0) {
    const decimal = dernierPoint > derniereVirgule ? '.' : ','
    const milliers = decimal === '.' ? ',' : '.'
    const [entier, decimales, ...reste] = texte.split(decimal)
    if (reste.length > 0) return null
    const sansMilliers = retirerMilliers(entier, milliers)
    return sansMilliers === null ? null : `${sansMilliers}.${decimales}`
  }

  const separateur = dernierPoint >= 0 ? '.' : ','
  const morceaux = texte.split(separateur)
  if (morceaux.length === 2) return morceaux.join('.')
  return retirerMilliers(texte, separateur)
}

// « 1,000,000 » donne « 1000000 » ; chaque groupe après le premier doit avoir 3 chiffres.
function retirerMilliers (texte: string, separateur: string): string | null {
  const [tete, ...groupes] = texte.split(separateur)
  if (tete === '' || groupes.some(groupe => !/^\d{3}$/.test(groupe))) return null
  return tete + groupes.join('')
}

export function calculerTotal (quantite: string, prixUnitaire: string): Total | null {
  const q = lireNombre(quantite)
  const p = lireNombre(prixUnitaire)
  if (q === null || p === null) return null

  // Arrondi au millionième : efface les erreurs de flottant (3 × 0,1 = 0,30000000000000004).
  const exact = Math.round(q * p * 1e6) / 1e6
  return { exact, aPayer: Math.ceil(exact) }
}

const FORMAT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })

export function formaterTotal (valeur: number | null): string {
  return valeur === null ? '–' : FORMAT.format(valeur)
}
