<script setup>
import Dividers from './Dividers.vue'
import { computed } from 'vue'
import { treeFor, geometry, position } from '../utils/divisions'
import BoardBand from './BoardBand.vue'
const props = defineProps({ layout: Object, editable: Boolean })
defineEmits(['adjust', 'resizeBand'])
const positions = computed(() =>
  props.layout
    ? geometry(treeFor(props.layout)).leaves.map((rect) => position(rect, props.layout.stroke))
    : [],
)
</script>
<template>
  <div
    class="boards"
    :style="layout && { gap: layout.stroke + 'px', backgroundColor: layout.color }"
  >
    <BoardBand
      v-if="layout?.header"
      side="header"
      :layout="layout"
      :editable="editable"
      @resize="(key, size) => $emit('resizeBand', key, size)"
    />
    <div class="cells">
      <slot :positions="positions" />
      <Dividers v-if="layout && editable" :layout="layout" @adjust="$emit('adjust', $event)" />
    </div>
    <BoardBand
      v-if="layout?.footer"
      side="footer"
      :layout="layout"
      :editable="editable"
      @resize="(key, size) => $emit('resizeBand', key, size)"
    />
  </div>
</template>
<style scoped>
.boards {
  display: flex;
  flex-direction: column;
  height: 100%;
  container-type: size;
  overflow: hidden;
}
.cells {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
.cells :deep(.gravita-container) {
  overflow: hidden;
}
</style>
