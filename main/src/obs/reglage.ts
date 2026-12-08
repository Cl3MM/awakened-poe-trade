// Réglage du rejeu reçu de l'overlay. Un overlay d'une version antérieure (encore ouvert pendant une
// mise à jour d'APT) n'envoie pas la section rejeuMort : le rejeu reste alors inactif.
import type { HostConfig } from '../../../ipc/types'

export type Reglage = HostConfig['rejeuMort']

const REGLAGE_INACTIF: Reglage = { actif: false, personnages: [], dureeSecondes: 20, motDePasse: '' }

export function reglageRecu (reglage: Reglage | undefined): Reglage {
  return reglage ?? REGLAGE_INACTIF
}
