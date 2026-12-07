// Authentification obs-websocket v5 : base64(sha256(base64(sha256(motdepasse + salt)) + challenge)).
import { createHash } from 'node:crypto'

const sha256Base64 = (texte: string) => createHash('sha256').update(texte).digest('base64')

export function calculerAuthentification (motDePasse: string, salt: string, challenge: string): string {
  const secret = sha256Base64(motDePasse + salt)
  return sha256Base64(secret + challenge)
}
