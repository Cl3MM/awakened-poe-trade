<template>
  <FenetreMaison :config="config" titre="Chuchotements" :etat="etat" :aide="AIDE" largeur="34rem">
    <template #actions>
      <button class="apt-btn" aria-label="Vider" :disabled="!aVider" title="Supprimer les lignes non épinglées"
        @click="viderTout">
        <i class="fas fa-broom" />
      </button>
    </template>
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
        <button class="apt-btn" :aria-pressed="c.epingle"
          :title="c.epingle ? 'Désépingler' : 'Épingler (jamais purgé)'" @click="liste = basculerEpingle(liste, c.id)">
          <i class="fas fa-thumbtack" />
        </button>
        <button class="apt-btn" title="Supprimer cette ligne" @click="liste = supprimer(liste, c.id)">
          <i class="fas fa-trash" />
        </button>
      </li>
    </ul>
  </FenetreMaison>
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
import FenetreMaison from '../overlay/FenetreMaison.vue'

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
const etat = computed(() => `${liste.value.length} demande${liste.value.length > 1 ? 's' : ''}`)
const AIDE = 'Les demandes d\'achat reçues par message privé apparaissent ici, avec l\'onglet et la case de l\'objet. La punaise garde une ligne (elle n\'est jamais purgée), la corbeille la supprime, le balai vide les lignes non épinglées.'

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
.vide {
  padding: 0.75rem;
  color: var(--apt-sourd);
}

.liste {
  max-height: 60vh;
  overflow-y: auto;
}

.ligne {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 0.5rem;
  border-bottom: 1px solid var(--apt-filet);
}

.epingle {
  background: var(--apt-fond-tete);
}

.heure {
  min-width: 3.5rem;
  color: var(--apt-sourd);
}

.detail {
  flex: 1;
  min-width: 0;
}

.acheteur {
  font-weight: 700;
}

.objet {
  color: var(--apt-accent-clair);
}

.secondaire {
  font-size: 0.9rem;
  color: var(--apt-sourd);
}

.prix {
  color: var(--apt-texte);
}
</style>
