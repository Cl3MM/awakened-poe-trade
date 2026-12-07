// Délai avant la n-ième reconnexion : exponentiel, plafonné, avec une part de hasard.
export function delaiReessai (essai: number, hasard: number = Math.random()): number {
  const base = Math.min(30_000, 1000 * 2 ** essai)
  return Math.round(base * (0.5 + hasard / 2))
}
