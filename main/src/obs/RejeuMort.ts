// Rejeu de la mort : détecte la mort dans Client.txt, demande le clip à OBS, prévient l'overlay.
import os from 'os'
import { dossierRejeu, type ServerEvents } from '../server'
import type { Logger } from '../RemoteLogger'
import type { HostConfig } from '../../../ipc/types'
import { mortsDesLignes } from './mort'
import { ClientObs } from './ClientObs'
import { delaiReessai } from './reessai'
import { PORT_OBS } from './configObsWebsocket'
import { lancerObs, obsTourne, preparerConfigObs } from './installationObs'

type Reglage = HostConfig['rejeuMort']

const ATTENTE_AVANT_SAUVEGARDE_MS = 2000
const ESSAIS_MAX = 8
const SOURCES_ECRAN = ['screen_capture', 'display_capture'] // NON VÉRIFIÉS : types de source macOS d'OBS
const DOSSIER_PAR_DEFAUT = `${os.homedir()}/Movies`

export class RejeuMort {
  private reglage: Reglage | null = null
  private client: ClientObs | null = null
  private file: Promise<void> = Promise.resolve()

  constructor (private server: ServerEvents, private logger: Logger) {}

  mettreAJour (reglage: Reglage) {
    if (JSON.stringify(reglage) === JSON.stringify(this.reglage)) return
    this.reglage = reglage
    this.client?.fermer()
    this.client = null
    if (reglage.actif) void this.demarrer(reglage)
  }

  surLignes (lignes: string[]) {
    if (!this.reglage?.actif || !this.client) return
    for (const nom of mortsDesLignes(lignes, this.reglage.personnages)) {
      this.file = this.file.then(() => this.sauvegarder(nom)).catch(e => this.erreur(e))
    }
  }

  private erreur (e: unknown) {
    this.logger.write(`error [RejeuMort] ${(e as Error).message}`)
  }

  private async demarrer (reglage: Reglage) {
    try {
      const reecrite = await preparerConfigObs(os.homedir(), reglage.motDePasse)
      if (reecrite && await obsTourne()) {
        this.logger.write('warn [RejeuMort] config obs-websocket écrite : relancer OBS pour qu\'il la relise')
      }
      if (!await obsTourne()) await lancerObs()
      await this.connecterAvecReessais(reglage, 0)
    } catch (e) {
      this.erreur(e)
    }
  }

  private async connecterAvecReessais (reglage: Reglage, essai: number): Promise<void> {
    const client = new ClientObs()
    try {
      await client.connecter(PORT_OBS, reglage.motDePasse)
    } catch (e) {
      if (this.reglage !== reglage || essai >= ESSAIS_MAX) return this.erreur(e)
      await new Promise(resolve => setTimeout(resolve, delaiReessai(essai)))
      return this.connecterAvecReessais(reglage, essai + 1)
    }
    if (this.reglage !== reglage) return client.fermer()
    this.client = client
    await this.regler(client, reglage).catch(e => this.erreur(e))
  }

  private async regler (client: ClientObs, reglage: Reglage) {
    const etat = await client.requete('GetReplayBufferStatus')
    if (!etat.outputActive) await this.demarrerTampon(client, reglage.dureeSecondes)
    await this.ajouterEcranSiVide(client)
    await this.lireDossier(client)
  }

  // Noms de catégories (SimpleOutput, AdvOut) et de paramètres (RecRB, RecRBTime) : NON VÉRIFIÉS dans la doc.
  // Risque connu : OBS ne recrée pas toujours la sortie du tampon à chaud ; relancer OBS si StartReplayBuffer échoue.
  private async demarrerTampon (client: ClientObs, duree: number) {
    for (const parameterCategory of ['SimpleOutput', 'AdvOut']) {
      await client.requete('SetProfileParameter', { parameterCategory, parameterName: 'RecRB', parameterValue: 'true' })
      await client.requete('SetProfileParameter', { parameterCategory, parameterName: 'RecRBTime', parameterValue: String(duree) })
    }
    await client.requete('StartReplayBuffer')
  }

  private async ajouterEcranSiVide (client: ClientObs) {
    const { sceneName } = await client.requete('GetCurrentProgramScene')
    const { sceneItems } = await client.requete('GetSceneItemList', { sceneName }) as { sceneItems: unknown[] }
    if (sceneItems.length > 0) return
    const { inputKinds } = await client.requete('GetInputKindList') as { inputKinds: string[] }
    const inputKind = SOURCES_ECRAN.find(k => inputKinds.includes(k))
    if (!inputKind) throw new Error('aucune source de capture d\'écran connue dans OBS')
    await client.requete('CreateInput', { sceneName, inputName: 'APT - écran', inputKind, sceneItemEnabled: true })
  }

  private async lireDossier (client: ClientObs) {
    try {
      dossierRejeu.courant = String((await client.requete('GetRecordDirectory')).recordDirectory)
    } catch {
      dossierRejeu.courant = DOSSIER_PAR_DEFAUT
    }
  }

  private async sauvegarder (personnage: string) {
    const client = this.client
    if (!client) return
    await new Promise(resolve => setTimeout(resolve, ATTENTE_AVANT_SAUVEGARDE_MS))
    const clip = this.attendreClip(client)
    await client.requete('SaveReplayBuffer')
    const chemin = await clip
    this.server.sendEventTo('broadcast', {
      name: 'MAIN->CLIENT::rejeu-mort',
      payload: { chemin, heure: new Date().toISOString(), personnage }
    })
  }

  // Événement ReplayBufferSaved ; à défaut au bout de 5 s, GetLastReplayBufferReplay.
  private attendreClip (client: ClientObs): Promise<string> {
    return new Promise((resolve, reject) => {
      const secours = setTimeout(() => {
        client.requete('GetLastReplayBufferReplay')
          .then(r => resolve(String(r.savedReplayPath)), reject)
      }, 5000)
      client.unEvenement('ReplayBufferSaved', (d) => {
        clearTimeout(secours)
        resolve(String(d.savedReplayPath))
      })
    })
  }
}
