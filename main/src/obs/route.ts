// Route HTTP qui sert un clip à l'overlay : /rejeu/clip?chemin=<chemin absolu>.
// Refuse tout fichier hors du dossier d'enregistrement d'OBS (et tout lien symbolique qui en sort).
import fs from 'fs'
import type { Server } from 'http'
import { cheminAutorise, parserPlage, typeVideo } from './cheminsServis'

export const PREFIXE_ROUTE = '/rejeu/'

export function addRejeuRoutes (server: Server, dossierOBS: () => string | null) {
  server.addListener('request', (req, res) => {
    if (req.method !== 'GET' || !req.url?.startsWith(PREFIXE_ROUTE)) return
    const demande = new URL(req.url, 'http://localhost').searchParams.get('chemin') ?? ''
    servir(dossierOBS(), demande, req.headers.range, res)
  })
}

function servir (dossier: string | null, demande: string, plage: string | undefined, res: import('http').ServerResponse) {
  try {
    const fichier = dossier && cheminAutorise(fs.realpathSync(dossier), fs.realpathSync(demande))
    const type = fichier ? typeVideo(fichier) : null
    if (!fichier || !type) return refuser(res)
    const taille = fs.statSync(fichier).size
    const bloc = parserPlage(plage, taille)
    res.writeHead(bloc ? 206 : 200, {
      'content-type': type,
      'accept-ranges': 'bytes',
      'content-length': bloc ? bloc.fin - bloc.debut + 1 : taille,
      ...(bloc ? { 'content-range': `bytes ${bloc.debut}-${bloc.fin}/${taille}` } : {})
    })
    fs.createReadStream(fichier, bloc ? { start: bloc.debut, end: bloc.fin } : undefined).pipe(res)
  } catch {
    refuser(res)
  }
}

function refuser (res: import('http').ServerResponse) {
  res.writeHead(403).end()
}
