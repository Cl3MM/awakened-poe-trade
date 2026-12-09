<template>
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" :fill="monnaie.bord" />
    <circle cx="12" cy="12" r="7.5" :fill="monnaie.coeur" />
    <path :d="monnaie.trace" fill="none" :stroke="monnaie.encre" stroke-width="1.7"
      stroke-linecap="round" stroke-linejoin="round" />
  </svg>
</template>

<script setup lang="ts">
import type { InfoMonnaie } from './monnaies'

defineProps<{ monnaie: InfoMonnaie }>()
</script>
