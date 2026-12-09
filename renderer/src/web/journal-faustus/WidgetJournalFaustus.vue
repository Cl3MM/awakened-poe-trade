<template>
  <FenetreMaison :config="config" titre="Journal Faustus" :etat="`${liste.length} échanges`" :aide="AIDE" largeur="52rem">
    <div :class="$style.filtres">
      <input v-model="recherche" class="apt-champ" :class="$style.recherche"
        placeholder="Chercher un objet" aria-label="Chercher un objet">
      <div class="apt-segments" role="radiogroup" aria-label="Type d'échange">
        <button v-for="f in FILTRES" :key="f.id" role="radio" :aria-checked="filtre === f.id"
          @click="filtre = f.id">{{ f.nom }}</button>
      </div>
      <button :class="$style.noter" :aria-expanded="saisieOuverte" @click="saisieOuverte = !saisieOuverte">
        {{ saisieOuverte ? 'Fermer la saisie' : '+ Noter un échange' }}
      </button>
    </div>

    <form v-if="saisieOuverte" :class="$style.formulaire" @submit.prevent="enregistrer">
      <input v-model="saisie.objet" class="apt-champ" :class="$style.objetChamp" placeholder="objet" aria-label="Objet">
      <input v-model="saisie.quantite" class="apt-champ" :class="$style.champ" placeholder="qté" aria-label="Quantité">
      <input v-model="saisie.prix" class="apt-champ" :class="$style.champ" placeholder="prix" aria-label="Prix à l'unité">
      <button type="button" class="apt-btn" :title="`Monnaie : ${saisie.devise} (cliquer pour changer)`"
        @click="saisie.devise = saisie.devise === 'chaos' ? 'divine' : 'chaos'">
        <img :src="`/images/${saisie.devise}.png`" :class="$style.icone" :alt="saisie.devise">
      </button>
      <button type="button" :class="[$style.sens, saisie.sens === 'vente' ? $style.vente : $style.achat]"
        title="Sens de l'échange (cliquer pour changer)"
        @click="saisie.sens = saisie.sens === 'achat' ? 'vente' : 'achat'">
        {{ saisie.sens === 'achat' ? 'Achat' : 'Vente' }}
      </button>
      <span :class="$style.apercu" :title="titreApercu">{{ apercu }}</span>
      <button type="submit" :class="$style.enregistrer" :disabled="!echangeSaisi">Enregistrer</button>
    </form>

    <div :class="[$style.grille, $style.entete]">
      <span>Heure</span><span>Type</span><span>Objet</span>
      <span :class="$style.droite">Qté</span><span :class="$style.droite">Prix</span><span :class="$style.droite">Total</span>
      <span />
    </div>
    <div v-if="!lignes.length" :class="$style.vide">
      {{ liste.length ? 'Aucun échange ne correspond au filtre.' : 'Aucun échange noté. Utilise « Noter un échange ».' }}
    </div>
    <ul v-else :class="$style.liste">
      <li v-for="e in lignes" :key="e.id" :class="[$style.grille, $style.ligne]">
        <span :class="$style.sourd" :title="e.date">{{ libelleDate(e.date) }}</span>
        <span :class="e.sens === 'vente' ? $style.vente : $style.achat">{{ e.sens === 'vente' ? 'Vente' : 'Achat' }}</span>
        <span :class="$style.objet">{{ e.objet }}</span>
        <span :class="$style.droite">{{ nombre(e.quantite) }}</span>
        <span :class="[$style.droite, $style.sourd]">{{ nombre(e.prix) }}</span>
        <span :class="[$style.droite, $style.total]">
          {{ nombre(e.total) }}<img :src="`/images/${e.devise}.png`" :class="$style.petiteIcone" :alt="e.devise">
        </span>
        <button class="apt-btn" title="Supprimer cette ligne" @click="liste = supprimer(liste, e.id)">
          <i class="fas fa-trash" />
        </button>
      </li>
    </ul>

    <footer :class="$style.pied">
      <span>Dépensé : <strong>{{ libelleSomme('achat') }}</strong></span>
      <span>Reçu : <strong>{{ libelleSomme('vente') }}</strong></span>
    </footer>
  </FenetreMaison>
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
  ajouter, creerEchange, DEVISES, filtrer, lireStockage, supprimer, totaux,
  type Echange, type FiltreSens, type Saisie, type Sens
} from './journal'
import FenetreMaison from '../overlay/FenetreMaison.vue'

const CLE_STOCKAGE = 'apt-journal-faustus'
const FILTRES: Array<{ id: FiltreSens, nom: string }> = [
  { id: 'tous', nom: 'Tous' }, { id: 'achat', nom: 'Achats' }, { id: 'vente', nom: 'Ventes' }
]
const AIDE = 'Le carnet des échanges faits chez Faustus. « Noter un échange » ajoute une ligne (objet, quantité, ' +
  'prix à l\'unité, achat ou vente). Les boutons Achats et Ventes filtrent la liste, la recherche filtre par objet. ' +
  'Les totaux du pied de fenêtre suivent la recherche.'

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
const filtre = ref<FiltreSens>('tous')
const saisieOuverte = ref(false)

const echangeSaisi = computed(() => creerEchange(saisie, '', new Date()))
const lignes = computed(() => filtrer(liste.value, recherche.value, filtre.value))
// Les totaux ignorent le filtre Achats/Ventes : ils comparent toujours dépensé et reçu.
const somme = computed(() => totaux(filtrer(liste.value, recherche.value)))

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

function libelleSomme (sens: Sens) {
  const parts = DEVISES.filter(d => somme.value[d][sens] > 0).map(d => `${nombre(somme.value[d][sens])} ${d}`)
  return parts.length ? parts.join(' + ') : '0'
}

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
.filtres,
.formulaire {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
}

.formulaire {
  border-top: 1px solid var(--apt-filet);
  background: var(--apt-fond-tete);
}

.recherche {
  flex: 1;
  min-width: 10rem;
}

.objetChamp {
  flex: 1;
  min-width: 8rem;
}

.champ {
  width: 4.5rem;
  text-align: right;
}

.noter {
  height: 2rem;
  padding: 0 0.75rem;
  border-radius: 4px;
  font-weight: 600;
  background: var(--apt-accent);
  color: var(--apt-fond-creux);
}

.enregistrer {
  height: 2rem;
  padding: 0 0.75rem;
  border-radius: 4px;
  background: var(--apt-actif);
  color: var(--apt-texte);

  &:disabled {
    color: var(--apt-sourd);
    opacity: 0.6;
  }
}

.sens {
  width: 4.5rem;
  height: 2rem;
  border-radius: 4px;
  font-weight: 600;

  &:hover {
    background: var(--apt-actif);
  }
}

.achat {
  color: var(--apt-accent-clair);
  font-weight: 600;
}

.vente {
  color: var(--apt-vente);
  font-weight: 600;
}

.apercu {
  min-width: 3.5rem;
  text-align: right;
  font-weight: 700;
}

.icone {
  width: 1.25rem;
  height: 1.25rem;
}

.petiteIcone {
  width: 1rem;
  height: 1rem;
  margin-left: 0.25rem;
  display: inline-block;
  vertical-align: middle;
}

.grille {
  display: grid;
  grid-template-columns: 7rem 3.5rem minmax(0, 1fr) 4.5rem 4.5rem 6rem 2rem;
  align-items: center;
  gap: 0 0.75rem;
  padding: 0 0.75rem;
}

.entete {
  padding-bottom: 0.25rem;
  font-size: 0.85rem;
  color: var(--apt-sourd);
  border-bottom: 1px solid var(--apt-filet);
}

.liste {
  max-height: 22rem;
  overflow-y: auto;
}

.ligne {
  min-height: 2.25rem;
  border-bottom: 1px solid var(--apt-filet);
}

.objet {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.droite {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.sourd {
  color: var(--apt-sourd);
}

.total {
  font-weight: 600;
  white-space: nowrap;
}

.vide {
  padding: 0.75rem;
  color: var(--apt-sourd);
}

.pied {
  display: flex;
  gap: 1.5rem;
  padding: 0.5rem 0.75rem;
  border-top: 1px solid var(--apt-filet);
  color: var(--apt-sourd);

  strong {
    color: var(--apt-texte);
    font-size: 1.05rem;
  }
}
</style>
