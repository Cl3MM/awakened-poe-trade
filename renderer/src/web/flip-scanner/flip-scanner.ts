import { Host } from '@/web/background/IPC'

export const CHAOS_ID = 'Metadata/Items/Currency/CurrencyRerollRare'
export const DIVINE_ID = 'Metadata/Items/Currency/CurrencyModValues'
const HOUR_SECONDS = 60 * 60
const HISTORY_HOURS = 12

interface ExchangeMarket {
  league: string
  market_pair: [string, string]
  volume_traded: Record<string, number>
  lowest_ratio: Record<string, number>
  highest_ratio: Record<string, number>
}

interface ExchangeResponse {
  next_change_id: number
  markets: ExchangeMarket[]
}

interface HourSnapshot {
  timestamp: number
  markets: ExchangeMarket[]
}

interface HourSignal {
  timestamp: number
  signedEdge: number
  directChaos: number
  viaDivineChaos: number
  chaosPerDivine: number
  turnoverChaos: number
  range: number
}

export interface FlipOpportunity {
  itemId: string
  name: string
  direction: 'chaos-to-divine' | 'divine-to-chaos'
  edge: number
  latestEdge: number
  confidence: number
  consistency: number
  turnoverChaos: number
  range: number
  mad: number
  observations: number
  suspicious: boolean
  warnings: string[]
  latest: HourSignal
}

export interface FlipScan {
  league: string
  hours: number
  latestTimestamp: number
  chaosPerDivine: number
  opportunities: FlipOpportunity[]
}

type RankedOpportunity = FlipOpportunity & { confidenceScore: number }

const historyCache = new Map<number, ExchangeResponse>()
let itemNamesPromise: Promise<Record<string, string>> | undefined

export async function scanFlips (league: string): Promise<FlipScan> {
  const [history, itemNames] = await Promise.all([
    loadHistory(),
    loadItemNames()
  ])
  const signals = collectSignals(history, league)
  const opportunities = [...signals.entries()]
    .map(([itemId, values]) => aggregate(itemId, itemNames[itemId], values, history.length))
    .filter((value): value is RankedOpportunity => value !== null)
    .sort((a, b) => Number(a.suspicious) - Number(b.suspicious) || b.confidenceScore - a.confidenceScore)
    .map(({ confidenceScore: _, ...value }) => value)
  const latest = history[history.length - 1]
  const divine = findPair(latest.markets, league, CHAOS_ID, DIVINE_ID)

  if (!divine) throw new Error(`Aucune transaction Divine/Chaos trouvée pour ${league}.`)

  return {
    league,
    hours: history.length,
    latestTimestamp: latest.timestamp,
    chaosPerDivine: vwap(divine, CHAOS_ID, DIVINE_ID),
    opportunities
  }
}

async function loadHistory (): Promise<HourSnapshot[]> {
  const latest = Math.floor(Date.now() / 1000 / HOUR_SECONDS) * HOUR_SECONDS - HOUR_SECONDS
  const timestamps = Array.from({ length: HISTORY_HOURS }, (_, index) =>
    latest - (HISTORY_HOURS - index - 1) * HOUR_SECONDS)
  const history: HourSnapshot[] = []

  for (const timestamp of timestamps) {
    let response = historyCache.get(timestamp)
    if (!response) {
      const result = await Host.proxy(`web.poecdn.com/api/currency-exchange/${timestamp}`)
      if (!result.ok) throw new Error(`Currency Exchange API: HTTP ${result.status}`)
      response = await result.json() as ExchangeResponse
      historyCache.set(timestamp, response)
      await delay(150)
    }
    history.push({ timestamp, markets: response.markets })
  }
  return history
}

async function loadItemNames () {
  itemNamesPromise ??= fetch(`${import.meta.env.BASE_URL}data/base-item-names.json`)
    .then(async response => {
      if (!response.ok) throw new Error(`Base item names: HTTP ${response.status}`)
      return await response.json() as Record<string, string>
    })
  return await itemNamesPromise
}

function collectSignals (history: HourSnapshot[], league: string) {
  const byItem = new Map<string, HourSignal[]>()

  for (const hour of history) {
    const divine = findPair(hour.markets, league, CHAOS_ID, DIVINE_ID)
    if (!divine) continue
    const chaosPerDivine = vwap(divine, CHAOS_ID, DIVINE_ID)
    const chaosPairs = hour.markets.filter(market =>
      market.league === league && market.market_pair.includes(CHAOS_ID))

    for (const chaosPair of chaosPairs) {
      const itemId = chaosPair.market_pair.find(id => id !== CHAOS_ID)!
      if (itemId === DIVINE_ID) continue
      const divinePair = findPair(hour.markets, league, DIVINE_ID, itemId)
      if (!divinePair) continue
      const directChaos = vwap(chaosPair, CHAOS_ID, itemId)
      const viaDivineChaos = vwap(divinePair, DIVINE_ID, itemId) * chaosPerDivine
      const signal: HourSignal = {
        timestamp: hour.timestamp,
        signedEdge: (viaDivineChaos / directChaos) - 1,
        directChaos,
        viaDivineChaos,
        chaosPerDivine,
        turnoverChaos: Math.min(
          chaosPair.volume_traded[CHAOS_ID],
          divinePair.volume_traded[DIVINE_ID] * chaosPerDivine
        ),
        range: Math.max(relativeRange(chaosPair, CHAOS_ID, itemId), relativeRange(divinePair, DIVINE_ID, itemId))
      }
      byItem.set(itemId, [...(byItem.get(itemId) ?? []), signal])
    }
  }
  return byItem
}

function aggregate (itemId: string, name: string | undefined, values: HourSignal[], expectedHours: number) {
  if (!name || values.length < 4) return null
  const signedEdge = median(values.map(value => value.signedEdge))
  const direction = signedEdge >= 0 ? 'chaos-to-divine' : 'divine-to-chaos'
  const matching = values.filter(value => (value.signedEdge >= 0) === (signedEdge >= 0)).length
  const consistency = matching / values.length
  const edge = Math.abs(signedEdge)
  const turnoverChaos = median(values.map(value => value.turnoverChaos))
  const mad = median(values.map(value => Math.abs(value.signedEdge - signedEdge)))
  const range = median(values.map(value => value.range))
  const latest = values[values.length - 1]
  const warnings = buildWarnings(values.length, expectedHours, consistency, turnoverChaos, edge, mad, latest)
  const confidence = confidenceScore(values.length / expectedHours, consistency, turnoverChaos, mad)

  return {
    itemId,
    name,
    direction,
    edge,
    latestEdge: Math.abs(latest.signedEdge),
    confidence,
    consistency,
    turnoverChaos,
    range,
    mad,
    observations: values.length,
    suspicious: warnings.length > 0,
    warnings,
    latest,
    confidenceScore: edge * confidence * Math.min(1, turnoverChaos / 100000)
  } satisfies FlipOpportunity & { confidenceScore: number }
}

function buildWarnings (
  observations: number,
  expectedHours: number,
  consistency: number,
  turnover: number,
  edge: number,
  mad: number,
  latest: HourSignal
) {
  const warnings: string[] = []
  if (observations < expectedHours * 0.75) warnings.push('Historique incomplet')
  if (consistency < 0.67) warnings.push('Direction instable')
  if (turnover < 20000) warnings.push('Faible liquidité')
  if (edge > 0.15) warnings.push('Écart anormalement élevé')
  if (mad > 0.05) warnings.push('Marge volatile')
  if (Math.abs(Math.abs(latest.signedEdge) - edge) > Math.max(0.03, edge * 0.4)) warnings.push('Dernière heure atypique')
  return warnings
}

function confidenceScore (coverage: number, consistency: number, turnover: number, mad: number) {
  const liquidity = clamp(Math.log10(Math.max(turnover, 1000) / 1000) / 3)
  const stability = clamp(1 - mad / 0.05)
  return Math.round(100 * (coverage * 0.3 + consistency * 0.3 + liquidity * 0.25 + stability * 0.15))
}

function findPair (markets: ExchangeMarket[], league: string, first: string, second: string) {
  return markets.find(market => market.league === league &&
    market.market_pair.includes(first) && market.market_pair.includes(second))
}

function vwap (market: ExchangeMarket, quote: string, base: string) {
  return market.volume_traded[quote] / market.volume_traded[base]
}

function relativeRange (market: ExchangeMarket, quote: string, base: string) {
  const first = market.lowest_ratio[quote] / market.lowest_ratio[base]
  const second = market.highest_ratio[quote] / market.highest_ratio[base]
  const low = Math.min(first, second)
  const high = Math.max(first, second)
  return low > 0 ? (high / low) - 1 : 1
}

function median (values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function clamp (value: number) {
  return Math.min(1, Math.max(0, value))
}

function delay (milliseconds: number) {
  return new Promise(resolve => setTimeout(resolve, milliseconds))
}
