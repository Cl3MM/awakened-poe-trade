// Logique pure du widget « Rejeu de mort » : aucune dépendance, pour être testée avec `node --test`.

export const MAX_CLIPS = 10
export const VITESSE_MIN = 0.25
export const VITESSE_MAX = 1
export const IMAGES_PAR_SECONDE = 30
export const DUREE_PAR_DEFAUT = 20
// Durées proposées sur le widget ; les réglages acceptent de 5 à 120 s.
export const DUREES_CLIP = [10, 20, 30]

export interface Clip {
  chemin: string
  // Date ISO de la mort.
  heure: string
  personnage: string
}

// Le plus récent d'abord ; au-delà de MAX_CLIPS, le plus ancien sort.
export function ajouterClip (liste: Clip[], clip: Clip): Clip[] {
  return [clip, ...liste.filter(c => c.chemin !== clip.chemin)].slice(0, MAX_CLIPS)
}

export function lireStockage (brut: string | null): Clip[] {
  try {
    const liste = JSON.parse(brut ?? '[]')
    if (!Array.isArray(liste)) return []
    return liste.filter(c => typeof c?.chemin === 'string' && typeof c?.heure === 'string').slice(0, MAX_CLIPS)
  } catch {
    return []
  }
}

// Route du serveur de main : elle refuse tout fichier hors du dossier d'OBS.
export const urlClip = (chemin: string) => `/rejeu/clip?chemin=${encodeURIComponent(chemin)}`

export function limiterVitesse (vitesse: number): number {
  return Math.min(VITESSE_MAX, Math.max(VITESSE_MIN, vitesse))
}

// Avance (+1) ou recule (-1) d'une image, sans sortir de la vidéo.
export function imageSuivante (temps: number, sens: 1 | -1, duree: number): number {
  return Math.min(duree, Math.max(0, temps + sens / IMAGES_PAR_SECONDE))
}

export function parserPersonnages (texte: string): string[] {
  return texte.split(/[,\n]/).map(n => n.trim()).filter(n => n.length > 0)
}

export function genererMotDePasse (): string {
  const octets = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(octets, o => o.toString(16).padStart(2, '0')).join('')
}

// Durée du tampon d'OBS : de 5 s à 120 s ; une valeur absurde retombe sur la durée par défaut.
export function dureeValide (duree: number): number {
  return Number.isFinite(duree) && duree >= 5 && duree <= 120 ? Math.round(duree) : DUREE_PAR_DEFAUT
}
