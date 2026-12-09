<template>
  <FenetreMaison :config="config" titre="Rejeu de mort" :etat="etat" :aide="AIDE" largeur="36rem">
    <div :class="$style.reglages">
      <label :class="$style.allume">
        <input v-model="config.actif" type="checkbox"> Rejeu allumé
      </label>
      <span :class="$style.duree">Durée du clip</span>
      <div class="apt-segments" role="radiogroup" aria-label="Durée du clip">
        <button v-for="d in DUREES_CLIP" :key="d" role="radio" :aria-checked="config.dureeSecondes === d"
          @click="config.dureeSecondes = d">{{ d }} s</button>
      </div>
    </div>

    <div v-if="!config.actif" :class="$style.vide">
      Le rejeu est éteint. Coche « Rejeu allumé » pour lancer OBS et garder les dernières secondes de jeu.
    </div>
    <div v-else-if="!clips.length" :class="$style.vide">Enregistrement en cours. Aucune mort pour l'instant.</div>

    <template v-if="choisi">
      <video ref="lecteur" :key="choisi.chemin" :src="urlClip(choisi.chemin)" :class="$style.video"
        autoplay controls muted @loadedmetadata="appliquerVitesse" />
      <div :class="$style.commandes">
        <button class="apt-btn" aria-label="Image précédente" title="Image précédente" @click="deplacer(-1)">
          <i class="fas fa-step-backward" />
        </button>
        <button class="apt-btn" aria-label="Lecture ou pause" title="Lecture / pause" @click="basculerLecture">
          <i class="fas fa-play" />
        </button>
        <button class="apt-btn" aria-label="Image suivante" title="Image suivante" @click="deplacer(1)">
          <i class="fas fa-step-forward" />
        </button>
        <input v-model.number="vitesse" type="range" :min="VITESSE_MIN" :max="VITESSE_MAX" step="0.25"
          title="Vitesse de lecture" aria-label="Vitesse de lecture" :class="$style.vitesse" @input="appliquerVitesse">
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
  </FenetreMaison>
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
import { computed, inject, ref, watch, onUnmounted } from 'vue'
import { Host } from '@/web/background/IPC'
import type { WidgetManager } from '../overlay/interfaces'
import {
  ajouterClip, DUREE_PAR_DEFAUT, DUREES_CLIP, genererMotDePasse, imageSuivante, limiterVitesse, lireStockage,
  urlClip, VITESSE_MAX, VITESSE_MIN, type Clip
} from './rejeu'
import FenetreMaison from '../overlay/FenetreMaison.vue'

const CLE_STOCKAGE = 'apt-rejeu-mort'
const AIDE = 'Allumé, le rejeu garde les dernières secondes de jeu grâce à OBS (lancé et réglé par APT) ' +
  'et te les montre au ralenti après chaque mort. Choisis ici la durée du clip : 10, 20 ou 30 secondes.'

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
const etat = computed(() => props.config.actif ? `Enregistre, clip de ${props.config.dureeSecondes} s` : 'Éteint')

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
.reglages {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  padding: 0.6rem 0.75rem;
  border-bottom: 1px solid var(--apt-filet);
}

.allume {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;

  input {
    width: 1.1rem;
    height: 1.1rem;
    accent-color: var(--apt-accent);
  }
}

.duree {
  margin-left: auto;
  color: var(--apt-sourd);
}

.vide {
  padding: 0.75rem;
  color: var(--apt-sourd);
}

.video {
  width: 100%;
  background: #000;
}

.commandes {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 0.5rem;
  border-bottom: 1px solid var(--apt-filet);
}

.vitesse {
  flex: 1;
  accent-color: var(--apt-accent);
}

.valeurVitesse {
  width: 3rem;
  color: var(--apt-sourd);
}

.liste {
  max-height: 10rem;
  overflow-y: auto;
}

.ligne {
  display: flex;
  gap: 0.75rem;
  cursor: pointer;
  padding: 0.25rem 0.75rem;
  border-bottom: 1px solid var(--apt-filet);

  &:hover {
    background: var(--apt-fond-tete);
  }
}

.choisie {
  background: var(--apt-actif);
}

.heure {
  width: 8rem;
  font-size: 0.85rem;
  color: var(--apt-sourd);
}

.nom {
  flex: 1;
}
</style>
