<script setup>
import { computed, ref } from 'vue'
import { treeFor, geometry, adjust } from '../utils/divisions'
const props = defineProps({ layout: Object })
const emit = defineEmits(['adjust'])
const handles = computed(() => geometry(treeFor(props.layout)).handles)
const dragging = ref(null)
function style(h) {
  const gap = props.layout.stroke
  const x = h.axis === 'x'
  const start = (v) => `calc(${v * 100}% + ${gap * v}px)`
  const center = (v) => `calc(${v * 100}% + ${gap * (v - 0.5)}px)`
  const length = (v) => `calc(${v * 100}% - ${gap * (1 - v)}px)`
  return x
    ? { left: center(h.x + h.w * h.ratio), top: start(h.y), height: length(h.h) }
    : { top: center(h.y + h.h * h.ratio), left: start(h.x), width: length(h.w) }
}
function update(h, ratio) {
  emit('adjust', adjust(treeFor(props.layout), h.path, ratio))
}
function start(event, h) {
  if (!event.isPrimary || event.button !== 0) return
  event.currentTarget.setPointerCapture(event.pointerId)
  const rect = event.currentTarget.parentElement.getBoundingClientRect()
  const x = h.axis === 'x'
  dragging.value = {
    path: h.path,
    origin: x ? event.clientX : event.clientY,
    ratio: h.ratio,
    size: x ? (rect.width + props.layout.stroke) * h.w : (rect.height + props.layout.stroke) * h.h,
  }
}
function move(event, h) {
  const drag = dragging.value
  if (!drag || drag.path !== h.path || !drag.size) return
  const coordinate = h.axis === 'x' ? event.clientX : event.clientY
  update(h, drag.ratio + (coordinate - drag.origin) / drag.size)
}
function key(event, h) {
  const keys = h.axis === 'x' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']
  if (!keys.includes(event.key)) return
  event.preventDefault()
  update(h, h.ratio + (event.key === keys[0] ? -0.01 : 0.01))
}
</script>
<template>
  <div
    v-for="(h, i) in handles"
    :key="h.path"
    role="separator"
    tabindex="0"
    :aria-label="'Separador ' + (i + 1)"
    :aria-orientation="h.axis === 'x' ? 'vertical' : 'horizontal'"
    aria-valuemin="10"
    aria-valuemax="90"
    :aria-valuenow="Math.round(h.ratio * 100)"
    class="divider"
    :class="[h.axis, { moving: dragging?.path === h.path }]"
    :style="style(h)"
    @pointerdown.prevent="start($event, h)"
    @pointermove="move($event, h)"
    @lostpointercapture="dragging = null"
    @keydown="key($event, h)"
    @dblclick="update(h, 0.5)"
  >
    <span v-if="dragging?.path === h.path">{{ Math.round(h.ratio * 100) }}%</span>
  </div>
</template>
<style scoped>
.divider {
  position: absolute;
  z-index: 5;
  touch-action: none;
  display: grid;
  place-items: center;
  user-select: none;
}
.x {
  width: 12px;
  transform: translateX(-50%);
  cursor: col-resize;
}
.y {
  height: 12px;
  transform: translateY(-50%);
  cursor: row-resize;
}
.divider::after {
  content: '';
  position: absolute;
  inset: 0;
  margin: auto;
  pointer-events: none;
}
.x::after {
  width: 3px;
}
.y::after {
  height: 3px;
}
.divider:is(:hover, :focus-visible, .moving)::after {
  background: var(--color-light-green);
  box-shadow: 0 0 0 1px #102341;
}
.moving {
  z-index: 8;
}
span {
  position: absolute;
  background: #102341;
  color: white;
  font-size: 12px;
  padding: 2px 6px;
  border-radius: 4px;
  z-index: 1;
}
</style>
