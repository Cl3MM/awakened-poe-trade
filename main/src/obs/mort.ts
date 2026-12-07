// Détection de la mort dans Client.txt. Aucune dépendance à Electron : testé avec `node --test`.
const LIGNE_MORT = /\] : (\S+) has been slain\.$/

export function nomDuMort (ligne: string): string | null {
  return LIGNE_MORT.exec(ligne.trim())?.[1] ?? null
}

// Une liste vide prend toutes les morts (membres du groupe compris).
export function mortRetenue (nom: string, personnages: string[]): boolean {
  if (personnages.length === 0) return true
  return personnages.some(p => p.trim().toLowerCase() === nom.toLowerCase())
}

export function mortsDesLignes (lignes: string[], personnages: string[]): string[] {
  return lignes
    .map(nomDuMort)
    .filter((nom): nom is string => nom != null && mortRetenue(nom, personnages))
}
