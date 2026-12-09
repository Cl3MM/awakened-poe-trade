<template>
  <div class="flex flex-col gap-4 p-2 max-w-md">
    <ui-checkbox v-model="actif">Activer le rejeu de la mort (lance et règle OBS tout seul)</ui-checkbox>
    <div>
      <div class="mb-1">Personnages suivis</div>
      <input v-model="personnages" class="rounded bg-gray-900 px-1 block w-full font-sans"
        placeholder="séparés par des virgules ; vide = toutes les morts">
    </div>
    <div>
      <div class="mb-1">Durée du clip (secondes, de 5 à 120)</div>
      <input v-model.number="duree" class="rounded bg-gray-900 px-1 block w-16 font-poe text-center">
    </div>
    <HotkeysGeneric :hotkeys="hotkeys" />
  </div>
</template>

<script lang="ts">
export default {
  name: 'Rejeu de mort'
}
</script>

<script setup lang="ts">
import { defineProps, computed } from 'vue'
import { configProp, _configModelValue } from '../settings/utils.js'
import type { RejeuMortWidget } from '@/web/overlay/interfaces'
import { dureeValide, parserPersonnages } from './rejeu'

import HotkeysGeneric, { HotkeySchema } from '../settings/HotkeysGeneric.vue'
import UiCheckbox from '@/web/ui/UiCheckbox.vue'

const props = defineProps(configProp<RejeuMortWidget>())

const actif = computed({
  get: () => props.configWidget.actif,
  set: (valeur: boolean) => { props.configWidget.actif = valeur }
})

const personnages = computed({
  get: () => props.configWidget.personnages.join(', '),
  set: (texte: string) => { props.configWidget.personnages = parserPersonnages(texte) }
})

const duree = computed({
  get: () => props.configWidget.dureeSecondes,
  set: (valeur: number) => { props.configWidget.dureeSecondes = dureeValide(valeur) }
})

const hotkeys = computed<HotkeySchema[]>(() => [{
  translationKey: 'Ouvrir le rejeu de mort',
  config: _configModelValue(props.configWidget, 'toggleKey')
}])
</script>
