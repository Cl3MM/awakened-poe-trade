<template>
  <widget :config="config" :hideable="false" :removable="false" :readonly="true" move-handles="corners">
    <nav :class="$style.barre" aria-label="Barre des outils">
      <button v-for="outil in outils" :key="outil.wmId" :class="$style.outil"
        :aria-pressed="outil.ouvert" @click="basculer(outil)">
        <i v-if="outil.icone" class="fas" :class="outil.icone" />
        <span v-if="outil.nom">{{ outil.nom }}</span>
      </button>
      <span :class="$style.separateur" />
      <ui-popover>
        <template #target>
          <button class="apt-btn" aria-label="Ajouter ou retirer des outils" title="Ajouter ou retirer des outils">
            <i class="fas fa-ellipsis-h" />
          </button>
        </template>
        <template #content>
          <div :class="$style.panneau">
            <div :class="$style.intitule">Outils dans la barre</div>
            <label v-for="w in widgetsDeLaBarre" :key="w.wmId" :class="$style.ligne">
              <input type="checkbox" :checked="w.dansLaBarre" @change="basculerRetire(w.wmId)">
              {{ w.nom }}
            </label>
            <div :class="$style.intitule">{{ t(':add') }}</div>
            <button v-for="spec in instantiableWidgets" :key="spec.type" :class="$style.ligne"
              @click="createOfType(spec.type)">{{ t(spec.trNameKey ?? spec.type) }}</button>
          </div>
        </template>
      </ui-popover>
      <textarea :class="$style.prix" rows="1" spellcheck="false"
        :placeholder="t(':price_check')" @input="handleItemPaste"></textarea>
    </nav>
  </widget>
</template>

<script lang="ts">
import { defineComponent, PropType, computed, inject } from 'vue'
import UiPopover from '@/web/ui/Popover.vue'
import { Widget as IWidget, WidgetManager, WidgetMenu, WidgetSpec } from './interfaces'
import { registry } from './widget-registry'
import { Host } from '@/web/background/IPC'
import Widget from './Widget.vue'
import { useI18nNs } from '@/web/i18n'
import { exemplaireARouvrir } from './exemplaire-unique'
import { basculerRetire, lireTitre, outilsDeLaBarre } from './barre-outils'
import './theme-bleu.css'

export default defineComponent({
  widget: {
    type: 'menu',
    instances: 'single',
    initInstance: (): WidgetMenu => {
      return {
        wmId: 0,
        wmType: 'menu',
        wmTitle: '',
        wmWants: 'show',
        wmZorder: 1,
        wmFlags: ['invisible-on-blur', 'menu::skip'],
        anchor: {
          pos: 'tl',
          x: 5,
          y: 5
        },
        alwaysShow: false,
        retires: []
      }
    }
  } satisfies WidgetSpec,
  components: { Widget, UiPopover },
  props: {
    config: {
      type: Object as PropType<WidgetMenu>,
      required: true
    }
  },
  setup (props) {
    const wm = inject<WidgetManager>('wm')!
    // Une config enregistrée avant la barre n'a pas ce champ.
    if (!props.config.retires) props.config.retires = []

    const nomDe = (widget: IWidget) => {
      const { nom, icone } = lireTitre(widget.wmTitle, widget.wmId)
      return { nom, icone }
    }

    const outils = computed(() =>
      outilsDeLaBarre(wm.widgets.value, props.config.retires).map(widget => ({
        wmId: widget.wmId,
        ouvert: widget.wmWants === 'show',
        ...nomDe(widget)
      })))

    const widgetsDeLaBarre = computed(() =>
      outilsDeLaBarre(wm.widgets.value, []).map(widget => ({
        wmId: widget.wmId,
        nom: nomDe(widget).nom ?? widget.wmTitle,
        dansLaBarre: !props.config.retires.includes(widget.wmId)
      })))

    const { t } = useI18nNs('widget_menu')

    return {
      t,
      outils,
      widgetsDeLaBarre,
      instantiableWidgets: computed(() => {
        return registry.widgets
          .filter(({ widget }) => widget.instances === 'multi')
          .map(({ widget }) => widget)
      }),
      basculerRetire (wmId: number) {
        props.config.retires = basculerRetire(props.config.retires, wmId)
      },
      createOfType (type: string) {
        const existant = exemplaireARouvrir(wm.widgets.value, type)
        if (existant) {
          props.config.retires = props.config.retires.filter(id => id !== existant.wmId)
          return wm.show(existant.wmId)
        }
        wm.create(type)
      },
      basculer (outil: { wmId: number, ouvert: boolean }) {
        if (outil.ouvert) {
          wm.hide(outil.wmId)
        } else {
          wm.show(outil.wmId)
        }
      },
      handleItemPaste (e: Event) {
        const target = e.target as HTMLInputElement
        const inputRect = target.getBoundingClientRect()
        Host.selfDispatch({
          name: 'MAIN->CLIENT::item-text',
          payload: {
            clipboard: target.value,
            position: {
              x: window.screenX + inputRect.x + inputRect.width / 2,
              y: window.screenY + inputRect.y + inputRect.height / 2
            },
            focusOverlay: true,
            target: 'price-check'
          }
        })
        target.value = ''
      }
    }
  }
})
</script>

<style lang="postcss" module>
.barre {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border-radius: 6px;
  border: 1px solid var(--apt-bord);
  background: var(--apt-fond);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5);
}

.outil {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  height: 2.5rem;
  padding: 0 0.75rem;
  border-radius: 4px;
  white-space: nowrap;
  color: var(--apt-sourd);

  &:hover {
    background: var(--apt-fond-tete);
    color: var(--apt-texte);
  }

  &[aria-pressed='true'] {
    background: var(--apt-actif);
    color: var(--apt-texte);
    box-shadow: inset 0 -2px 0 var(--apt-accent);

    i {
      color: var(--apt-accent);
    }
  }
}

.separateur {
  width: 1px;
  align-self: stretch;
  margin: 6px 4px;
  background: var(--apt-bord);
}

.panneau {
  display: flex;
  flex-direction: column;
  min-width: 15rem;
  padding: 0.25rem 0;
  background: var(--apt-fond);
  color: var(--apt-texte);
}

.intitule {
  padding: 0.4rem 0.75rem 0.2rem;
  font-size: 0.85rem;
  color: var(--apt-sourd);
}

.ligne {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-height: 2rem;
  padding: 0 0.75rem;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;

  &:hover {
    background: var(--apt-fond-tete);
  }
}

.prix {
  width: 9rem;
  margin-left: 4px;
  padding: 0.4rem 0.5rem;
  resize: none;
  border-radius: 4px;
  background: var(--apt-fond-champ);
  color: var(--apt-texte);
}
</style>
