<template>
  <Widget :config="config" move-handles="none" :hideable="false" :inline-edit="false">
    <section :class="$style.fenetre" :aria-label="titre" :style="{ width: largeur }">
      <header :class="$style.tete" title="Glisser le titre pour déplacer la fenêtre" @mousedown="deplacer">
        <h2 :class="$style.titre">{{ titre }}</h2>
        <span v-if="etat" :class="$style.pastille">{{ etat }}</span>
        <span :class="$style.espace" />
        <slot name="actions" />
        <button class="apt-btn" aria-label="Aide" :aria-pressed="aideOuverte" title="À quoi ça sert"
          @click="aideOuverte = !aideOuverte">?</button>
        <button class="apt-btn" aria-label="Fermer" title="Fermer" @click="wm.hide(config.wmId)">
          <i class="fas fa-times" />
        </button>
      </header>
      <p v-if="aideOuverte" :class="$style.aide">{{ aide }}</p>
      <slot />
    </section>
  </Widget>
</template>

<script setup lang="ts">
import { inject, ref } from 'vue'
import type { Widget as IWidget, WidgetManager } from './interfaces'
import { demarrerDeplacement, type Ancre } from './deplacement'
import Widget from './Widget.vue'
import './theme-bleu.css'

const props = defineProps<{
  config: IWidget & { anchor: Ancre }
  titre: string
  aide: string
  largeur: string
  etat?: string
}>()

const wm = inject<WidgetManager>('wm')!
const aideOuverte = ref(false)

// Seul le titre déplace : un clic sur un bouton de l'en-tête garde son rôle.
function deplacer (e: MouseEvent) {
  if ((e.target as HTMLElement).closest('button')) return
  demarrerDeplacement(props.config.anchor, e)
}
</script>

<style lang="postcss" module>
.fenetre {
  max-width: 100%;
  border-radius: 6px;
  border: 1px solid var(--apt-bord);
  border-top: 2px solid var(--apt-accent-clair);
  background: var(--apt-fond);
  color: var(--apt-texte);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
}

.tete {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.25rem 0.25rem 0.75rem;
  border-bottom: 1px solid var(--apt-filet);
  cursor: grab;
  user-select: none;
}

.titre {
  font-weight: 700;
  font-size: 1.1rem;
}

.pastille {
  padding: 0 0.5rem;
  border-radius: 999px;
  font-size: 0.8rem;
  white-space: nowrap;
  background: var(--apt-fond-champ);
  color: var(--apt-sourd);
}

.espace {
  flex: 1;
}

.aide {
  padding: 0.6rem 0.75rem;
  line-height: 1.4;
  background: var(--apt-fond-tete);
  border-bottom: 1px solid var(--apt-filet);
}
</style>
