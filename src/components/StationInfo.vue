<template>
  <div v-if="selectedStation">
    <details class="group border-y border-slate-700">
      <summary
        class="flex min-h-10 cursor-pointer list-none items-center gap-2 py-2 text-xs focus-visible:outline-2 focus-visible:outline-dark-green [&::-webkit-details-marker]:hidden"
      >
        <span class="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span class="flex items-center gap-1.5" :class="connection.color" role="status">
            <span class="size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true"></span>
            {{ connection.label }}
          </span>
          <span v-if="trainsLoaded !== null" class="text-slate-300">
            {{ trainsLoaded }} trenes cargados
          </span>
          <span v-if="currentTime" class="tabular-nums text-slate-300">
            Actualizado: {{ currentTime }}
          </span>
        </span>
        <span
          class="flex shrink-0 items-center text-slate-300 group-open:text-dark-green"
          title="Datos de la estación"
        >
          <span class="sr-only">Datos de la estación</span>
          <ChevronDownIcon
            class="transition-transform group-open:rotate-180 motion-reduce:transition-none"
          />
        </span>
      </summary>

      <div class="border-t border-slate-700 py-3 text-sm text-slate-100">
        <dl class="grid grid-cols-2 gap-x-3 gap-y-2">
          <div class="col-span-2">
            <dt class="text-xs text-slate-300">Estación</dt>
            <dd>{{ selectedStation.name }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-300">Ciudad</dt>
            <dd>{{ selectedStation.location?.town || 'Sin datos' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-300">Provincia</dt>
            <dd>{{ selectedStation.location?.province || 'Sin datos' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-300">Código</dt>
            <dd class="tabular-nums">{{ selectedStation.code }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-300">Trenes cargados</dt>
            <dd>{{ trainsLoaded ?? 'Sin datos' }}</dd>
          </div>
          <div v-if="operators.length" class="col-span-2">
            <dt class="text-xs text-slate-300">Operadores</dt>
            <dd>{{ operators.join(', ') }}</dd>
          </div>
          <div class="col-span-2">
            <dt class="text-xs text-slate-300">
              {{ hasPlatformLengths ? 'Vías y longitud de andén' : 'Vías' }}
            </dt>
            <dd v-if="platforms.length" class="mt-1">
              <ul class="flex flex-wrap gap-1">
                <li
                  v-for="{ name, length } in platforms"
                  :key="name"
                  class="rounded bg-slate-600 px-2 py-1 text-xs tabular-nums"
                >
                  {{ name
                  }}<span v-if="length !== null" class="text-slate-200">
                    · {{ formatLength.format(length) }}</span
                  >
                </li>
              </ul>
            </dd>
            <dd v-else>Sin datos</dd>
          </div>
        </dl>
      </div>
    </details>
    <p
      v-if="connection.detail"
      class="mt-2 flex items-start gap-1.5 text-xs"
      :class="connection.color"
      role="status"
    >
      <WarningIcon aria-hidden="true" class="shrink-0" />
      {{ connection.detail }}
    </p>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { Companies } from '../constants'
import ChevronDownIcon from './icons/ChevronDownIcon.vue'
import WarningIcon from './icons/WarningIcon.vue'

const props = defineProps(['adifData', 'adifStatus', 'selectedStation'])

const currentTimestamp = ref(Date.now())
let intervalId

onMounted(() => {
  intervalId = setInterval(() => {
    currentTimestamp.value = Date.now()
  }, 1000)
})

onUnmounted(() => clearInterval(intervalId))

const dataTime = computed(() => {
  const value = props.adifData?.station_settings?.data_time
  return value ? new Date(value).getTime() : NaN
})

const currentTime = computed(() => {
  if (!Number.isFinite(dataTime.value)) return ''
  return new Date(dataTime.value).toLocaleTimeString('es-ES')
})

const isDelayed = computed(() => currentTimestamp.value - dataTime.value > 10 * 60 * 1000)
const trains = computed(() => props.adifData?.trains)
const trainsLoaded = computed(() => trains.value?.length ?? null)

const connection = computed(() => {
  switch (props.adifStatus) {
    case 'reconnecting':
      return { label: 'Reconectando', color: 'text-orange-300' }
    case 'error':
      return {
        label: 'Error de conexión',
        color: 'text-red-300',
        detail: 'ADIF está bloqueando tu conexión a sus servidores',
      }
    case 'no-data':
      return {
        label: 'Sin datos de ADIF',
        color: 'text-red-300',
        detail: 'ADIF todavía no proporciona datos o está bloqueando esta conexión',
      }
    case 'connected':
      return isDelayed.value
        ? {
            label: 'Datos con retraso',
            color: 'text-orange-300',
            detail: 'ADIF está enviando la información con retraso',
          }
        : { label: 'Conectado', color: 'text-green-300' }
    case 'disconnected':
      return { label: 'Sin conexión', color: 'text-red-300' }
    default:
      return { label: 'Cargando datos', color: 'text-orange-300' }
  }
})

const companyLabels = new Map(
  Companies.flatMap(({ value, label }) =>
    value.split(',').map((code) => [code.toUpperCase(), label]),
  ),
)

const operators = computed(() => {
  const names = new Set()
  for (const train of trains.value ?? []) {
    const code = train.company?.trim().toUpperCase()
    if (code) names.add(companyLabels.get(code) ?? code)
  }
  return [...names].sort((a, b) => a.localeCompare(b, 'es'))
})

const formatLength = new Intl.NumberFormat('es-ES', { style: 'unit', unit: 'meter' })
const platformOrder = new Intl.Collator('es', { numeric: true })

const platforms = computed(() =>
  Object.entries(props.adifData?.station_settings?.platforms ?? {})
    .sort(([a], [b]) => platformOrder.compare(a, b))
    .map(([name, platform]) => {
      const start = platform?.platform_start ?? platform?.station_start
      const end = platform?.platform_end ?? platform?.station_end
      const distance =
        start == null || start === '' || end == null || end === ''
          ? NaN
          : Math.abs(Number(end) - Number(start))
      return { name, length: Number.isFinite(distance) && distance > 0 ? distance : null }
    }),
)
const hasPlatformLengths = computed(() => platforms.value.some(({ length }) => length !== null))
</script>
