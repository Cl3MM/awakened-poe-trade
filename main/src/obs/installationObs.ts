// Préparation et lancement d'OBS sous macOS : fichier de config d'obs-websocket, puis `open -a OBS`.
import fs from 'fs/promises'
import path from 'path'
import { execFile } from 'child_process'
import { fusionnerConfigObs, type ConfigObsWebsocket } from './configObsWebsocket'

// Chemin donné par la demande de Clément ; NON VÉRIFIÉ dans la doc officielle d'obs-websocket.
export const cheminConfigObs = (home: string) =>
  path.join(home, 'Library/Application Support/obs-studio/plugin_config/obs-websocket/config.json')

async function lireConfigExistante (chemin: string): Promise<ConfigObsWebsocket | null> {
  try {
    return JSON.parse(await fs.readFile(chemin, 'utf8'))
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null
    // Fichier illisible ou invalide : on ne l'écrase pas.
    throw new Error('config obs-websocket illisible, laissée telle quelle')
  }
}

// Renvoie true si le fichier a été écrit : OBS doit alors être relancé pour le relire.
export async function preparerConfigObs (home: string, motDePasse: string): Promise<boolean> {
  const chemin = cheminConfigObs(home)
  const { config, modifiee } = fusionnerConfigObs(await lireConfigExistante(chemin), motDePasse)
  if (!modifiee) return false
  await fs.mkdir(path.dirname(chemin), { recursive: true })
  await fs.writeFile(chemin, JSON.stringify(config, null, 2))
  return true
}

function lancer (commande: string, args: string[]): Promise<boolean> {
  return new Promise(resolve => {
    execFile(commande, args, (erreur) => resolve(erreur == null))
  })
}

// `pgrep -x OBS` : nom exact du processus, jamais la ligne de commande.
export const obsTourne = () => lancer('pgrep', ['-x', 'OBS'])

// Options --startreplaybuffer et --minimize-to-tray : de la demande de Clément, NON VÉRIFIÉES dans la doc d'OBS.
export const lancerObs = () =>
  lancer('open', ['-a', 'OBS', '--args', '--startreplaybuffer', '--minimize-to-tray'])
