<script setup>
const color = defineModel()
defineProps({ label: String })
</script>

<template>
  <label class="picker" :title="label" :style="{ backgroundColor: color }">
    <input type="color" v-model="color" :aria-label="label" />
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M14 6l3-3a2.83 2.83 0 0 1 4 4l-3 3m-6-6 8 8m-7-7L4 14v4l-2 2 2 2 2-2h4l9-9" />
    </svg>
  </label>
</template>

<style scoped>
.picker {
  position: relative;
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 0.375rem;
  border: 1px solid #64748b;
}
input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}
svg {
  width: 1.25rem;
  padding: 2px;
  pointer-events: none;
  background: #0f172abf;
  border-radius: 50%;
}
.picker:focus-within {
  outline: 2px solid white;
  outline-offset: 3px;
}
</style>
