<template>
  <Widget :config="config" move-handles="tc" :hideable="false" :inline-edit="false">
    <div :class="$style.panneau">
      <div :class="$style.entete">
        <span :class="$style.titre">Rejeu de mort</span>
        <span :class="$style.compte">{{ clips.length }} / {{ MAX_CLIPS }}</span>
        <button :class="$style.bouton" title="Fermer" @click="wm.hide(config.wmId)">
          <i class="fas fa-times" />
        </button>
      </div>

      <div v-if="!config.actif" :class="$style.vide">
        Rejeu désactivé : survoler ce widget et cliquer « Edit » à sa gauche pour l'activer.
      </div>
      <div v-else-if="!clips.length" :class="$style.vide">Aucune mort enregistrée.</div>

      <template v-if="choisi">
        <video ref="lecteur" :key="choisi.chemin" :src="urlClip(choisi.chemin)" :class="$style.video"
          autoplay controls muted @loadedmetadata="appliquerVitesse" />
        <div :class="$style.commandes">
          <button :class="$style.bouton" title="Image précédente" @click="deplacer(-1)">
            <i class="fas fa-step-backward" />
          </button>
          <button :class="$style.bouton" title="Lecture / pause" @click="basculerLecture">
            <i class="fas fa-play" />
          </button>
          <button :class="$style.bouton" title="Image suivante" @click="deplacer(1)">
            <i class="fas fa-step-forward" />
          </button>
          <input v-model.number="vitesse" type="range" :min="VITESSE_MIN" :max="VITESSE_MAX" step="0.25"
            title="Vitesse de lecture" :class="$style.vitesse" @input="appliquerVitesse">
          <span :class="$style.valeurVitesse">x{{ vitesse }}</span>
        </div>
      </template>

      <ul v-if="clips.length" :class="$style.liste">
        <li v-for="c in clips" :key="c.chemin" :class="[$style.ligne, { [$style.choisie]: c === choisi }]"
          @click="choisir(c)">
          <span :class="$style.heure">{{ libelleHeure(c.heure) }}</span>
          <span :class="$style.nom">{{ c.personnage }}</span>
        </li>
      </ul>
    </div>
  </Widget>
</template>

<script lang="ts">
import type { WidgetSpec, RejeuMortWidget } from '../overlay/interfaces'

export default {
  widget: {
    type: 'rejeu-mort',
    instances: 'multi',
    trNameKey: 'Rejeu de mort'
  } satisfies WidgetSpec
}
</script>

<script setup lang="ts">
import { inject, ref, watch, onUnmounted } from 'vue'
import { Host } from '@/web/background/IPC'
import type { WidgetManager } from '../overlay/interfaces'
import {
  ajouterClip, DUREE_PAR_DEFAUT, genererMotDePasse, imageSuivante, limiterVitesse, lireStockage,
  MAX_CLIPS, urlClip, VITESSE_MAX, VITESSE_MIN, type Clip
} from './rejeu'
import Widget from '../overlay/Widget.vue'

const CLE_STOCKAGE = 'apt-rejeu-mort'

const props = defineProps<{
  config: RejeuMortWidget
}>()

const wm = inject<WidgetManager>('wm')!

if (props.config.wmFlags[0] === 'uninitialized') {
  props.config.wmTitle = '{icon=fa-video} Rejeu de mort'
  props.config.anchor = { pos: 'tr', x: 99, y: 12 }
  props.config.toggleKey = null
  props.config.actif = false
  props.config.personnages = []
  props.config.dureeSecondes = DUREE_PAR_DEFAUT
  props.config.motDePasse = genererMotDePasse()
  wm.show(props.config.wmId)
}
props.config.wmFlags = ['invisible-on-blur']

const clips = ref<Clip[]>(lireStockage(localStorage.getItem(CLE_STOCKAGE)))
const choisi = ref<Clip | null>(clips.value[0] ?? null)
const lecteur = ref<HTMLVideoElement | null>(null)
const vitesse = ref(0.5)

const FORMAT_HEURE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'medium' })
const libelleHeure = (iso: string) => FORMAT_HEURE.format(new Date(iso))

watch(clips, (valeur) => {
  localStorage.setItem(CLE_STOCKAGE, JSON.stringify(valeur))
}, { deep: true })

function choisir (clip: Clip) {
  choisi.value = clip
}

function appliquerVitesse () {
  vitesse.value = limiterVitesse(vitesse.value)
  if (lecteur.value) lecteur.value.playbackRate = vitesse.value
}

function basculerLecture () {
  const v = lecteur.value
  if (!v) return
  if (v.paused) v.play().catch(() => {})
  else v.pause()
}

function deplacer (sens: 1 | -1) {
  const v = lecteur.value
  if (!v) return
  v.pause()
  v.currentTime = imageSuivante(v.currentTime, sens, v.duration)
}

const mort = Host.onEvent('MAIN->CLIENT::rejeu-mort', (e) => {
  const clip = { chemin: e.chemin, heure: e.heure, personnage: e.personnage }
  clips.value = ajouterClip(clips.value, clip)
  choisi.value = clips.value[0]
  wm.show(props.config.wmId)
})

const raccourci = Host.onEvent('MAIN->CLIENT::widget-action', (e) => {
  if (e.target !== `rejeu-mort:${props.config.wmId}`) return
  // Le raccourci ouvre toujours (il active aussi l'overlay) : on ferme avec la croix.
  wm.show(props.config.wmId)
})

onUnmounted(() => {
  mort.abort()
  raccourci.abort()
})
</script>

<style lang="postcss" module>
.panneau {
  width: 36rem;
  max-width: 100%;
  @apply rounded border border-gray-700 text-gray-200;
  background: rgba(20, 20, 20, 0.92);
}

.entete {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  @apply px-2 py-1 border-b border-gray-700;
}

.titre {
  @apply font-bold;
  color: #e9cf9e;
}

.compte {
  @apply text-gray-500 flex-1;
}

.bouton {
  @apply rounded text-gray-400;
  width: 1.75rem;
  height: 1.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &:hover {
    @apply bg-gray-700 text-gray-100;
  }
}

.vide {
  @apply px-2 py-3 text-center text-gray-500;
}

.video {
  width: 100%;
  background: #000;
}

.commandes {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  @apply px-2 py-1 border-b border-gray-700;
}

.vitesse {
  flex: 1;
}

.valeurVitesse {
  @apply font-mono text-gray-400;
  width: 3rem;
}

.liste {
  max-height: 10rem;
  overflow-y: auto;
}

.ligne {
  display: flex;
  gap: 0.75rem;
  cursor: pointer;
  @apply px-2 py-1 border-b border-gray-800;

  &:hover {
    @apply bg-gray-800;
  }
}

.choisie {
  @apply bg-gray-700;
}

.heure {
  @apply text-gray-500 text-xs;
  width: 8rem;
}

.nom {
  flex: 1;
}
</style>
