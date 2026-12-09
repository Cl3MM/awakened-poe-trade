<template>
  <Widget :config="config" move-handles="none" :hideable="false" :inline-edit="false">
    <div ref="barre" :class="$style.barre" @mousedown="activerOverlaySiEpinglee">
      <span :class="$style.poignee" title="Glisser pour déplacer" @mousedown="deplacer">
        <i class="fas fa-grip-vertical" />
      </span>
      <button :class="[$style.picto, { [$style.ouvert]: choixOuvert }]" :aria-label="`Monnaie : ${monnaie.nom}`"
        :aria-expanded="choixOuvert" :title="`Monnaie : ${monnaie.nom} (cliquer pour changer)`"
        @click="choixOuvert = !choixOuvert">
        <PictoMonnaie :monnaie="monnaie" />
      </button>
      <template v-if="choixOuvert">
        <button v-for="m in MONNAIES" :key="m.id" :class="[$style.option, { [$style.choisie]: m.id === monnaie.id }]"
          :aria-pressed="m.id === monnaie.id" @click="choisirMonnaie(m.id)">
          <PictoMonnaie :monnaie="m" />{{ m.nom }}
        </button>
      </template>
      <template v-else-if="!config.replie">
        <input ref="champQuantite" v-model="quantite" class="apt-champ" :class="$style.champ" placeholder="qté"
          title="Quantité" aria-label="Quantité" @keydown.enter="copier">
        <span :class="$style.signe">×</span>
        <input v-model="prix" class="apt-champ" :class="$style.champ" placeholder="prix"
          title="Prix à l'unité" aria-label="Prix à l'unité" @keydown.enter="copier">
        <span :class="$style.signe">=</span>
      </template>
      <button :class="[$style.total, { [$style.copie]: copie }]" :disabled="!total"
        :title="titreTotal" @click="copier">
        {{ copie ? 'copié' : libelleTotal }}
      </button>
      <button class="apt-btn" aria-label="Aide" :aria-pressed="aideOuverte" title="À quoi ça sert"
        @click="aideOuverte = !aideOuverte">?</button>
      <button class="apt-btn" :aria-label="config.replie ? 'Déplier' : 'Réduire au total'"
        :title="config.replie ? 'Déplier' : 'Réduire au total'" @click="config.replie = !config.replie">
        <i class="fas" :class="config.replie ? 'fa-chevron-right' : 'fa-chevron-left'" />
      </button>
      <button class="apt-btn" aria-label="Épingler" :aria-pressed="config.epingle"
        :title="config.epingle ? 'Désépingler (masquée hors overlay)' : 'Épingler (reste visible sur le jeu)'"
        @click="basculerEpingle">
        <i class="fas fa-thumbtack" />
      </button>
      <button class="apt-btn" aria-label="Fermer" title="Fermer" @click="wm.hide(config.wmId)">
        <i class="fas fa-times" />
      </button>
      <p v-if="aideOuverte" :class="$style.aide">{{ AIDE }}</p>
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
import { infoMonnaie, MONNAIES, type Monnaie } from './monnaies'
import { demarrerDeplacement } from '../overlay/deplacement'
import PictoMonnaie from './PictoMonnaie.vue'
import Widget from '../overlay/Widget.vue'
import '../overlay/theme-bleu.css'

const AIDE = 'Quantité fois prix à l\'unité, pour un achat en lot chez Faustus. ' +
  'Clique le picto pour changer de monnaie. La poignée à gauche déplace la calculette ; ' +
  'la flèche la réduit au seul total ; la punaise la garde visible sur le jeu.'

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
const choixOuvert = ref(false)
const aideOuverte = ref(false)
const monnaie = computed(() => infoMonnaie(props.config.devise))
const total = computed(() => calculerTotal(quantite.value, prix.value))
const libelleTotal = computed(() =>
  total.value ? `${formaterTotal(total.value.aPayer)} ${monnaie.value.court}` : '–')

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
// Le choix de monnaie s'ouvre dans la barre elle-même, pour rester dans la zone mesurée.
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

function choisirMonnaie (id: Monnaie) {
  props.config.devise = id
  choixOuvert.value = false
}

function deplacer (e: MouseEvent) {
  demarrerDeplacement(props.config.anchor, e)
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
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.25rem 0.25rem 0.1rem;
  border-radius: 6px;
  background: rgba(17, 26, 43, 0.94);
  border: 1px solid var(--apt-bord);
  color: var(--apt-texte);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5);
}

.poignee {
  width: 1.1rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #5f7090;
  cursor: grab;
}

.picto,
.option {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  height: 2rem;
  padding: 0 0.4rem;
  border-radius: 4px;
  white-space: nowrap;
  color: var(--apt-sourd);

  &:hover,
  &.ouvert,
  &.choisie {
    background: var(--apt-actif);
    color: var(--apt-texte);
  }
}

.champ {
  width: 4.5rem;
  text-align: right;
  font-family: inherit;
}

.signe {
  color: var(--apt-sourd);
}

.total {
  min-width: 4rem;
  padding: 0 0.5rem;
  height: 2rem;
  border-radius: 4px;
  text-align: right;
  font-weight: 600;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;

  &:not(:disabled):hover {
    background: var(--apt-actif);
  }
}

.copie {
  color: var(--apt-accent-clair);
}

.aide {
  position: absolute;
  left: 0;
  top: calc(100% + 4px);
  z-index: 3;
  width: 22rem;
  padding: 0.6rem 0.75rem;
  line-height: 1.4;
  border-radius: 6px;
  background: var(--apt-fond-tete);
  border: 1px solid var(--apt-bord);
}
</style>
