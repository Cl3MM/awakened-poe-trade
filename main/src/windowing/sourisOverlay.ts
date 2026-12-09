export interface EtatSouris {
  jeuActif: boolean
  overlayInteractif: boolean
  survolWidgetEpingle: boolean
}

export interface OptionsSouris {
  ignorer: boolean
  transmettre: boolean
}

// Qui reçoit la souris : l'overlay (ignorer = false) ou le jeu (ignorer = true).
// `transmettre` laisse l'overlay voir les mouvements même quand il ignore les clics,
// ce qui permet au renderer de détecter le survol d'un widget épinglé.
export function optionsSouris (etat: EtatSouris): OptionsSouris {
  if (etat.overlayInteractif) return { ignorer: false, transmettre: false }
  // Le widget épinglé reste affiché même quand une autre appli est devant le jeu.
  if (etat.survolWidgetEpingle) return { ignorer: false, transmettre: false }
  return { ignorer: true, transmettre: true }
}

export interface Zone {
  x: number
  y: number
  largeur: number
  hauteur: number
}

// Point et zone en coordonnées écran (pixels CSS, comme `window.screenX` côté renderer).
export function pointDansZone (point: { x: number, y: number }, zone: Zone | null): boolean {
  if (!zone) return false
  return point.x >= zone.x && point.x < zone.x + zone.largeur &&
    point.y >= zone.y && point.y < zone.y + zone.hauteur
}
