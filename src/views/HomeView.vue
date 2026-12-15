<template>
  <div
    class="min-h-screen bg-slate-900 p-3 max-md:pb-16 sm:p-5 md:fixed md:inset-0 md:h-dvh md:min-h-0 md:w-full md:overflow-clip md:py-0 xl:px-6"
  >
    <main class="configurator mx-auto grid max-w-[108rem] gap-4 md:h-full xl:gap-5">
      <section
        aria-label="Vista previa de la pantalla"
        class="grid min-w-0 gap-4 md:col-start-2 md:row-start-1 md:my-5 md:min-h-0 md:grid-rows-[minmax(0,1fr)_auto] xl:my-6"
      >
        <div class="min-h-0 rounded-xl border border-slate-700 bg-slate-800 p-2.5 sm:p-3">
          <ResizableContainer>
            <BoardGrid
              editable
              @adjust="layout.tree = $event"
              @resize-band="(key, size) => (layout[key] = size)"
              v-slot="{ positions }"
              :layout="multi ? layout : null"
            >
              <Gravita
                v-for="(cell, index) in visibleCells"
                :key="cell.id"
                :style="positions[index]"
                class="gravita w-full h-full"
                v-bind="boardProps(cell)"
                :simulateClosedCheckIn="cell.form.simulateClosedCheckIn"
                :simulateAlightingOnly="cell.form.simulateAlightingOnly"
                :simulateAlertType="cell.form.simulateAlertType"
                :simulatePlatformRouting="cell.form.simulatePlatformRouting"
                :simulateAccessOpeningMargin="cell.form.simulateAccessOpeningMargin"
                @data="cell.data = $event"
                @status="cell.status = $event"
                @rows="cell.rows = $event"
              />
              <template v-if="multi">
                <button
                  v-for="(position, index) in positions"
                  :key="'select-' + index"
                  type="button"
                  class="z-4 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-light-green"
                  :style="position"
                  :aria-label="'Editar pantalla ' + letter(index)"
                  :aria-pressed="active === index"
                  @click="active = index"
                />
              </template>
            </BoardGrid>
            <template #mode>
              <button
                type="button"
                class="flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-slate-600 bg-slate-700 px-2.5 text-xs text-slate-200 hover:bg-slate-600 aria-pressed:bg-light-green aria-pressed:text-dark-blue"
                :aria-pressed="multi"
                @click="toggleMulti"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <rect x="1" y="1" width="14" height="14" rx="2" />
                  <path d="M8 1v14M1 8h14" />
                </svg>
                Multiview
              </button>
            </template>
            <template #controls>
              <div
                v-if="['arrivals', 'departures', 'alphabetical'].includes(formData.interfaz)"
                class="flex items-center gap-2 text-xs text-slate-300"
              >
                <button
                  type="button"
                  aria-label="Página anterior"
                  :disabled="localPage <= 1"
                  @click="setLocalPage(localPage - 1)"
                  class="size-9 rounded-md border border-slate-600 bg-slate-700 text-slate-300 hover:bg-slate-600 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  ‹
                </button>
                <input
                  :value="localPage"
                  min="1"
                  type="number"
                  inputmode="numeric"
                  aria-label="Página"
                  @change="updateLocalPage"
                  class="w-12 h-9 px-1 text-center bg-slate-700 border border-slate-600 rounded-md text-white focus:border-dark-green"
                />
                <button
                  type="button"
                  aria-label="Página siguiente"
                  @click="setLocalPage(localPage + 1)"
                  class="size-9 rounded-md border border-slate-600 bg-slate-700 text-slate-300 hover:bg-slate-600 transition-colors cursor-pointer"
                >
                  ›
                </button>
              </div>
            </template>
          </ResizableContainer>
        </div>

        <UrlSharing :url="generatedUrl" :disabled="!canShare" />
      </section>

      <section
        aria-label="Configuración de pantalla"
        class="min-w-0 md:col-start-1 md:row-start-1 md:min-h-0 md:overflow-y-auto md:overscroll-y-contain md:pb-16 md:pt-5 xl:pt-6"
      >
        <header class="mb-4 flex items-start gap-3">
          <Logo class="logo h-10 w-12 shrink-0" aria-hidden="true" />
          <div>
            <h1 class="text-xl font-bold leading-tight text-white">
              Pantallas de estaciones de tren
            </h1>
            <p class="mt-1 text-sm leading-snug text-slate-400">
              Consulta y configura pantallas de llegadas y salidas de estaciones ADIF
            </p>
          </div>
        </header>

        <MultiControls
          v-if="multi"
          v-model="layout"
          :active="active"
          @resize="resize"
          @split="splitActive"
          @remove="removeActive"
          @select="active = $event"
        />
        <div
          class="rounded-xl border border-slate-700 bg-slate-800 px-3 pb-3 sm:px-4 sm:pb-4 xl:px-5 xl:pb-5"
          :class="multi ? 'pt-0' : 'pt-3 sm:pt-4 xl:pt-5'"
        >
          <nav
            v-if="multi"
            aria-label="División que se está configurando"
            class="mb-4 flex flex-wrap border-b border-slate-600"
          >
            <button
              v-for="(_, i) in visibleCells"
              :key="i"
              :aria-pressed="active === i"
              @click="active = i"
              class="min-w-10 cursor-pointer border-b-2 border-transparent py-2 text-slate-300 hover:text-white aria-pressed:border-light-green aria-pressed:text-light-green"
            >
              {{ letter(i) }}
            </button>
          </nav>
          <div :key="active">
            <StationFinder
              class="mb-4"
              v-model="formData.estacion"
              @station-selected="handleStationSelected"
              @station-cleared="handleStationCleared"
            />

            <StationInfo
              class="mb-4"
              :selected-station="selectedStation"
              :adif-data="adifData"
              :adif-status="adifStatus"
            />

            <StationForm
              :form-data="formData"
              :selected-station="selectedStation"
              :adif-data="adifData"
              :rows="boardRows"
              @form-change="handleFormChange"
            />
          </div>
        </div>
        <footer class="mt-4 space-y-4 px-3 pb-6 text-center text-slate-400">
          <p class="mx-auto max-w-[34ch] text-xs leading-relaxed">
            Proyecto educativo sin afiliación con ADIF. La marca y los datos pertenecen a ADIF.
          </p>
          <div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm">
            <div class="flex items-center justify-center gap-2">
              <MonitorIcon class="shrink-0" aria-hidden="true" />
              <span>por</span>
              <a
                href="https://x.com/mariomnts"
                target="_blank"
                class="hover:text-white transition-colors"
                rel="noopener noreferrer"
                >Mario Montes</a
              >
            </div>
            <span aria-hidden="true">•</span>
            <div class="flex items-center">
              <a
                href="https://github.com/mariomnts/pantallas-estaciones"
                target="_blank"
                class="hover:text-white transition-colors"
                >Código en GitHub</a
              >
            </div>
          </div>
        </footer>
      </section>
      <FeedbackLink class="configurator-feedback" />
    </main>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import BoardGrid from '../components/BoardGrid.vue'
import MultiControls from '../components/MultiControls.vue'
import { treeFor, geometry, split, remove } from '../utils/divisions'
import {
  defaults,
  maxCells,
  letter,
  multiUrl,
  readMulti,
  validSize,
} from '../utils/multiview'
import FeedbackLink from '../components/FeedbackLink.vue'
import Logo from '../components/icons/Logo.vue'
import MonitorIcon from '../components/icons/MonitorIcon.vue'
import ResizableContainer from '../components/ResizableContainer.vue'
import Gravita from '../components/Gravita.vue'
import StationFinder from '../components/StationFinder.vue'
import StationInfo from '../components/StationInfo.vue'
import StationForm from '../components/StationForm.vue'
import UrlSharing from '../components/UrlSharing.vue'
import {
  convertFormDataToGravitaProps,
  generateUrl,
  parseUrlParamsToFormData,
} from '../utils/format'
import { Stations } from '../constants'

// Form data
const initialForm = {
  interfaz: 'departures',
  stationCode: '17000',
  traffic: [],
  languages: ['es', 'en'],
  showHeader: true,
  showAccess: true,
  showPlatform: true,
  showProduct: true,
  showNumber: true,
  countdown: true,
  showStops: true,
  showAllTrains: false,
  alphabeticalStations: [],
  alphabeticalStationNames: '',
  alphabeticalNetwork: '',
  alphabeticalStartStation: '',
  alphabeticalPage: 1,
  platformFilter: [], // Default none
  productFilter: [], // Changed from productFilter
  companyFilter: [], // Changed from companyFilter
  subtitle: 'station-name',
  subtitleParam: '',
  platformLocations: [],
  platformLocationRight: [],
  platformLocationLeft: [],
  platformLocationForwardLeft: [],
  platformLocationForwardRight: [],
  displayNumber: '',
  platformMode: 'platform',
  platformTrigger: 'next',
  showComposition: true,
  showObservation: true,
  platformArrangement: 'ascending',
  showPlatformSign: true,
  showPlatformPreview: true,
  showAlerts: true,
  showClosedCheckIn: true,
  showAlightingOnly: true,
  sectorizationMode: 'first_and_last',
  fontSize: 0,
  customFilter: [], // Línea de cercanías filter
  stopFilter: [], // Estaciones con parada filter
  // Simulation controls — not included in shareable URL, only used for preview
  simulateClosedCheckIn: false,
  simulateAlightingOnly: false,
  simulateAlertType: '',
  simulatePlatformRouting: false,
  simulateAccessOpeningMargin: false,
}

let nextId = 0
function makeCell(form) {
  const station = Stations.find((s) => s.code === form.stationCode)
  return {
    id: nextId++,
    form: { ...initialForm, ...form, estacion: station?.name || '' },
    station,
    data: null,
    status: null,
    rows: null,
    page: 1,
    paged: false,
  }
}
const multi = ref(false)
const active = ref(0)
const layout = ref({ ...defaults })
const cells = ref([makeCell(initialForm)])
const visibleCells = computed(() => (multi.value ? cells.value : cells.value.slice(0, 1)))
const current = computed(() => cells.value[active.value])
function field(key) {
  return computed({
    get: () => current.value[key],
    set: (value) => {
      current.value[key] = value
    },
  })
}
const formData = field('form')
const selectedStation = field('station')
const adifData = field('data')
const adifStatus = field('status')
const boardRows = field('rows')
const localPage = field('page')
const localPageActive = field('paged')
function splitActive(axis) {
  if (cells.value.length >= maxCells) return
  const tree = treeFor(layout.value)
  const path = geometry(tree).leaves[active.value].path
  const copy = makeCell(JSON.parse(JSON.stringify(formData.value)))
  cells.value.splice(active.value + 1, 0, copy)
  layout.value.tree = split(tree, path, axis)
  layout.value.span = false
  active.value++
}
function removeActive() {
  if (cells.value.length === 1) return
  const tree = treeFor(layout.value)
  const path = geometry(tree).leaves[active.value].path
  layout.value.tree = remove(tree, path)
  layout.value.span = false
  cells.value.splice(active.value, 1)
  active.value = Math.min(active.value, cells.value.length - 1)
}
function resize(cols, rows, span = false) {
  if (!validSize(cols, rows)) return
  const count = cols * rows - Number(span)
  while (cells.value.length < count) {
    const form = JSON.parse(JSON.stringify(formData.value))
    if (cells.value.length === 1)
      form.interfaz = form.interfaz === 'arrivals' ? 'departures' : 'arrivals'
    cells.value.push(makeCell(form))
  }
  active.value = Math.min(active.value, count - 1)
  cells.value.length = count
  delete layout.value.tree
  Object.assign(layout.value, { cols, rows, span })
}
function toggleMulti() {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    switchMode()
    return
  }
  document.startViewTransition(switchMode)
}
function switchMode() {
  active.value = 0
  multi.value = !multi.value
  if (multi.value && layout.value.tree === undefined)
    resize(layout.value.cols, layout.value.rows, layout.value.span)
}
function loadQuery() {
  const params = new URLSearchParams(window.location.search)
  const shared = readMulti(params)
  if (shared) {
    cells.value = shared.forms.map(makeCell)
    layout.value = shared.layout
    multi.value = true
    return
  }
  if (!params.has('station')) return
  const station = Stations.find((item) => item.code === params.get('station'))
  if (!station) return
  formData.value = {
    ...formData.value,
    ...parseUrlParamsToFormData(params),
    estacion: station.name,
  }
  selectedStation.value = station
}
loadQuery()

// Station handlers
const handleStationSelected = (station) => {
  selectedStation.value = station
  formData.value.stationCode = station.code
  boardRows.value = null
  localPage.value = 1
  localPageActive.value = false
}

const handleStationCleared = () => {
  selectedStation.value = null
  adifData.value = null
  formData.value.stationCode = ''
  boardRows.value = null
  localPage.value = 1
  localPageActive.value = false
}

const handleFormChange = (newFormData) => {
  const interfaceChanged = newFormData.interfaz !== formData.value.interfaz
  const alphabeticalStartStationChanged = newFormData.alphabeticalStartStation !== formData.value.alphabeticalStartStation
  if (interfaceChanged || alphabeticalStartStationChanged) {
    localPage.value = 1
    localPageActive.value = false
    newFormData.alphabeticalPage = 1
  }
  formData.value = newFormData
}

const setLocalPage = (page) => {
  localPage.value = Math.max(1, Number.parseInt(String(page), 10) || 1)
  if (formData.value.interfaz === 'alphabetical') {
    formData.value = { ...formData.value, alphabeticalPage: localPage.value }
    localPageActive.value = false
  } else {
    localPageActive.value = true
  }
}

const updateLocalPage = (event) => setLocalPage(event.target.value)

function boardProps({ form, rows, page, paged }) {
  const props = convertFormDataToGravitaProps(form)
  if (paged && ['arrivals', 'departures'].includes(form.interfaz) && rows) {
    props.startTrain = 1 + (page - 1) * rows
  }
  if (form.interfaz === 'alphabetical' && rows) props.alphabeticalPageRows = rows
  return props
}

const canShare = computed(() => visibleCells.value.every((cell) => cell.station))
const generatedUrl = computed(() => {
  // Only generate URL if a station is selected
  if (!canShare.value) return 'Selecciona una estación en cada pantalla'
  if (multi.value) return multiUrl(layout.value, cells.value)
  return generateUrl(formData.value, selectedStation.value)
})
</script>

<style scoped>
@reference "../assets/main.css";

@variant md {
  :global(html:has(.configurator)) {
    overflow: clip;
  }

  .configurator-feedback {
    position: relative;
    inset: auto;
    transform: none;
    grid-area: 1 / 1;
    place-self: end center;
    margin-bottom: max(12px, env(safe-area-inset-bottom));
  }

  .configurator {
    grid-template-columns: minmax(0, clamp(20rem, 34%, 32rem)) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }
}

.configurator :deep(.preview-screen .boards) {
  view-transition-name: viewer;
}
.gravita {
  --gravita-background: var(--color-dark-blue);
}

.logo {
  stroke: var(--color-light-green);
  color: var(--color-light-green);
  fill: none;
}
</style>
