<template>
  <Widget :config="config" move-handles="tc" :hideable="false" :inline-edit="false">
    <div :class="$style.panneau">
      <div :class="$style.entete">
        <span :class="$style.titre">Journal Faustus</span>
        <span :class="$style.compte">{{ liste.length }} / {{ MAX_ECHANGES }}</span>
        <button :class="$style.bouton" title="Fermer" @click="wm.hide(config.wmId)">
          <i class="fas fa-times" />
        </button>
      </div>

      <form :class="$style.formulaire" @submit.prevent="enregistrer">
        <input v-model="saisie.objet" :class="[$style.champ, $style.objet]" placeholder="objet" title="Objet">
        <input v-model="saisie.quantite" :class="$style.champ" placeholder="qté" title="Quantité">
        <input v-model="saisie.prix" :class="$style.champ" placeholder="prix" title="Prix unitaire">
        <button type="button" :class="$style.bouton" :title="`Devise : ${saisie.devise} (cliquer pour changer)`"
          @click="saisie.devise = saisie.devise === 'chaos' ? 'divine' : 'chaos'">
          <img :src="`/images/${saisie.devise}.png`" :class="$style.icone">
        </button>
        <button type="button" :class="[$style.sens, saisie.sens === 'vente' ? $style.vente : $style.achat]"
          title="Sens de l'échange (cliquer pour changer)"
          @click="saisie.sens = saisie.sens === 'achat' ? 'vente' : 'achat'">
          {{ saisie.sens === 'achat' ? 'Achat' : 'Vente' }}
        </button>
        <span :class="$style.apercu" :title="titreApercu">{{ apercu }}</span>
        <button type="submit" :class="$style.enregistrer" :disabled="!echangeSaisi">Enregistrer</button>
      </form>

      <div :class="$style.recherche">
        <input v-model="recherche" :class="[$style.champ, $style.objet]" placeholder="rechercher un objet" title="Recherche par objet">
        <span :class="$style.totaux">
          <span v-for="d in DEVISES" :key="d" :class="$style.devise">
            <img :src="`/images/${d}.png`" :class="$style.petiteIcone">
            <span :class="$style.achat" title="Total des achats">achats {{ nombre(somme[d].achat) }}</span>
            <span :class="$style.vente" title="Total des ventes">ventes {{ nombre(somme[d].vente) }}</span>
          </span>
        </span>
      </div>

      <div v-if="!lignes.length" :class="$style.vide">
        {{ liste.length ? 'Aucun échange ne correspond à la recherche.' : 'Aucun échange enregistré.' }}
      </div>
      <ul v-else :class="$style.liste">
        <li v-for="e in lignes" :key="e.id" :class="$style.ligne">
          <span :class="$style.date" :title="e.date">{{ libelleDate(e.date) }}</span>
          <span :class="e.sens === 'vente' ? $style.vente : $style.achat">{{ e.sens === 'vente' ? 'Vente' : 'Achat' }}</span>
          <span :class="$style.detail">
            {{ nombre(e.quantite) }} × {{ e.objet }}
            <span :class="$style.secondaire">à {{ nombre(e.prix) }}</span>
            <img :src="`/images/${e.devise}.png`" :class="$style.petiteIcone">
          </span>
          <span :class="$style.total">{{ nombre(e.total) }}</span>
          <button :class="$style.bouton" title="Supprimer cette ligne" @click="liste = supprimer(liste, e.id)">
            <i class="fas fa-trash" />
          </button>
        </li>
      </ul>
    </div>
  </Widget>
</template>

<script lang="ts">
import type { WidgetSpec, JournalFaustusWidget } from '../overlay/interfaces'

export default {
  widget: {
    type: 'journal-faustus',
    instances: 'multi',
    trNameKey: 'Journal Faustus'
  } satisfies WidgetSpec
}
</script>

<script setup lang="ts">
import { computed, inject, reactive, ref, watch, onUnmounted } from 'vue'
import { Host } from '@/web/background/IPC'
import type { WidgetManager } from '../overlay/interfaces'
import {
  ajouter, creerEchange, DEVISES, filtrer, lireStockage, MAX_ECHANGES, supprimer, totaux,
  type Echange, type Saisie
} from './journal'
import Widget from '../overlay/Widget.vue'

const CLE_STOCKAGE = 'apt-journal-faustus'

const props = defineProps<{
  config: JournalFaustusWidget
}>()

const wm = inject<WidgetManager>('wm')!

if (props.config.wmFlags[0] === 'uninitialized') {
  props.config.wmTitle = '{icon=fa-book} Journal Faustus'
  props.config.anchor = { pos: 'tr', x: 99, y: 12 }
  props.config.toggleKey = null
  wm.show(props.config.wmId)
}
props.config.wmFlags = ['invisible-on-blur']

const liste = ref<Echange[]>(lireStockage(localStorage.getItem(CLE_STOCKAGE)))
const saisie = reactive<Saisie>({ objet: '', quantite: '', prix: '', devise: 'chaos', sens: 'achat' })
const recherche = ref('')

const echangeSaisi = computed(() => creerEchange(saisie, '', new Date()))
const lignes = computed(() => filtrer(liste.value, recherche.value))
const somme = computed(() => totaux(lignes.value))

const FORMAT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const FORMAT_DATE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' })

const nombre = (valeur: number) => FORMAT.format(valeur)
const libelleDate = (iso: string) => FORMAT_DATE.format(new Date(iso))
const apercu = computed(() => echangeSaisi.value ? `= ${nombre(echangeSaisi.value.total)}` : '=')
const titreApercu = computed(() => {
  const e = echangeSaisi.value
  if (!e) return 'Saisir un objet, une quantité et un prix unitaire'
  return `Total exact ${nombre(e.quantite * e.prix)}, arrondi au supérieur pour Faustus`
})

watch(liste, (valeur) => {
  localStorage.setItem(CLE_STOCKAGE, JSON.stringify(valeur))
}, { deep: true })

function enregistrer () {
  const echange = creerEchange(saisie, `${Date.now()}`, new Date())
  if (!echange) return
  liste.value = ajouter(liste.value, echange)
  saisie.objet = ''
  saisie.quantite = ''
  saisie.prix = ''
}

const raccourci = Host.onEvent('MAIN->CLIENT::widget-action', (e) => {
  if (e.target !== `journal-faustus:${props.config.wmId}`) return
  // Le raccourci ouvre toujours (il active aussi l'overlay) : on ferme avec la croix.
  wm.show(props.config.wmId)
})
onUnmounted(() => { raccourci.abort() })
</script>

<style lang="postcss" module>
.panneau {
  width: 40rem;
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

.formulaire,
.recherche {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  @apply px-2 py-1 border-b border-gray-700;
}

.champ {
  width: 4.5rem;
  @apply bg-gray-800 rounded px-2 py-0.5 text-gray-100;
}

.objet {
  flex: 1;
  min-width: 0;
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

.icone {
  width: 1.25rem;
  height: 1.25rem;
}

.petiteIcone {
  width: 1rem;
  height: 1rem;
  display: inline-block;
  vertical-align: middle;
}

.sens {
  @apply px-2 py-0.5 rounded font-bold;
  width: 4rem;

  &:hover {
    @apply bg-gray-700;
  }
}

.achat {
  @apply text-blue-300;
}

.vente {
  @apply text-orange-300;
}

.apercu {
  min-width: 3.5rem;
  @apply text-right font-mono font-bold;
  color: #e9cf9e;
}

.enregistrer {
  @apply px-2 py-0.5 rounded bg-gray-700 text-gray-100;

  &:disabled {
    @apply text-gray-500;
  }

  &:not(:disabled):hover {
    @apply bg-gray-600;
  }
}

.totaux {
  display: flex;
  gap: 0.75rem;
  @apply text-xs font-mono;
}

.devise {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.vide {
  @apply px-2 py-3 text-center text-gray-500;
}

.liste {
  max-height: 22rem;
  overflow-y: auto;
}

.ligne {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  @apply px-2 py-1 border-b border-gray-800;
}

.date {
  @apply text-gray-500 text-xs;
  width: 6.5rem;
  flex-shrink: 0;
}

.detail {
  flex: 1;
  min-width: 0;
}

.secondaire {
  @apply text-gray-400;
}

.total {
  @apply font-mono font-bold text-right;
  min-width: 4rem;
  color: #e9cf9e;
}
</style>
