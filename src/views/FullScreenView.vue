<template>
  <div class="fullscreen-container">
    <Gravita class="w-full h-full" v-bind="gravitaProps" />
    <Transition name="customize">
      <div v-if="showCustomize && station" class="customize-chip">
        <a :href="customizeUrl">Personalizar esta pantalla</a>
        <button type="button" aria-label="Cerrar opción de personalización" @click="showCustomize = false">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" stroke-width="1.5" />
          </svg>
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import Gravita from '../components/Gravita.vue'
import { Stations } from '../constants'
import { parseUrlParamsToFormData, convertFormDataToGravitaProps } from '../utils/format'

const formData = ref({
  interfaz: 'departures',
  stationCode: '',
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
  platformFilter: [],
  productFilter: [],
  companyFilter: [],
  customFilter: [],
  stopFilter: [],
  subtitle: 'station-name',
  subtitleParam: '',
  platformLocations: [],
  platformLocationRight: [],
  platformLocationLeft: [],
  platformLocationForwardLeft: [],
  platformLocationForwardRight: [],
  displayNumber: '',
  platformMode: 'platform',
  platformTrigger: 'announced',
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
})

const showCustomize = ref(true)
let dismissTimer
const station = computed(() => Stations.find((item) => item.code === formData.value.stationCode))
const customizeUrl = computed(() => `/?${new URLSearchParams(window.location.search).toString()}`)

// Parse URL parameters on mount
onMounted(() => {
  dismissTimer = window.setTimeout(() => { showCustomize.value = false }, 8_000)
  // Use query parameters only
  const urlParams = new URLSearchParams(window.location.search)
  if (urlParams.toString()) {
    formData.value = parseUrlParamsToFormData(urlParams)

    window?.gtag?.('event', 'full_screen_view', {
      ...formData.value,
    })
  }
})

onUnmounted(() => window.clearTimeout(dismissTimer))

// Convert form data to Gravita props
const gravitaProps = computed(() => {
  return convertFormDataToGravitaProps(formData.value)
})
</script>

<style scoped>
.fullscreen-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  height: 100dvh; /* Dynamic viewport height for mobile browsers */
  overflow: hidden;
  background: var(--color-blue, #001b41);
}

.customize-chip {
  position: absolute;
  right: max(12px, env(safe-area-inset-right));
  bottom: max(12px, env(safe-area-inset-bottom));
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border: 1px solid rgba(148, 163, 184, 0.4);
  border-radius: 7px;
  background: #0f172a;
  box-shadow: 0 2px 14px rgba(0, 0, 0, 0.35), 0 0 12px rgba(148, 163, 184, 0.18);
  color: #fff;
  font: 500 13px/1.3 system-ui, sans-serif;
  z-index: 2;
}
.customize-chip a { color: inherit; padding: 7px 9px; border-radius: 4px; text-decoration: none; }
.customize-chip button { display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 4px; background: transparent; color: #cbd5e1; font: 20px/1 system-ui, sans-serif; cursor: pointer; }
.customize-chip button:hover, .customize-chip a:hover { background: #334155; color: #fff; }
.customize-chip :is(a, button):focus-visible { outline: 2px solid #fff; outline-offset: -2px; }

.customize-leave-active { transition: transform 180ms ease-in, opacity 180ms ease-in; }
.customize-leave-to { transform: translateY(24px); opacity: 0; }

@media (prefers-reduced-motion: reduce) {
  .customize-leave-active { transition: none; }
}

/* Fallback for browsers that don't support dvh */
@supports not (height: 100dvh) {
  .fullscreen-container {
    height: 100vh;
  }
}
</style>
