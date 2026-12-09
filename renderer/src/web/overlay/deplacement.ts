// Déplacement d'une fenêtre par son titre : logique pure, testée avec `node --test`.

export interface Ancre {
  pos: string
  x: number
  y: number
}

const borner = (pourcent: number) => Math.min(100, Math.max(0, pourcent))

// L'ancre est exprimée en % de l'écran : on convertit le déplacement de la souris en %.
export function decalerAncre (
  ancre: { x: number, y: number }, dxPx: number, dyPx: number, largeur: number, hauteur: number
): { x: number, y: number } {
  if (largeur <= 0 || hauteur <= 0) return { x: ancre.x, y: ancre.y }
  return {
    x: borner(ancre.x + (dxPx / largeur) * 100),
    y: borner(ancre.y + (dyPx / hauteur) * 100)
  }
}

// À brancher sur le mousedown du titre : suit la souris jusqu'au relâchement.
export function demarrerDeplacement (ancre: Ancre, e: MouseEvent) {
  if (e.button !== 0) return
  e.preventDefault()
  const depart = { x: e.clientX, y: e.clientY, ancre: { x: ancre.x, y: ancre.y } }

  const suivre = (m: MouseEvent) => {
    const pos = decalerAncre(
      depart.ancre, m.clientX - depart.x, m.clientY - depart.y, window.innerWidth, window.innerHeight)
    ancre.x = pos.x
    ancre.y = pos.y
  }
  const lacher = () => {
    document.removeEventListener('mousemove', suivre)
    document.removeEventListener('mouseup', lacher)
  }
  document.addEventListener('mousemove', suivre)
  document.addEventListener('mouseup', lacher)
}
