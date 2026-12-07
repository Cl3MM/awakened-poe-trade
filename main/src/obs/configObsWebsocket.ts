// Fusion de la config d'obs-websocket sans écraser celle de l'utilisateur.
// Noms de clés (server_enabled, server_port, auth_required, server_password) : NON VÉRIFIÉS dans la doc officielle.
export const PORT_OBS = 4455

export interface ConfigObsWebsocket {
  [cle: string]: unknown
}

export function fusionnerConfigObs (
  existante: ConfigObsWebsocket | null,
  motDePasse: string
): { config: ConfigObsWebsocket, modifiee: boolean } {
  const voulu = {
    server_enabled: true,
    server_port: PORT_OBS,
    auth_required: true,
    server_password: motDePasse
  }
  const config = { ...(existante ?? {}) }
  let modifiee = existante == null
  for (const [cle, valeur] of Object.entries(voulu)) {
    if (config[cle] !== valeur) {
      config[cle] = valeur
      modifiee = true
    }
  }
  return { config, modifiee }
}
