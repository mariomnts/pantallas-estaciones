<template>
  <div class="relative min-w-0">
    <select
      v-bind="$attrs"
      class="peer w-full cursor-pointer appearance-none rounded-lg border border-slate-600 bg-slate-700 py-2 ps-3 pe-10 text-white hover:bg-slate-600 forced-colors:appearance-auto"
    >
      <slot />
    </select>
    <ChevronDownIcon
      class="select-chevron pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-slate-300 transition-[rotate,color] peer-focus-visible:text-dark-green motion-reduce:transition-none forced-colors:hidden"
    />
  </div>
</template>

<script setup>
import ChevronDownIcon from './icons/ChevronDownIcon.vue'

defineOptions({ inheritAttrs: false })
</script>

<style scoped>
select:open + .select-chevron {
  rotate: 180deg;
}
</style>
