// Messages obs-websocket v5. Codes d'opération (OpCode) : Hello 0, Identify 1, Identified 2,
// Event 5, Request 6, RequestResponse 7 (confirmés par la doc officielle, protocol.md).
// La forme exacte des champs de Hello, Request, RequestResponse et Event vient de la mémoire : NON VÉRIFIÉE
// dans la doc officielle (la partie lue ne la montrait pas), sauf Identify et Hello.authentication.
import { calculerAuthentification } from './authentification'

export const OP = { Hello: 0, Identify: 1, Identified: 2, Event: 5, Request: 6, RequestResponse: 7 } as const

// Abonnement aux événements de la catégorie Outputs (1 << 6, confirmé par la doc), dont ReplayBufferSaved.
export const ABONNEMENT_OUTPUTS = 1 << 6

export interface Hello {
  rpcVersion: number
  authentication?: { challenge: string, salt: string }
}

export function construireIdentify (hello: Hello, motDePasse: string) {
  const d: Record<string, unknown> = { rpcVersion: hello.rpcVersion, eventSubscriptions: ABONNEMENT_OUTPUTS }
  if (hello.authentication) {
    const { salt, challenge } = hello.authentication
    d.authentication = calculerAuthentification(motDePasse, salt, challenge)
  }
  return { op: OP.Identify, d }
}

export function construireRequete (requestType: string, requestId: string, requestData?: object) {
  return { op: OP.Request, d: { requestType, requestId, requestData } }
}
