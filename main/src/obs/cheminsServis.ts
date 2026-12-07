// Contrôle du fichier vidéo servi à l'overlay : il doit rester dans le dossier d'enregistrement d'OBS.
import path from 'node:path'

export function cheminAutorise (dossier: string, demande: string): string | null {
  if (!dossier || !path.isAbsolute(demande)) return null
  const racine = path.resolve(dossier)
  const fichier = path.resolve(demande)
  return fichier.startsWith(racine + path.sep) ? fichier : null
}

// En-tête Range d'un `<video>` : "bytes=debut-fin" ou "bytes=debut-". Null si invalide.
export function parserPlage (entete: string | undefined, taille: number): { debut: number, fin: number } | null {
  const m = /^bytes=(\d+)-(\d*)$/.exec(entete ?? '')
  if (!m) return null
  const debut = Number(m[1])
  const fin = m[2] === '' ? taille - 1 : Math.min(Number(m[2]), taille - 1)
  return debut <= fin ? { debut, fin } : null
}

const TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.webm': 'video/webm'
}

export function typeVideo (fichier: string): string | null {
  return TYPES[path.extname(fichier).toLowerCase()] ?? null
}
