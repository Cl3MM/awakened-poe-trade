// Client obs-websocket v5 minimal, sur le WebSocket natif de Node 22 (aucune dépendance).
import { construireIdentify, construireRequete, OP, type Hello } from './protocole'

type Reponse = { requestStatus: { result: boolean, comment?: string }, responseData?: Record<string, unknown> }
type Attente = { ok: (r: Record<string, unknown>) => void, ko: (e: Error) => void }

export class ClientObs {
  private ws: WebSocket | null = null
  private attentes = new Map<string, Attente>()
  private auxEvenements = new Map<string, Array<(d: Record<string, unknown>) => void>>()
  private numero = 0
  onFermeture: () => void = () => {}

  connecter (port: number, motDePasse: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`)
      this.ws = ws
      ws.onerror = () => reject(new Error('connexion à OBS impossible'))
      ws.onclose = () => { this.viderAttentes(); this.onFermeture() }
      ws.onmessage = (m) => this.recevoir(JSON.parse(String(m.data)), motDePasse, resolve)
    })
  }

  private recevoir (msg: { op: number, d: any }, motDePasse: string, identifie: () => void) { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (msg.op === OP.Hello) {
      this.ws?.send(JSON.stringify(construireIdentify(msg.d as Hello, motDePasse)))
    } else if (msg.op === OP.Identified) {
      identifie()
    } else if (msg.op === OP.RequestResponse) {
      this.repondre(msg.d.requestId, msg.d as Reponse)
    } else if (msg.op === OP.Event) {
      this.livrerEvenement(msg.d.eventType, msg.d.eventData ?? {})
    }
  }

  private repondre (id: string, reponse: Reponse) {
    const attente = this.attentes.get(id)
    this.attentes.delete(id)
    if (reponse.requestStatus.result) attente?.ok(reponse.responseData ?? {})
    else attente?.ko(new Error(reponse.requestStatus.comment ?? 'requête refusée par OBS'))
  }

  private viderAttentes () {
    this.attentes.forEach(a => a.ko(new Error('connexion à OBS fermée')))
    this.attentes.clear()
  }

  requete (type: string, donnees?: object): Promise<Record<string, unknown>> {
    const id = `apt-${++this.numero}`
    return new Promise((ok, ko) => {
      this.attentes.set(id, { ok, ko })
      this.ws?.send(JSON.stringify(construireRequete(type, id, donnees)))
    })
  }

  private livrerEvenement (type: string, donnees: Record<string, unknown>) {
    const abonnes = this.auxEvenements.get(type) ?? []
    this.auxEvenements.delete(type)
    abonnes.forEach(cb => cb(donnees))
  }

  // Écoute la prochaine occurrence de l'événement, une seule fois.
  unEvenement (type: string, cb: (donnees: Record<string, unknown>) => void) {
    this.auxEvenements.set(type, [...(this.auxEvenements.get(type) ?? []), cb])
  }

  fermer () {
    this.onFermeture = () => {}
    this.ws?.close()
  }
}
