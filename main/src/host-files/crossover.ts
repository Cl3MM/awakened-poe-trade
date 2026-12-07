// Détection du Client.txt dans les bouteilles CrossOver (macOS) : aucune dépendance
// à Electron, pour être testé avec `node --test`.
import path from 'path'
import fs from 'fs/promises'

const DOSSIER_BOUTEILLES = 'Library/Application Support/CrossOver/Bottles'

const CLIENT_TXT_DANS_BOUTEILLE = [
  'drive_c/Program Files (x86)/Grinding Gear Games/Path of Exile/logs/Client.txt',
  'drive_c/Program Files (x86)/Steam/steamapps/common/Path of Exile/logs/Client.txt'
]

export function candidatsCrossOver (home: string, bouteilles: string[]): string[] {
  return bouteilles.flatMap(bouteille =>
    CLIENT_TXT_DANS_BOUTEILLE.map(chemin => path.join(home, DOSSIER_BOUTEILLES, bouteille, chemin))
  )
}

export async function listerBouteilles (home: string): Promise<string[]> {
  try {
    const entrees = await fs.readdir(path.join(home, DOSSIER_BOUTEILLES), { withFileTypes: true })
    return entrees.filter(e => e.isDirectory()).map(e => e.name).sort()
  } catch {
    // CrossOver n'est pas installé : aucun candidat.
    return []
  }
}

export async function candidatsCrossOverInstalles (home: string): Promise<string[]> {
  return candidatsCrossOver(home, await listerBouteilles(home))
}

// Sous macOS, un vieux journal du client natif peut rester à côté de celui de la bouteille :
// on lit celui que le jeu écrit en ce moment, donc le plus récemment modifié.
export async function journalLePlusRecent (chemins: string[]): Promise<string | null> {
  let choisi: { chemin: string, modifie: number } | null = null
  for (const chemin of chemins) {
    try {
      const { mtimeMs } = await fs.stat(chemin)
      if (choisi == null || mtimeMs > choisi.modifie) choisi = { chemin, modifie: mtimeMs }
    } catch {}
  }
  return choisi?.chemin ?? null
}
