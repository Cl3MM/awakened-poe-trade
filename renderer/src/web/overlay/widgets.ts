export interface Widget {
  wmId: number
  wmType: string
  wmTitle: string
  wmWants: 'show' | 'hide'
  wmZorder: number | 'exclusive' | null
  wmFlags: Array<WellKnownFlag | string>
}

export interface WidgetSpec {
  type: string
  instances: 'single' | 'multi'
  trNameKey?: string
  initInstance?: () => Widget
  defaultInstances?: () => Widget[]
}

export type WellKnownFlag =
  'uninitialized' |
  'menu::skip' |
  'has-browser' |
  'invisible-on-blur' |
  'hide-on-blur' |
  'hide-on-focus' |
  'ignore-ui-visibility'

export interface Anchor {
  pos: string
  x: number
  y: number
}

export interface WidgetMenu extends Widget {
  anchor: Anchor
  alwaysShow: boolean
  // wmId des widgets retirés de la barre : ils existent toujours, avec leurs réglages.
  retires: number[]
}

export interface PriceCheckWidget extends Widget {
  hotkey: string | null
  hotkeyHold: string
  hotkeyLocked: string | null
  showSeller: false | 'account' | 'ign'
  searchStatRange: number
  showRateLimitState: boolean
  apiLatencySeconds: number
  collapseListings: 'api' | 'app'
  smartInitialSearch: boolean
  lockedInitialSearch: boolean
  activateStockFilter: boolean
  merchantOnly: boolean
  defaultCurrency: string | null
  showCursor: boolean
  requestPricePrediction: boolean
  builtinBrowser: boolean
}

export interface StopwatchWidget extends Widget {
  anchor: Anchor
  toggleKey: string | null
  resetKey: string | null
}

export interface FlipScannerWidget extends Widget {
  anchor: Anchor
  capitalDivines: number
  targetDivines: number
  minEdgePercent: number
}

export interface ChuchotementsWidget extends Widget {
  anchor: Anchor
  toggleKey: string | null
}

export interface JournalFaustusWidget extends Widget {
  anchor: Anchor
  toggleKey: string | null
}

export interface CalculetteWidget extends Widget {
  anchor: Anchor
  toggleKey: string | null
  devise: 'chaos' | 'divine' | 'exalted' | 'annulment'
  replie: boolean
  // Épinglée : reste visible par-dessus le jeu quand l'overlay n'est pas actif
  epingle: boolean
}

export interface RejeuMortWidget extends Widget {
  anchor: Anchor
  toggleKey: string | null
  // Désactivé par défaut : l'activation lance et règle OBS.
  actif: boolean
  // Noms de personnages dont la mort déclenche le rejeu ; vide = toutes les morts.
  personnages: string[]
  dureeSecondes: number
  // Mot de passe d'obs-websocket, généré par APT.
  motDePasse: string
}

export interface DelveGridWidget extends Widget {
  toggleKey: string | null
}

export interface ImageStripWidget extends Widget {
  anchor: Anchor
  images: Array<{
    id: number
    url: string
  }>
}
