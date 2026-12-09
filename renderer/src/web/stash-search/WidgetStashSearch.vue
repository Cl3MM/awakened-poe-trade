<template>
  <FenetreMaison :config="config" :titre="config.wmTitle || 'Recherches'" :etat="etat" :aide="AIDE" largeur="20rem">
    <template #actions>
      <button class="apt-btn" aria-label="Modifier les recherches" :aria-pressed="edition"
        title="Ajouter, renommer ou supprimer des recherches" @click="edition = !edition">
        <i class="fas fa-pen" />
      </button>
    </template>
    <div v-if="edition" :class="$style.corps">
      <input v-model="config.wmTitle" class="apt-champ" aria-label="Titre de la fenêtre" placeholder="Titre de la fenêtre">
      <div v-for="entry in config.entries" :key="entry.id" :class="$style.edition">
        <div :class="$style.champs">
          <input v-model="entry.name" class="apt-champ" aria-label="Nom de la recherche" placeholder="Nom">
          <input v-model="entry.text" class="apt-champ" aria-label="Texte ou regex cherché" placeholder="Texte cherché"
            :class="{ [$style.trop]: entry.text.length > 250 }">
        </div>
        <button class="apt-btn" :class="$style.suppr" aria-label="Supprimer cette recherche" title="Supprimer cette recherche"
          @click="config.entries = supprimerRecherche(config.entries, entry.id)">
          <i class="fas fa-trash" />
        </button>
      </div>
      <button :class="$style.ajouter" @click="config.entries = ajouterRecherche(config.entries)">
        + Ajouter une recherche
      </button>
    </div>
    <div v-else :class="$style.corps">
      <ui-toggle v-if="hasHotkeys" v-model="config.enableHotkeys">{{ t('stash_search.enable_keys') }}</ui-toggle>
      <button v-for="entry in config.entries" :key="entry.id" :class="$style.searchBtn" @click="stashSearch(entry.text)">
        <span :class="$style.nom">{{ libelle(entry) }}</span>
        <span v-if="entry.name.trim()" :class="$style.texte">{{ entry.text }}</span>
        <span v-if="entry.hotkey && config.enableHotkeys" :class="$style.hotkey">{{ entry.hotkey }}</span>
      </button>
    </div>
  </FenetreMaison>
</template>

<script lang="ts">
import type { WidgetSpec } from '../overlay/interfaces.js'
import type { StashSearchWidget } from './widget.js'

export default {
  widget: {
    type: 'stash-search',
    instances: 'multi',
    trNameKey: 'stash_search.name',
    defaultInstances: (): StashSearchWidget[] => {
      return [{
        wmId: 0,
        wmType: 'stash-search',
        wmTitle: 'Map rolling',
        wmWants: 'hide',
        wmZorder: null,
        wmFlags: ['invisible-on-blur'],
        anchor: {
          pos: 'tl',
          x: 35,
          y: 46
        },
        enableHotkeys: true,
        entries: [
          { id: 1, name: '', text: '"Pack Size: +3"', hotkey: null },
          { id: 2, name: '', text: 'Reflect', hotkey: null },
          { id: 3, name: '', text: '"Cannot Leech Life"', hotkey: null },
          { id: 4, name: '', text: '"Cannot Leech Mana"', hotkey: null }
        ]
      }, {
        wmId: 0,
        wmType: 'stash-search',
        wmTitle: 'Dump sorting',
        wmWants: 'hide',
        wmZorder: null,
        wmFlags: ['invisible-on-blur'],
        anchor: {
          pos: 'tl',
          x: 34,
          y: 56
        },
        enableHotkeys: true,
        entries: [
          { id: 1, name: '', text: 'Currency', hotkey: null },
          { id: 2, name: '', text: '"Divination Card"', hotkey: null },
          { id: 3, name: '', text: 'Fossil', hotkey: null },
          { id: 4, name: '', text: '"Map Tier"', hotkey: null },
          { id: 5, name: '', text: '"Map Device" "Rarity: Normal"', hotkey: null },
          { id: 6, name: '', text: 'Tane Laboratory', hotkey: null }
        ]
      }]
    }
  } satisfies WidgetSpec
}
</script>

<script setup lang="ts">
import { inject, computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { MainProcess } from '@/web/background/IPC'
import { pushHostConfig } from '@/web/Config'
import type { WidgetManager } from '../overlay/interfaces.js'

import FenetreMaison from '../overlay/FenetreMaison.vue'
import { ajouterRecherche, libelle, supprimerRecherche } from './recherches.js'
import UiToggle from '@/web/ui/UiToggle.vue'

const props = defineProps<{
  config: StashSearchWidget
}>()

const wm = inject<WidgetManager>('wm')!

if (props.config.wmFlags[0] === 'uninitialized') {
  props.config.wmFlags = ['invisible-on-blur']
  props.config.anchor = {
    pos: 'tl',
    x: (Math.random() * (40 - 20) + 20),
    y: (Math.random() * (40 - 20) + 20)
  }
  props.config.enableHotkeys = true
  props.config.entries = [{
    id: 1, text: 'Currency', name: '', hotkey: null
  }]
  wm.show(props.config.wmId)
}

function stashSearch (text: string) {
  MainProcess.sendEvent({
    name: 'CLIENT->MAIN::user-action',
    payload: { action: 'stash-search', text }
  })
}

const AIDE = 'Chaque bouton est une recherche enregistrée : un clic l\'écrit dans la case de recherche du coffre ouvert, et le jeu surligne les objets qui y répondent. Le crayon permet d\'ajouter, de renommer ou de supprimer des recherches.'
const edition = ref(false)
const etat = computed(() => `${props.config.entries.length} recherche${props.config.entries.length > 1 ? 's' : ''}`)

const hasHotkeys = computed(() => props.config
  .entries.some(entry => entry.hotkey != null))

watch(() => props.config.enableHotkeys, () => {
  pushHostConfig()
})

const { t } = useI18n()
</script>

<style lang="postcss" module>
.corps {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: 0.6rem;
  max-height: 60vh;
  overflow-y: auto;
}

.searchBtn {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  padding: 0.4rem 0.6rem;
  border-radius: 4px;
  text-align: left;
  border: 1px solid var(--apt-filet);
  background: var(--apt-fond-tete);
  overflow: hidden;

  &:hover {
    background: var(--apt-actif);
  }
}

.nom,
.texte {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.texte {
  font-size: 0.85rem;
  color: var(--apt-sourd);
}

.hotkey {
  align-self: flex-start;
  padding: 0 0.25rem;
  border-radius: 3px;
  font-size: 0.8rem;
  background: var(--apt-sourd);
  color: var(--apt-fond-creux);
}

.edition {
  display: flex;
  gap: 0.25rem;
  align-items: flex-start;
  padding: 0.4rem;
  border: 1px dashed var(--apt-bord);
  border-radius: 4px;
}

.champs {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}

.trop {
  border-color: var(--apt-danger);
}

.suppr {
  color: var(--apt-danger);
}

.ajouter {
  height: 2.25rem;
  border: 1px dashed var(--apt-accent);
  border-radius: 4px;
  color: var(--apt-accent);

  &:hover {
    background: var(--apt-fond-tete);
  }
}
</style>
