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
  if (etat.jeuActif && etat.survolWidgetEpingle) return { ignorer: false, transmettre: false }
  return { ignorer: true, transmettre: true }
}
