// Logique pure du journal Faustus : aucune dépendance, pour être testée avec `node --test`.

export type Devise = 'chaos' | 'divine'
export type Sens = 'achat' | 'vente'

export const DEVISES: Devise[] = ['chaos', 'divine']

export interface Echange {
  id: string
  objet: string
  quantite: number
  prix: number
  devise: Devise
  sens: Sens
  // Faustus n'échange que des unités entières : total arrondi au supérieur.
  total: number
  date: string
}

export interface Saisie {
  objet: string
  quantite: string
  prix: string
  devise: Devise
  sens: Sens
}

export type Totaux = Record<Devise, Record<Sens, number>>

export const MAX_ECHANGES = 1000

// « 370 », « 0,4 » et « 0.4 » sont acceptés ; rend null si vide, négatif, nul ou mal formé.
export function lireNombre (saisie: string): number | null {
  const texte = saisie.replace(/\s/g, '').replace(',', '.')
  if (!/^(\d+\.?\d*|\.\d+)$/.test(texte)) return null
  const nombre = Number(texte)
  return nombre > 0 ? nombre : null
}

export function calculerTotal (quantite: number, prix: number): number {
  // Arrondi au millionième : efface les erreurs de flottant (10 × 0,7 = 7,000000000000001).
  return Math.ceil(Math.round(quantite * prix * 1e6) / 1e6)
}

export function creerEchange (saisie: Saisie, id: string, maintenant: Date): Echange | null {
  const objet = saisie.objet.trim()
  const quantite = lireNombre(saisie.quantite)
  const prix = lireNombre(saisie.prix)
  if (!objet || quantite === null || prix === null) return null
  return {
    id,
    objet,
    quantite,
    prix,
    devise: saisie.devise,
    sens: saisie.sens,
    total: calculerTotal(quantite, prix),
    date: maintenant.toISOString()
  }
}

// La liste est rangée du plus récent au plus ancien : on purge la queue.
export function ajouter (liste: Echange[], echange: Echange): Echange[] {
  return [echange, ...liste].slice(0, MAX_ECHANGES)
}

export function supprimer (liste: Echange[], id: string): Echange[] {
  return liste.filter(e => e.id !== id)
}

export type FiltreSens = 'tous' | Sens

export function filtrer (liste: Echange[], recherche: string, sens: FiltreSens = 'tous'): Echange[] {
  const motif = recherche.trim().toLocaleLowerCase()
  return liste.filter(e =>
    (sens === 'tous' || e.sens === sens) &&
    (!motif || e.objet.toLocaleLowerCase().includes(motif)))
}

export function totaux (liste: Echange[]): Totaux {
  const somme: Totaux = {
    chaos: { achat: 0, vente: 0 },
    divine: { achat: 0, vente: 0 }
  }
  for (const e of liste) somme[e.devise][e.sens] += e.total
  return somme
}

const estEchange = (e: Partial<Echange>): e is Echange =>
  typeof e.id === 'string' && typeof e.objet === 'string' &&
  typeof e.quantite === 'number' && typeof e.prix === 'number' &&
  (e.devise === 'chaos' || e.devise === 'divine') &&
  (e.sens === 'achat' || e.sens === 'vente') &&
  typeof e.total === 'number' && typeof e.date === 'string'

// Un stockage absent ou abîmé donne un journal vide, jamais une erreur au démarrage.
export function lireStockage (brut: string | null): Echange[] {
  if (!brut) return []
  try {
    const donnees: unknown = JSON.parse(brut)
    if (!Array.isArray(donnees)) return []
    return donnees.filter(estEchange).slice(0, MAX_ECHANGES)
  } catch {
    return []
  }
}
