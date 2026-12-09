// Édition de la liste des recherches de coffre : logique pure, testée avec `node --test`.

export interface Recherche {
  id: number
  name: string
  text: string
  hotkey: string | null
}

// Le nouvel identifiant dépasse tous les autres : un identifiant supprimé n'est jamais réutilisé
// tant qu'un plus grand existe.
export function ajouterRecherche (liste: Recherche[]): Recherche[] {
  const id = Math.max(0, ...liste.map(r => r.id)) + 1
  return [...liste, { id, name: 'Nouvelle recherche', text: '', hotkey: null }]
}

export function supprimerRecherche (liste: Recherche[], id: number): Recherche[] {
  return liste.filter(r => r.id !== id)
}

// Le nom affiché : le nom choisi, sinon le texte cherché lui-même.
export function libelle (r: Pick<Recherche, 'name' | 'text'>): string {
  return r.name.trim() || r.text
}
