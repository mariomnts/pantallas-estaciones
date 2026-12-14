<template>
  <div class="min-h-screen bg-slate-900 p-3 max-md:pb-16 sm:p-5 md:fixed md:inset-0 md:h-dvh md:min-h-0 md:w-full md:overflow-clip md:py-0 xl:px-6">
    <main class="configurator mx-auto grid max-w-[108rem] gap-4 md:h-full xl:gap-5">
      <section
        aria-label="Vista previa de la pantalla"
        class="grid min-w-0 gap-4 md:col-start-2 md:row-start-1 md:my-5 md:min-h-0 md:grid-rows-[minmax(0,1fr)_auto] xl:my-6"
      >
        <div class="min-h-0 rounded-xl border border-slate-700 bg-slate-800 p-2.5 sm:p-3">
          <ResizableContainer>
            <Gravita
              class="gravita w-full h-full"
              v-bind="gravitaProps"
              :simulateClosedCheckIn="formData.simulateClosedCheckIn"
              :simulateAlightingOnly="formData.simulateAlightingOnly"
              :simulateAlertType="formData.simulateAlertType"
              :simulatePlatformRouting="formData.simulatePlatformRouting"
              :simulateAccessOpeningMargin="formData.simulateAccessOpeningMargin"
              :simulateAccessibleSign="formData.simulateAccessibleSign"
              @data="handledata"
              @status="handlestatus"
              @rows="handleRows"
            />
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

        <UrlSharing :url="generatedUrl" :disabled="!selectedStation" />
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

        <div class="rounded-xl border border-slate-700 bg-slate-800 p-3 sm:p-4 xl:p-5">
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
import { ref, computed, watch } from 'vue'
import FeedbackLink from '../components/FeedbackLink.vue'
import Logo from '../components/icons/Logo.vue'
import MonitorIcon from '../components/icons/MonitorIcon.vue'
import ResizableContainer from '../components/ResizableContainer.vue'
import Gravita from '../components/Gravita.vue'
import StationFinder from '../components/StationFinder.vue'
import StationInfo from '../components/StationInfo.vue'
import StationForm from '../components/StationForm.vue'
import UrlSharing from '../components/UrlSharing.vue'
import { convertFormDataToGravitaProps, generateUrl, parseUrlParamsToFormData } from '../utils/format'
import { Stations } from '../constants'
import { onMounted } from 'vue'

// Form data
const formData = ref({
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
})

// Component state
const selectedStation = ref(Stations.find((s) => s.code === '17000') || null)
const adifData = ref(null)
const adifStatus = ref(null)
const boardRows = ref(null)
const localPage = ref(1)
const localPageActive = ref(false)

// Set default station on mount
onMounted(() => {
  const params = new URLSearchParams(window.location.search)
  const station = Stations.find((s) => s.code === params.get('station'))
  if (station) {
    selectedStation.value = station
    formData.value = { ...formData.value, ...parseUrlParamsToFormData(params), estacion: station.name }
  } else if (selectedStation.value) {
    formData.value.estacion = selectedStation.value.name
  }
})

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

const handleRows = (rows) => {
  boardRows.value = rows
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

const handledata = (data) => {
  adifData.value = data
}

const handlestatus = (status) => {
  adifStatus.value = status
}

// Computed props for Gravita component
const gravitaProps = computed(() => {
  const props = convertFormDataToGravitaProps(formData.value)
  if (localPageActive.value && ['arrivals', 'departures'].includes(formData.value.interfaz) && boardRows.value) {
    props.startTrain = 1 + (localPage.value - 1) * boardRows.value
  }
  if (formData.value.interfaz === 'alphabetical' && boardRows.value) {
    props.alphabeticalPageRows = boardRows.value
  }
  return props
})

// URL generation
const generatedUrl = computed(() => {
  // Only generate URL if a station is selected
  if (!selectedStation.value) return 'Selecciona una estación...'
  return generateUrl(formData.value, selectedStation.value)
})

watch(
  formData,
  () => {
    window?.gtag?.('event', 'generation', {
      ...formData.value,
    })
  },
  { deep: true },
)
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

.gravita {
  --gravita-background: var(--color-dark-blue);
}

.logo {
  stroke: var(--color-light-green);
  color: var(--color-light-green);
  fill: none;
}
</style>
