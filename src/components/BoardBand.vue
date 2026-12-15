<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { tones, defaults, minBand, maxBand } from '../utils/multiview'

const props = defineProps({ layout: Object, side: String, editable: Boolean })
const emit = defineEmits(['resize'])
const band = ref()
const text = ref()
const scale = ref(1)
const header = computed(() => props.side === 'header')
const size = computed(() => props.layout[props.side + 'Size'])
const style = computed(() => {
  const tone = props.layout[props.side + 'Color']
  const backgroundColor = tones[tone] || tone
  const [r, g, b] = backgroundColor
    .slice(1)
    .match(/../g)
    .map((hex) => parseInt(hex, 16))
  return {
    backgroundColor,
    color: r * 0.299 + g * 0.587 + b * 0.114 > 150 ? 'var(--color-dark-blue)' : 'white',
    flexBasis: size.value + '%',
  }
})

let observer
onMounted(() => {
  observer = new ResizeObserver(() => {
    scale.value = Math.min(1, (band.value.clientWidth * 0.95) / Math.max(1, text.value.offsetWidth))
  })
  observer.observe(band.value)
  observer.observe(text.value)
})
onUnmounted(() => observer?.disconnect())

const drag = ref(null)
function start(event) {
  if (!event.isPrimary || event.button !== 0) return
  event.currentTarget.setPointerCapture(event.pointerId)
  drag.value = { y: event.clientY, size: size.value, height: band.value.parentElement.clientHeight }
}
function resize(value) {
  emit('resize', props.side + 'Size', Math.max(minBand, Math.min(maxBand, Math.round(value))))
}
function move(event) {
  if (!drag.value || !event.currentTarget.hasPointerCapture(event.pointerId)) return
  const delta = ((event.clientY - drag.value.y) * 100) / drag.value.height
  resize(drag.value.size + (header.value ? delta : -delta))
}
</script>
<template>
  <div ref="band" class="band" :style="style">
    <span ref="text" :style="{ transform: 'scale(' + scale + ')' }">{{ layout[side] }}</span>
    <div
      v-if="editable"
      role="separator"
      tabindex="0"
      aria-orientation="horizontal"
      :aria-label="header ? 'Altura del encabezado' : 'Altura del pie'"
      :aria-valuemin="minBand"
      :aria-valuemax="maxBand"
      :aria-valuenow="size"
      :aria-valuetext="size + '%'"
      class="handle"
      :class="{ header, dragging: drag }"
      @pointerdown.prevent="start"
      @pointermove="move"
      @lostpointercapture="drag = null"
      @keydown.up.prevent="resize(size + (header ? -1 : 1))"
      @keydown.down.prevent="resize(size + (header ? 1 : -1))"
      @dblclick="resize(defaults[side + 'Size'])"
    >
      <small v-if="drag">{{ size }}%</small>
    </div>
  </div>
</template>
<style scoped>
.band {
  position: relative;
  flex-shrink: 0;
  container-type: size;
  display: flex;
  align-items: center;
  justify-content: center;
  user-select: none;
}
span {
  flex: none;
  font-size: 69cqh;
  line-height: 1;
  font-weight: 700;
  white-space: nowrap;
}
.handle {
  position: absolute;
  top: -6px;
  left: 0;
  width: 100%;
  height: 12px;
  cursor: row-resize;
  touch-action: none;
  z-index: 7;
  display: grid;
  place-items: center;
}
.header {
  top: auto;
  bottom: -6px;
}
.handle:is(:hover, :focus-visible, .dragging)::after {
  content: '';
  width: 100%;
  height: 3px;
  background: var(--color-light-green);
  box-shadow: 0 0 0 1px #102341;
}
small {
  position: absolute;
  top: -16px;
  background: #102341;
  color: white;
  font-size: 12px;
  line-height: 18px;
  padding: 0 4px;
  border-radius: 3px;
}
.header small {
  top: 10px;
}
</style>
