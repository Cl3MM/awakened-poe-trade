<template>
  <Widget :config="config" move-handles="tc" :hideable="false" :inline-edit="false">
    <div :class="$style.panneau">
      <div :class="$style.entete">
        <span :class="$style.titre">Chuchotements de commerce</span>
        <span :class="$style.compte">{{ liste.length }}</span>
        <button :class="$style.vider" :disabled="!aVider" title="Supprimer les lignes non épinglées" @click="viderTout">
          Vider
        </button>
        <button :class="$style.bouton" title="Fermer" @click="wm.hide(config.wmId)">
          <i class="fas fa-times" />
        </button>
      </div>
      <div v-if="!lignes.length" :class="$style.vide">Aucune demande d'achat reçue.</div>
      <ul v-else :class="$style.liste">
        <li v-for="c in lignes" :key="c.id" :class="[$style.ligne, { [$style.epingle]: c.epingle }]">
          <span :class="$style.heure" :title="c.horodatage">{{ libelleHeure(c.horodatage, maintenant) }}</span>
          <div :class="$style.detail">
            <div>
              <span :class="$style.acheteur">{{ c.acheteur }}</span>
              veut
              <span :class="$style.objet">{{ c.quantite ? `${c.quantite} × ` : '' }}{{ c.objet }}</span>
            </div>
            <div :class="$style.secondaire">
              <span :class="$style.prix">{{ c.prix.montant }} {{ c.prix.devise }}</span>
              <span v-if="c.onglet">
                · onglet « {{ c.onglet.nom }} », colonne {{ c.onglet.gauche }}, ligne {{ c.onglet.haut }}
              </span>
            </div>
          </div>
          <button :class="[$style.bouton, { [$style.actif]: c.epingle }]"
            :title="c.epingle ? 'Désépingler' : 'Épingler (jamais purgé)'" @click="liste = basculerEpingle(liste, c.id)">
            <i class="fas fa-thumbtack" />
          </button>
          <button :class="$style.bouton" title="Supprimer cette ligne" @click="liste = supprimer(liste, c.id)">
            <i class="fas fa-trash" />
          </button>
        </li>
      </ul>
    </div>
  </Widget>
</template>

<script lang="ts">
import type { WidgetSpec, ChuchotementsWidget } from '../overlay/interfaces'

export default {
  widget: {
    type: 'chuchotements',
    instances: 'multi',
    trNameKey: 'Chuchotements de commerce'
  } satisfies WidgetSpec
}
</script>

<script setup lang="ts">
import { computed, inject, ref, watch, onUnmounted } from 'vue'
import { Host } from '@/web/background/IPC'
import { handleLine } from '@/web/client-log/client-log'
import type { WidgetManager } from '../overlay/interfaces'
import {
  ajouter, basculerEpingle, creerChuchotement, libelleHeure, lireStockage,
  ordonner, supprimer, viderNonEpingles, type Chuchotement
} from './historique'
import Widget from '../overlay/Widget.vue'

const CLE_STOCKAGE = 'apt-chuchotements'

const props = defineProps<{
  config: ChuchotementsWidget
}>()

const wm = inject<WidgetManager>('wm')!

if (props.config.wmFlags[0] === 'uninitialized') {
  props.config.wmTitle = '{icon=fa-comments} Chuchotements'
  props.config.anchor = { pos: 'tr', x: 99, y: 12 }
  props.config.toggleKey = null
  wm.show(props.config.wmId)
}
props.config.wmFlags = ['invisible-on-blur']

const liste = ref<Chuchotement[]>(lireStockage(localStorage.getItem(CLE_STOCKAGE)))
const lignes = computed(() => ordonner(liste.value))
const aVider = computed(() => liste.value.some(c => !c.epingle))
const maintenant = new Date()

watch(liste, (valeur) => {
  localStorage.setItem(CLE_STOCKAGE, JSON.stringify(valeur))
}, { deep: true })

function viderTout () {
  liste.value = viderNonEpingles(liste.value)
}

let compteur = 0
const journal = Host.onEvent('MAIN->CLIENT::game-log', (e) => {
  for (const ligne of e.lines) {
    const id = `${Date.now()}-${compteur++}`
    const nouveau = creerChuchotement(ligne, handleLine(ligne), id)
    if (nouveau) liste.value = ajouter(liste.value, nouveau)
  }
})

const raccourci = Host.onEvent('MAIN->CLIENT::widget-action', (e) => {
  if (e.target !== `chuchotements:${props.config.wmId}`) return
  // Le raccourci ouvre toujours (il active aussi l'overlay) : on ferme avec la croix.
  wm.show(props.config.wmId)
})

onUnmounted(() => {
  journal.abort()
  raccourci.abort()
})
</script>

<style lang="postcss" module>
.panneau {
  width: 34rem;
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

.vider {
  @apply px-2 py-0.5 rounded text-gray-300;

  &:not(:disabled):hover {
    @apply bg-gray-700;
  }

  &:disabled {
    @apply text-gray-600;
  }
}

.vide {
  @apply p-3 text-gray-500;
}

.liste {
  max-height: 60vh;
  overflow-y: auto;
}

.ligne {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  @apply px-2 py-1 border-b border-gray-800;
}

.epingle {
  background: rgba(233, 207, 158, 0.08);
}

.heure {
  @apply text-gray-500 font-mono;
  min-width: 3.5rem;
}

.detail {
  flex: 1;
  min-width: 0;
}

.acheteur {
  @apply font-bold text-gray-100;
}

.objet {
  color: #e9cf9e;
}

.secondaire {
  @apply text-gray-400 text-sm;
}

.prix {
  @apply text-gray-200;
}

.bouton {
  @apply rounded text-gray-500;
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover {
    @apply bg-gray-700 text-gray-100;
  }
}

.actif {
  color: #e9cf9e;
}
</style>
