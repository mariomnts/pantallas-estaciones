<script setup>
import { letter, validSize, maxCells, tones } from '../utils/multiview'
import ColorPicker from './ColorPicker.vue'
import BoardGrid from './BoardGrid.vue'
import { geometry, treeFor } from '../utils/divisions'
import { computed, ref, watch } from 'vue'
const layout = defineModel()
defineProps({ active: Number })
const emit = defineEmits(['resize', 'select', 'split', 'remove'])
const leaves = computed(() => geometry(treeFor(layout.value)).leaves)
const expanded = ref(false)
const presets = [
  [2, 1],
  [1, 2],
  [2, 2],
  [3, 1],
  [1, 3],
  [2, 2, true],
]
const cols = ref(),
  rows = ref()
watch(
  () => [layout.value.cols, layout.value.rows, layout.value.span],
  ([x, y]) => {
    cols.value = x
    rows.value = y
  },
  { immediate: true },
)
function resize() {
  if (validSize(cols.value, rows.value)) emit('resize', cols.value, rows.value)
}
</script>
<template>
  <section
    class="multi mb-4 rounded-xl border border-slate-700 bg-slate-800 p-3 sm:p-4 xl:p-5 text-sm font-medium text-slate-300"
  >
    <h2 class="mb-2">Multiview</h2>
    <div class="flex items-center justify-around">
      <div class="map">
        <BoardGrid
          editable
          :layout="{ ...layout, stroke: 1, color: '#64748b' }"
          @adjust="layout.tree = $event"
          @resize-band="(key, size) => (layout[key] = size)"
          v-slot="{ positions }"
        >
          <button
            v-for="(rect, i) in positions"
            :key="i"
            :style="rect"
            :aria-pressed="active === i"
            @click="emit('select', i)"
          >
            {{ letter(i) }}
          </button>
        </BoardGrid>
      </div>
      <div class="flex flex-col items-center">
        <div class="grid grid-cols-3 gap-1">
          <button
            v-for="[x, y, span] in presets"
            :key="x + 'x' + y + !!span"
            class="preset"
            :aria-label="span ? 'Una arriba y dos abajo' : x + ' × ' + y"
            :aria-pressed="
              layout.tree === undefined &&
              layout.cols === x &&
              layout.rows === y &&
              !!layout.span === !!span
            "
            @click="emit('resize', x, y, !!span)"
          >
            <svg
              viewBox="0 0 36 20"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              aria-hidden="true"
            >
              <rect x="1" y="1" width="34" height="18" rx="3" />
              <path
                v-for="n in x - 1"
                :key="'x' + n"
                :d="'M' + (1 + (34 * n) / x) + ' ' + (span ? 10 : 1) + 'V19'"
              />
              <path v-for="n in y - 1" :key="'y' + n" :d="'M1 ' + (1 + (18 * n) / y) + 'H35'" />
            </svg>
          </button>
        </div>
        <button
          class="mt-3 flex h-6 cursor-pointer items-center gap-1.5 rounded-md border border-slate-600 bg-transparent px-3 text-xs hover:border-slate-400 aria-expanded:text-light-green"
          :aria-expanded="expanded"
          @click="expanded = !expanded"
        >
          Avanzado
          <svg
            width="15"
            height="15"
            viewBox="0 0 16 16"
            :class="{ 'rotate-180': expanded }"
            aria-hidden="true"
          >
            <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5" />
          </svg>
        </button>
      </div>
    </div>
    <div v-if="expanded" class="mt-4 border-t border-slate-700 pt-3 space-y-3">
      <p v-if="layout.tree !== undefined" class="text-xs text-slate-400">
        Cambiar columnas o filas restablece la cuadrícula regular.
      </p>
      <div class="grid grid-cols-2 gap-3">
        <label
          >Columnas<input
            type="number"
            min="1"
            :max="maxCells"
            v-model.number="cols"
            @input="resize"
        /></label>
        <label
          >Filas<input type="number" min="1" :max="maxCells" v-model.number="rows" @input="resize"
        /></label>
      </div>
      <p v-if="!validSize(cols, rows)" class="text-amber-200">
        Elige entre 1 y {{ maxCells }} divisiones en total.
      </p>
      <div>
        <p>División {{ letter(active) }}</p>
        <div
          class="tools flex items-center gap-2 mt-1"
          :aria-label="'Editar división ' + letter(active)"
          role="group"
        >
          <button
            :disabled="leaves.length >= maxCells"
            @click="emit('split', 'x')"
            aria-label="Dividir en columnas"
          >
            <svg viewBox="0 0 20 16">
              <rect x="1" y="1" width="18" height="14" rx="2" />
              <path d="M10 1v14" /></svg
            >En columnas
          </button>
          <button
            :disabled="leaves.length >= maxCells"
            @click="emit('split', 'y')"
            aria-label="Dividir en filas"
          >
            <svg viewBox="0 0 20 16">
              <rect x="1" y="1" width="18" height="14" rx="2" />
              <path d="M1 8h18" /></svg
            >En filas
          </button>
          <button
            :disabled="leaves.length === 1"
            @click="emit('remove')"
            aria-label="Eliminar división"
          >
            <svg viewBox="0 0 20 16"><path d="M3 3h14M8 3V1h4v2M5 3l1 12h8l1-12M9 6v6m2-6v6" /></svg
            >Eliminar
          </button>
        </div>
      </div>
      <label class="block" for="stroke">Borde · {{ layout.stroke }} px</label>
      <div class="flex gap-3 items-center !mt-1">
        <input
          id="stroke"
          class="min-w-0 flex-1 accent-light-green"
          type="range"
          min="0"
          max="32"
          v-model.number="layout.stroke"
        />
        <ColorPicker v-model="layout.color" label="Elegir color del borde" />
      </div>
      <div
        v-for="(label, key) in { header: 'Encabezado', footer: 'Pie' }"
        :key="key"
        class="flex items-end gap-2"
      >
        <label class="min-w-0 grow"
          >{{ label }}<input type="text" v-model="layout[key]" placeholder="Sin texto"
        /></label>
        <div class="flex gap-2 items-center h-10">
          <button
            v-for="(color, tone) in tones"
            :key="tone"
            class="swatch"
            :style="{ background: color }"
            :aria-label="label + ' de ' + (tone === 'departures' ? 'salidas' : 'llegadas')"
            :aria-pressed="layout[key + 'Color'] === tone"
            @click="layout[key + 'Color'] = tone"
          ></button>
          <ColorPicker
            :label="'Elegir color personalizado · ' + label"
            :class="{ chosen: layout[key + 'Color'].startsWith('#') }"
            :model-value="layout[key + 'Color'].startsWith('#') ? layout[key + 'Color'] : '#ffffff'"
            @update:model-value="layout[key + 'Color'] = $event"
          />
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
button,
input[type='range'] {
  cursor: pointer;
}
.map {
  flex: 0 0 35%;
  position: relative;
  aspect-ratio: 16/10;
  background: #64748b;
  border: 1px solid #64748b;
  border-radius: 0.4rem;
  overflow: hidden;
}
.map button {
  background: #334155;
  overflow: hidden;
  font-size: 0.8rem;
}
.tools button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  flex: 1 0 auto;
  background: #334155;
  border: 1px solid #475569;
  border-radius: 0.375rem;
  height: 2.25rem;
  font-size: 0.75rem;
}
.tools button:hover {
  background: #475569;
}
.tools button:disabled {
  opacity: 0.45;
  cursor: default;
}
.tools svg {
  width: 1rem;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.5;
}
.map button:hover,
.preset:hover {
  background: #475569;
}
.map button[aria-pressed='true'] {
  background: var(--color-light-green);
  color: var(--color-dark-blue);
}
.preset {
  padding: 0.32rem 0.5rem;
  border-radius: 0.35rem;
}
.preset svg {
  width: 2rem;
}
.preset[aria-pressed='true'] {
  background: #334155;
  color: var(--color-light-green);
}
input:is([type='text'], [type='number']) {
  display: block;
  width: 100%;
  margin-top: 0.25rem;
  padding: 0 0.625rem;
  height: 2.5rem;
  border: 1px solid #475569;
  border-radius: 0.5rem;
  background: #334155;
  color: white;
}
.swatch {
  height: 1.75rem;
  width: 1.75rem;
  border-radius: 0.375rem;
  border: 1px solid #64748b;
  padding: 0;
  overflow: hidden;
}
.swatch[aria-pressed='true'],
.chosen {
  outline: 2px solid var(--color-light-green);
  outline-offset: 2px;
}
</style>
