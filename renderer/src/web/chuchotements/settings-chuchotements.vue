<template>
  <div class="flex flex-col gap-4 p-2 max-w-md">
    <HotkeysGeneric :hotkeys="hotkeys" />
  </div>
</template>

<script lang="ts">
export default {
  name: 'Chuchotements de commerce'
}
</script>

<script setup lang="ts">
import { defineProps, computed } from 'vue'
import { configProp, _configModelValue } from '../settings/utils.js'
import type { ChuchotementsWidget } from '@/web/overlay/interfaces'

import HotkeysGeneric, { HotkeySchema } from '../settings/HotkeysGeneric.vue'

const props = defineProps(configProp<ChuchotementsWidget>())

const hotkeys = computed<HotkeySchema[]>(() => [{
  translationKey: 'Ouvrir les chuchotements',
  config: _configModelValue(props.configWidget, 'toggleKey')
}])
</script>
