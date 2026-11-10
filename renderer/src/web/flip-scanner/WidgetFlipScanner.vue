<template>
  <widget :config="config" move-handles="center" v-slot="{ isMoving }">
    <section class="widget-default-style text-gray-200 flex flex-col" :class="$style.panel">
      <header class="px-4 py-3 border-b border-gray-700 flex items-center gap-3">
        <div>
          <h2 class="text-lg text-gray-100 font-bold"><i class="fas fa-chart-line text-amber-400 mr-2" />Flip Scanner</h2>
          <p class="text-xs text-gray-500">Transactions réelles · 12 dernières heures complètes · aucune automatisation de trade</p>
        </div>
        <div class="ml-auto flex items-center gap-2">
          <span class="px-2 py-1 rounded bg-gray-800 text-xs">{{ leagueId }}</span>
          <button class="btn" :disabled="loading || isMoving" @click="load">
            <i class="fas mr-1" :class="loading ? 'fa-spinner fa-spin' : 'fa-sync-alt'" />
            {{ scan ? 'Actualiser' : 'Scanner' }}
          </button>
        </div>
      </header>

      <div class="px-4 py-3 border-b border-gray-800 grid grid-cols-4 gap-3">
        <label class="text-xs text-gray-500">Capital
          <span class="flex items-center mt-1"><input v-model.number="config.capitalDivines" type="number" min="1" class="w-20 bg-gray-800 rounded px-2 py-1 text-gray-100"><b class="ml-1">div</b></span>
        </label>
        <label class="text-xs text-gray-500">Objectif
          <span class="flex items-center mt-1"><input v-model.number="config.targetDivines" type="number" min="1" class="w-20 bg-gray-800 rounded px-2 py-1 text-gray-100"><b class="ml-1">div</b></span>
        </label>
        <label class="text-xs text-gray-500">Marge brute minimale
          <span class="flex items-center mt-1"><input v-model.number="config.minEdgePercent" type="number" min="0" step="0.5" class="w-20 bg-gray-800 rounded px-2 py-1 text-gray-100"><b class="ml-1">%</b></span>
        </label>
        <label class="text-xs text-gray-500">Filtre
          <select v-model="filter" class="block mt-1 w-full bg-gray-800 rounded px-2 py-1 text-gray-100">
            <option value="safe">Fiables uniquement</option>
            <option value="all">Tout afficher</option>
          </select>
        </label>
      </div>

      <div v-if="error" class="m-4 p-3 rounded bg-red-950 text-red-300 border border-red-800">
        <i class="fas fa-exclamation-triangle mr-2" />{{ error }}
      </div>

      <div v-else-if="loading" class="p-10 text-center text-gray-400">
        <i class="fas fa-spinner fa-spin text-2xl mb-3 block" />Lecture progressive de l’API publique officielle…
      </div>

      <template v-else-if="scan">
        <div class="px-4 py-3 grid grid-cols-3 gap-3 bg-gray-950/40">
          <div class="rounded bg-gray-800/70 p-3">
            <div class="text-xs text-gray-500">Divine / Chaos (VWAP)</div>
            <div class="text-xl text-amber-300">{{ formatNumber(scan.chaosPerDivine, 1) }} c</div>
          </div>
          <div class="rounded bg-gray-800/70 p-3">
            <div class="text-xs text-gray-500">Opportunités retenues</div>
            <div class="text-xl text-emerald-300">{{ visibleOpportunities.length }}</div>
          </div>
          <div class="rounded bg-gray-800/70 p-3">
            <div class="text-xs text-gray-500">Progression vers l’objectif</div>
            <div class="text-xl text-blue-300">{{ config.capitalDivines }} / {{ config.targetDivines }} div</div>
          </div>
        </div>

        <div class="overflow-auto flex-1" :class="$style.results">
          <table class="w-full text-xs table-fixed">
            <thead class="sticky top-0 bg-gray-900 text-gray-500 z-10">
              <tr>
                <th class="text-left px-3 py-2 w-44">Marché</th>
                <th class="text-left px-2 py-2 w-40">Route estimée</th>
                <th class="text-right px-2 py-2">Marge 12 h</th>
                <th class="text-right px-2 py-2">Dernière h</th>
                <th class="text-right px-2 py-2">Volume / h</th>
                <th class="text-right px-2 py-2">Confiance</th>
                <th class="text-right px-2 py-2">Gain valorisé sur {{ config.capitalDivines }} div*</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="opportunity in visibleOpportunities" :key="opportunity.itemId">
                <tr class="border-t border-gray-800 hover:bg-gray-800/60 cursor-pointer" @click="toggleDetails(opportunity.itemId)">
                  <td class="px-3 py-2 truncate" :title="opportunity.name">
                    <i class="fas mr-2" :class="opportunity.suspicious ? 'fa-exclamation-circle text-orange-400' : 'fa-check-circle text-emerald-500'" />{{ opportunity.name }}
                  </td>
                  <td class="px-2 py-2 text-gray-400">{{ route(opportunity) }}</td>
                  <td class="px-2 py-2 text-right font-mono" :class="edgeColor(opportunity.edge)">{{ percent(opportunity.edge) }}</td>
                  <td class="px-2 py-2 text-right font-mono text-gray-300">{{ percent(opportunity.latestEdge) }}</td>
                  <td class="px-2 py-2 text-right">{{ formatDivines(opportunity.turnoverChaos) }}</td>
                  <td class="px-2 py-2 text-right"><span class="px-2 py-1 rounded" :class="confidenceColor(opportunity.confidence)">{{ opportunity.confidence }}%</span></td>
                  <td class="px-2 py-2 text-right text-emerald-300">+{{ theoreticalProfit(opportunity) }} div</td>
                </tr>
                <tr v-if="expanded === opportunity.itemId" class="bg-gray-950/70 text-gray-400">
                  <td colspan="7" class="px-8 py-3">
                    <div class="grid grid-cols-4 gap-4">
                      <div><b class="text-gray-500">Prix direct</b><br>{{ formatNumber(opportunity.latest.directChaos, 4) }} c / unité</div>
                      <div><b class="text-gray-500">Prix via divine</b><br>{{ formatNumber(opportunity.latest.viaDivineChaos, 4) }} c / unité</div>
                      <div><b class="text-gray-500">Direction stable</b><br>{{ percent(opportunity.consistency) }} sur {{ opportunity.observations }} h</div>
                      <div><b class="text-gray-500">Amplitude intra-horaire</b><br>{{ percent(opportunity.range) }}</div>
                    </div>
                    <div v-if="opportunity.warnings.length" class="mt-2 text-orange-300">
                      <i class="fas fa-shield-alt mr-1" />{{ opportunity.warnings.join(' · ') }} — vérification manuelle obligatoire.
                    </div>
                    <div v-else class="mt-2 text-emerald-400"><i class="fas fa-shield-alt mr-1" />VWAP pondéré par le volume et médiane 12 h : résistant aux faux prix isolés.</div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
          <div v-if="!visibleOpportunities.length" class="p-8 text-center text-gray-500">Aucun marché ne respecte les filtres actuels.</div>
        </div>

        <footer class="px-4 py-2 border-t border-gray-800 text-[0.68rem] text-gray-500 flex gap-4">
          <span><i class="fas fa-lock mr-1" />API publique GGG, lecture seule</span>
          <span>*Capital entier au VWAP, avant slippage. Contrôle l’ordre book en jeu avant chaque ordre.</span>
          <span class="ml-auto">Heure : {{ formattedTimestamp }}</span>
        </footer>
      </template>

      <div v-else class="p-10 text-center text-gray-500">
        <i class="fas fa-coins text-3xl text-amber-500/60 mb-3 block" />
        Le scanner compare le prix VWAP Chaos avec le prix implicite via Divine.<br>
        Les annonces non exécutées et les price fixers n’entrent pas dans le calcul.
      </div>
    </section>
  </widget>
</template>

<script lang="ts">
import type { WidgetSpec } from '@/web/overlay/interfaces'

export default {
  widget: {
    type: 'flip-scanner',
    instances: 'multi'
  } satisfies WidgetSpec
}
</script>

<script setup lang="ts">
import { computed, inject, PropType, ref, watch } from 'vue'
import Widget from '@/web/overlay/Widget.vue'
import { AppConfig } from '@/web/Config'
import { useLeagues } from '@/web/background/Leagues'
import type { FlipScannerWidget, WidgetManager } from '@/web/overlay/interfaces'
import type { FlipOpportunity, FlipScan } from './flip-scanner'
import { scanFlips } from './flip-scanner'

const props = defineProps({
  config: {
    type: Object as PropType<FlipScannerWidget>,
    required: true
  }
})

const wm = inject<WidgetManager>('wm')!
if (props.config.wmFlags[0] === 'uninitialized') {
  props.config.anchor = { pos: 'cc', x: 50, y: 50 }
  props.config.wmTitle = '{icon=fa-chart-line} Flip scanner'
  props.config.capitalDivines = 100
  props.config.targetDivines = 300
  props.config.minEdgePercent = 1.5
  wm.show(props.config.wmId)
}
props.config.wmFlags = ['invisible-on-blur']

const leagues = useLeagues()
const leagueId = computed(() => leagues.selectedId.value ?? AppConfig().leagueId ?? 'Standard')
const scan = ref<FlipScan | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
const filter = ref<'safe' | 'all'>('safe')
const expanded = ref<string | null>(null)

const visibleOpportunities = computed(() => (scan.value?.opportunities ?? [])
  .filter(value => value.edge * 100 >= props.config.minEdgePercent)
  .filter(value => filter.value === 'all' || (!value.suspicious && value.confidence >= 75))
  .slice(0, 50))

const formattedTimestamp = computed(() => scan.value
  ? new Date(scan.value.latestTimestamp * 1000).toLocaleString()
  : '')

async function load () {
  loading.value = true
  error.value = null
  try {
    scan.value = await scanFlips(leagueId.value)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    loading.value = false
  }
}

function route (opportunity: FlipOpportunity) {
  return opportunity.direction === 'chaos-to-divine'
    ? 'Chaos → achat → Divine'
    : 'Divine → achat → Chaos'
}

function theoreticalProfit (opportunity: FlipOpportunity) {
  return formatNumber(props.config.capitalDivines * opportunity.edge, 2)
}

function formatDivines (chaos: number) {
  const rate = scan.value?.chaosPerDivine ?? 1
  return `${formatNumber(chaos / rate, 1)} div`
}

function formatNumber (value: number, digits = 0) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: digits }).format(value)
}

function percent (value: number) {
  return `${formatNumber(value * 100, 1)}%`
}

function edgeColor (edge: number) {
  return edge >= 0.03 ? 'text-emerald-300' : edge >= 0.015 ? 'text-amber-300' : 'text-gray-300'
}

function confidenceColor (confidence: number) {
  return confidence >= 80 ? 'bg-emerald-900 text-emerald-300' : confidence >= 65 ? 'bg-amber-900 text-amber-300' : 'bg-red-950 text-red-300'
}

function toggleDetails (itemId: string) {
  expanded.value = expanded.value === itemId ? null : itemId
}

let initialScanStarted = false
watch([leagues.isLoading, leagueId], ([leaguesLoading]) => {
  if (!leaguesLoading && !initialScanStarted) {
    initialScanStarted = true
    load()
  }
}, { immediate: true })
</script>

<style lang="postcss" module>
.panel {
  width: min(72rem, calc(100vw - 2rem));
  height: min(44rem, calc(100vh - 3rem));
  overflow: hidden;
}

.results {
  min-height: 12rem;
}

.results th,
.results td {
  overflow: hidden;
}
</style>
