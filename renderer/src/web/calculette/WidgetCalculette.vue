<template>
  <Widget :config="config" move-handles="tc" :hideable="false" :inline-edit="false">
    <div ref="barre" :class="$style.barre" @mousedown="activerOverlaySiEpinglee">
      <button :class="$style.bouton" :title="`Devise : ${config.devise} (cliquer pour changer)`" @click="changerDevise">
        <img :src="`/images/${config.devise}.png`" :class="$style.icone">
      </button>
      <template v-if="!config.replie">
        <input ref="champQuantite" v-model="quantite" :class="$style.champ" placeholder="qté" title="Quantité"
          @keydown.enter="copier">
        <span :class="$style.signe">×</span>
        <input v-model="prix" :class="$style.champ" placeholder="prix" title="Prix unitaire"
          @keydown.enter="copier">
        <span :class="$style.signe">=</span>
      </template>
      <button :class="[$style.total, { [$style.copie]: copie }]" :disabled="!total"
        :title="titreTotal" @click="copier">
        {{ copie ? 'copié' : formaterTotal(total ? total.aPayer : null) }}
      </button>
      <button :class="$style.bouton" :title="config.replie ? 'Déplier' : 'Replier'" @click="config.replie = !config.replie">
        <i class="fas" :class="config.replie ? 'fa-chevron-right' : 'fa-chevron-left'" />
      </button>
      <button :class="[$style.bouton, { [$style.epingle]: config.epingle }]"
        :title="config.epingle ? 'Désépingler (masquée hors overlay)' : 'Épingler (reste visible sur le jeu)'"
        @click="basculerEpingle">
        <i class="fas fa-thumbtack" />
      </button>
      <button :class="$style.bouton" title="Fermer" @click="wm.hide(config.wmId)">
        <i class="fas fa-times" />
      </button>
    </div>
  </Widget>
</template>

<script lang="ts">
import type { WidgetSpec, CalculetteWidget } from '../overlay/interfaces'

export default {
  widget: {
    type: 'calculette',
    instances: 'multi',
    trNameKey: 'Calculette Faustus'
  } satisfies WidgetSpec
}
</script>

<script setup lang="ts">
import { computed, inject, ref, watch, nextTick, onUnmounted } from 'vue'
import { Host } from '@/web/background/IPC'
import type { WidgetManager } from '../overlay/interfaces'
import { calculerTotal, formaterTotal } from './calcul'
import Widget from '../overlay/Widget.vue'

const props = defineProps<{
  config: CalculetteWidget
}>()

const wm = inject<WidgetManager>('wm')!

if (props.config.wmFlags[0] === 'uninitialized') {
  props.config.wmTitle = '{icon=fa-calculator} Calculette'
  props.config.anchor = { pos: 'tc', x: 50, y: 4 }
  props.config.toggleKey = null
  props.config.devise = 'chaos'
  props.config.replie = false
  props.config.epingle = false
  wm.show(props.config.wmId)
}
props.config.wmFlags = props.config.epingle ? [] : ['invisible-on-blur']

const champQuantite = ref<HTMLInputElement | null>(null)
const quantite = ref('')
const prix = ref('')
const copie = ref(false)
const total = computed(() => calculerTotal(quantite.value, prix.value))

const titreTotal = computed(() => {
  if (!total.value) return 'Saisir une quantité et un prix unitaire'
  const exact = formaterTotal(total.value.exact)
  return total.value.exact === total.value.aPayer
    ? 'Cliquer pour copier'
    : `Total exact ${exact}, arrondi au supérieur pour Faustus. Cliquer pour copier`
})

watch([quantite, prix], () => { copie.value = false })

function basculerEpingle () {
  props.config.epingle = !props.config.epingle
  wm.setFlag(props.config.wmId, 'invisible-on-blur', !props.config.epingle)
}

// Épinglée sur le jeu, la barre signale sa place à main, qui suit le curseur et lui donne
// la souris au survol (le clic n'atteint plus le jeu) ; un clic passe l'overlay en mode
// interactif, comme Maj + Espace. Relevée toutes les 500 ms : suit un déplacement du widget.
const barre = ref<HTMLElement | null>(null)
let zoneEnvoyee: string | undefined

function envoyerZone (epinglee: boolean) {
  const r = barre.value?.getBoundingClientRect()
  const zone = epinglee && r && r.width > 0
    ? { x: window.screenX + r.left, y: window.screenY + r.top, largeur: r.width, hauteur: r.height }
    : null
  const cle = JSON.stringify(zone)
  if (cle === zoneEnvoyee) return
  zoneEnvoyee = cle
  Host.sendEvent({ name: 'OVERLAY->MAIN::zone-widget-epingle', payload: { zone } })
}
const suiviZone = setInterval(() => { envoyerZone(props.config.epingle) }, 500)

function activerOverlaySiEpinglee () {
  if (!props.config.epingle) return
  Host.sendEvent({ name: 'OVERLAY->MAIN::activer-overlay', payload: undefined })
}

function changerDevise () {
  props.config.devise = props.config.devise === 'chaos' ? 'divine' : 'chaos'
}

async function copier () {
  if (!total.value) return
  try {
    await navigator.clipboard.writeText(String(total.value.aPayer))
    copie.value = true
  } catch (err) {
    console.error('Calculette : copie impossible dans le presse-papiers', err)
  }
}

const raccourci = Host.onEvent('MAIN->CLIENT::widget-action', (e) => {
  if (e.target !== `calculette:${props.config.wmId}`) return
  // Le raccourci ouvre toujours (il active aussi l'overlay) : on ferme avec la croix.
  props.config.replie = false
  wm.show(props.config.wmId)
  nextTick(() => { champQuantite.value?.select() })
})
onUnmounted(() => {
  raccourci.abort()
  clearInterval(suiviZone)
  envoyerZone(false)
})
</script>

<style lang="postcss" module>
.barre {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  @apply px-1 py-1 rounded;
  background: rgba(20, 20, 20, 0.9);
  @apply border border-gray-700 text-gray-200;
}

.bouton {
  @apply rounded text-gray-400;
  width: 1.75rem;
  height: 1.75rem;
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover {
    @apply bg-gray-700 text-gray-100;
  }
}

.icone {
  width: 1.25rem;
  height: 1.25rem;
}

.champ {
  width: 4.5rem;
  @apply bg-gray-800 rounded px-2 py-0.5 text-right text-gray-100 font-mono;
}

.signe {
  @apply text-gray-500;
}

.total {
  min-width: 4.5rem;
  @apply px-2 py-0.5 rounded text-right font-mono font-bold;
  color: #e9cf9e;

  &:not(:disabled):hover {
    @apply bg-gray-700;
  }
}

.copie {
  @apply text-green-400;
}

.epingle {
  color: #e9cf9e;
}
</style>
