// Logique pure de l'historique des chuchotements : aucune dépendance, pour être testée avec `node --test`.

export const MAX_NON_EPINGLES = 200

export interface Chuchotement {
  id: string
  // Préfixe de la ligne du journal, « 2026/12/07 16:50:12 », ou '' s'il est absent.
  horodatage: string
  acheteur: string
  objet: string
  // Présente pour un achat en lot (« 1 Citadel Map (T17) »).
  quantite?: number
  prix: { montant: number, devise: string }
  onglet?: { nom: string, gauche: number, haut: number }
  epingle: boolean
}

// Forme minimale de ce que rend handleLine : le widget ne dépend pas de ses détails internes.
export interface EntreeJournal {
  charName?: string
  trade?: {
    item: { name: string, amount?: number }
    price: { name: string, amount: number }
    tab?: { name: string, left: number, top: number }
  }
}

const PREFIXE_HEURE = /^(\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2})\b/

export function extraireHorodatage (ligne: string): string {
  return ligne.match(PREFIXE_HEURE)?.[1] ?? ''
}

// Même jour que `maintenant` : « 16:50:12 » ; sinon « 06/12 16:50 ».
export function libelleHeure (horodatage: string, maintenant: Date): string {
  const m = horodatage.match(/^(\d{4})\/(\d{2})\/(\d{2}) (\d{2}:\d{2}:\d{2})$/)
  if (!m) return ''
  const [, annee, mois, jour, heure] = m
  const memeJour = Number(annee) === maintenant.getFullYear() &&
    Number(mois) === maintenant.getMonth() + 1 &&
    Number(jour) === maintenant.getDate()
  return memeJour ? heure : `${jour}/${mois} ${heure.slice(0, 5)}`
}

// Rend null si la ligne n'est pas une demande d'achat (pas de `trade`) ou n'a pas d'acheteur.
export function creerChuchotement (ligne: string, entree: EntreeJournal | undefined, id: string): Chuchotement | null {
  if (!entree?.trade || !entree.charName) return null
  const { item, price, tab } = entree.trade
  return {
    id,
    horodatage: extraireHorodatage(ligne),
    acheteur: entree.charName,
    objet: item.name,
    quantite: item.amount,
    prix: { montant: price.amount, devise: price.name },
    onglet: tab ? { nom: tab.name, gauche: tab.left, haut: tab.top } : undefined,
    epingle: false
  }
}

// La liste est stockée du plus récent au plus ancien. Les épinglés ne comptent pas dans le plafond.
export function purger (liste: Chuchotement[], max = MAX_NON_EPINGLES): Chuchotement[] {
  let gardes = 0
  return liste.filter(c => c.epingle || ++gardes <= max)
}

export function ajouter (liste: Chuchotement[], nouveau: Chuchotement, max = MAX_NON_EPINGLES): Chuchotement[] {
  return purger([nouveau, ...liste], max)
}

// Affichage : épinglés d'abord, puis le reste, chacun du plus récent au plus ancien.
export function ordonner (liste: Chuchotement[]): Chuchotement[] {
  return [...liste.filter(c => c.epingle), ...liste.filter(c => !c.epingle)]
}

export function basculerEpingle (liste: Chuchotement[], id: string): Chuchotement[] {
  return liste.map(c => c.id === id ? { ...c, epingle: !c.epingle } : c)
}

export function supprimer (liste: Chuchotement[], id: string): Chuchotement[] {
  return liste.filter(c => c.id !== id)
}

export function viderNonEpingles (liste: Chuchotement[]): Chuchotement[] {
  return liste.filter(c => c.epingle)
}

// Frontière du localStorage : un contenu absent ou abîmé donne une liste vide, jamais une exception.
export function lireStockage (json: string | null): Chuchotement[] {
  if (!json) return []
  try {
    const donnees: unknown = JSON.parse(json)
    if (!Array.isArray(donnees)) return []
    return purger(donnees.filter(estChuchotement))
  } catch {
    return []
  }
}

function estChuchotement (valeur: unknown): valeur is Chuchotement {
  const c = valeur as Partial<Chuchotement> | null
  return typeof c === 'object' && c !== null &&
    typeof c.id === 'string' && typeof c.acheteur === 'string' &&
    typeof c.objet === 'string' && typeof c.epingle === 'boolean' &&
    typeof c.prix?.montant === 'number'
}
