<template>
  <div class="fullscreen-container">
    <BoardGrid :layout="multi?.layout" v-slot="{ positions }">
      <Gravita
        v-for="(form, i) in multi?.forms || [formData]"
        :key="i"
        :style="positions[i]"
        v-bind="convertFormDataToGravitaProps(form)"
      />
    </BoardGrid>
    <Transition name="customize">
      <div v-if="showCustomize && (station || multi)" class="customize-chip">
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
import { onMounted, onUnmounted, ref } from 'vue'
import BoardGrid from '../components/BoardGrid.vue'
import { readMulti } from '../utils/multiview'
import Gravita from '../components/Gravita.vue'
import { Stations } from '../constants'
import { parseUrlParamsToFormData, convertFormDataToGravitaProps } from '../utils/format'

const params = new URLSearchParams(window.location.search)
const multi = readMulti(params)
const formData = parseUrlParamsToFormData(params)

const showCustomize = ref(true)
let dismissTimer
const station = Stations.find((item) => item.code === formData.stationCode)
const customizeUrl = `/?${params.toString()}`

onMounted(() => {
  dismissTimer = window.setTimeout(() => { showCustomize.value = false }, 8_000)
})

onUnmounted(() => window.clearTimeout(dismissTimer))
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
