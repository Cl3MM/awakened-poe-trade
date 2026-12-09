// Contenu de la barre de menu : logique pure, testée avec `node --test`.

interface WidgetDeBarre {
  wmId: number
  wmFlags: string[]
}

// Les outils de la barre : tous les widgets sauf ceux que le menu ignore et ceux que
// l'utilisateur a retirés de la barre (le widget et ses réglages restent intacts).
export function outilsDeLaBarre<W extends WidgetDeBarre> (widgets: W[], retires: number[]): W[] {
  return widgets.filter(w => !w.wmFlags.includes('menu::skip') && !retires.includes(w.wmId))
}

export function basculerRetire (retires: number[], wmId: number): number[] {
  return retires.includes(wmId) ? retires.filter(id => id !== wmId) : [...retires, wmId]
}

// Le titre d'un widget s'écrit « {icon=fa-xxx} Nom » ; sans nom ni icône, on retombe sur #id.
export function lireTitre (wmTitle: string, wmId: number): { icone?: string, nom?: string } {
  const m = wmTitle.match(/^(?:\{icon=(?<icone>[^}]+)\}\s*)?(?<nom>.*)$/)
  const icone = m?.groups?.icone
  const nom = m?.groups?.nom || (icone ? undefined : `#${wmId}`)
  return { icone, nom }
}
