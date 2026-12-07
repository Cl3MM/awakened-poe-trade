import type { Component } from 'vue'
import type { WidgetSpec } from './interfaces'
import WidgetTimer from '../stopwatch/WidgetTimer.vue'
import WidgetStashSearch from '../stash-search/WidgetStashSearch.vue'
import WidgetMenu from './WidgetMenu.vue'
import PriceCheckWindow from '@/web/price-check/PriceCheckWindow.vue'
import WidgetItemCheck from '@/web/item-check/WidgetItemCheck.vue'
import WidgetImageStrip from './WidgetImageStrip.vue'
import WidgetDelveGrid from './WidgetDelveGrid.vue'
import WidgetItemSearch from '../item-search/WidgetItemSearch.vue'
import WidgetSettings from '../settings/SettingsWindow.vue'
import WidgetFlipScanner from '../flip-scanner/WidgetFlipScanner.vue'
import WidgetChuchotements from '../chuchotements/WidgetChuchotements.vue'
import WidgetCalculette from '../calculette/WidgetCalculette.vue'
import WidgetJournalFaustus from '../journal-faustus/WidgetJournalFaustus.vue'
import WidgetRejeuMort from '../rejeu-mort/WidgetRejeuMort.vue'

type WidgetComponent = Component & { widget: WidgetSpec }

export const registry = {
  widgets: [] as WidgetComponent[],

  getWidgetComponent (wmType: string) {
    return this.widgets.find(component => component.widget.type === wmType)
  }
}

// Core
registry.widgets.push(WidgetMenu as unknown as WidgetComponent)
registry.widgets.push(WidgetSettings as unknown as WidgetComponent)
// Extra
registry.widgets.push(WidgetItemSearch as unknown as WidgetComponent)
registry.widgets.push(WidgetTimer as unknown as WidgetComponent)
registry.widgets.push(WidgetStashSearch as unknown as WidgetComponent)
registry.widgets.push(PriceCheckWindow as unknown as WidgetComponent)
registry.widgets.push(WidgetItemCheck as unknown as WidgetComponent)
registry.widgets.push(WidgetFlipScanner as unknown as WidgetComponent)
registry.widgets.push(WidgetChuchotements as unknown as WidgetComponent)
registry.widgets.push(WidgetCalculette as unknown as WidgetComponent)
registry.widgets.push(WidgetJournalFaustus as unknown as WidgetComponent)
registry.widgets.push(WidgetRejeuMort as unknown as WidgetComponent)
registry.widgets.push(WidgetImageStrip as unknown as WidgetComponent)
registry.widgets.push(WidgetDelveGrid as unknown as WidgetComponent)
