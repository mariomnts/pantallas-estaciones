<template>
  <div class="preview" :data-alternate="alternate ? '' : undefined">
    <div ref="stage" class="preview-stage">
      <div
        ref="screen"
        class="preview-screen relative mx-auto w-full max-w-full overflow-hidden rounded-sm border border-slate-700"
        :style="manualSize"
      >
        <div class="relative h-full w-full" :class="{ 'pointer-events-none': isResizing }">
          <slot />
        </div>

        <div class="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
          <div
            v-for="handle in resizeHandles"
            :key="handle.edge"
            class="pointer-events-auto absolute touch-none"
            :class="handle.position"
            @pointerdown="startResize(handle.edge, $event)"
            @pointermove="resize"
            @lostpointercapture="stopResize"
          />
        </div>
      </div>
    </div>

    <div class="mt-3 flex flex-wrap items-center gap-2">
      <button
        type="button"
        @click="toggleFormat"
        class="flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-slate-600 bg-slate-700 px-2.5 text-xs text-slate-200 hover:bg-slate-600 focus-visible:outline-2 focus-visible:outline-dark-green"
      >
        <span class="format-landscape items-center gap-1.5">
          <span class="sr-only">Cambiar formato a</span>
          <DesktopIcon aria-hidden="true" />
          16:9
        </span>
        <span class="format-portrait items-center gap-1.5">
          <span class="sr-only">Cambiar formato a</span>
          <MobileIcon aria-hidden="true" />
          9:16
        </span>
        <span class="format-fluid items-center gap-1.5">
          <DesktopIcon aria-hidden="true" />
          <span class="sr-only">Volver a la</span> Vista fluida
        </span>
      </button>
      <slot name="mode" />
      <div class="ml-auto">
        <slot name="controls" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import DesktopIcon from './icons/DesktopIcon.vue'
import MobileIcon from './icons/MobileIcon.vue'

const resizeHandles = [
  { edge: 'sw', position: 'bottom-0 left-0 h-5 w-5 cursor-sw-resize' },
  { edge: 'se', position: 'bottom-0 right-0 h-5 w-5 cursor-se-resize' },
  { edge: 's', position: 'bottom-0 inset-x-5 h-1 cursor-s-resize' },
  { edge: 'w', position: 'left-0 inset-y-5 w-1 cursor-w-resize' },
  { edge: 'e', position: 'right-0 inset-y-5 w-1 cursor-e-resize' },
]

const stage = ref(null)
const screen = ref(null)
const alternate = ref(false)
const manualSize = ref(null)
const isResizing = ref(false)
let drag = null

const toggleFormat = () => {
  alternate.value = !alternate.value
  manualSize.value = null
}

const startResize = (edge, event) => {
  if (!event.isPrimary || event.button !== 0) return

  event.preventDefault()
  event.currentTarget.setPointerCapture(event.pointerId)
  const { width, height } = screen.value.getBoundingClientRect()
  drag = { edge, width, height, x: event.clientX, y: event.clientY }
  isResizing.value = true
}

const resize = (event) => {
  if (!drag || !event.isPrimary) return

  const widthDelta = event.clientX - drag.x
  const heightDelta = event.clientY - drag.y
  let width = drag.width
  let height = drag.height
  if (drag.edge.includes('e')) width += widthDelta
  if (drag.edge.includes('w')) width -= widthDelta
  if (drag.edge.includes('s')) height += heightDelta

  manualSize.value = {
    width: `${Math.min(stage.value.clientWidth, Math.max(200, width))}px`,
    height: `${Math.max(150, height)}px`,
  }
}

const stopResize = () => {
  drag = null
  isResizing.value = false
}
</script>

<style scoped>
@reference "../assets/main.css";

.preview {
  container-type: inline-size;
}

.preview-screen {
  height: 56.25cqw;
}

.preview[data-alternate] .preview-screen {
  height: calc(100cqw * 16 / 9);
}

.format-landscape,
.format-fluid {
  display: none;
}

.format-portrait {
  display: flex;
}

.preview[data-alternate] .format-landscape {
  display: flex;
}

.preview[data-alternate] .format-portrait {
  display: none;
}

@variant md {
  .preview {
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    height: 100%;
    min-height: 0;
  }

  .preview-stage {
    container-type: size;
    min-height: 0;
  }

  .preview .preview-screen {
    height: 100%;
    max-height: 100%;
  }

  .preview[data-alternate] .preview-screen {
    width: min(100%, calc(100cqh * 16 / 9));
    height: auto;
    aspect-ratio: 16 / 9;
    margin-inline-start: 0;
  }

  .preview .format-landscape,
  .preview[data-alternate] .format-fluid {
    display: flex;
  }

  .preview .format-portrait,
  .preview[data-alternate] .format-portrait,
  .preview[data-alternate] .format-landscape {
    display: none;
  }
}
</style>
